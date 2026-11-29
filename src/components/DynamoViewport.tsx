import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createProceduralTextures } from '../scene/textures';
import { createDynamoMaterials } from '../scene/materials';
import {
  buildBicycleAndWheel,
  TIRE_MAJOR_RADIUS,
  TIRE_TUBE_RADIUS,
} from '../scene/buildBicycleAndWheel';
import {
  buildDynamoAssembly,
  DYNAMO_DISENGAGED_TILT,
  DYNAMO_ENGAGED_TILT,
} from '../scene/buildDynamoAssembly';
import { buildHeadlampAndStorage } from '../scene/buildHeadlampAndStorage';
import { CameraPreset, LabelAnchorDef, SimulationConfig, TelemetryData } from '../types/simulation';

interface DynamoViewportProps {
  config: SimulationConfig;
  resetSignal: number;
  onTelemetry: (data: TelemetryData) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  closeup: {
    pos: new THREE.Vector3(2.85, 1.48, 3.28),
    target: new THREE.Vector3(1.88, 1.04, 0.2),
  },
  overview: {
    pos: new THREE.Vector3(-1.85, 2.15, 11.8),
    target: new THREE.Vector3(-3.35, 1.15, 0.0),
  },
};

const LABEL_DEFS: LabelAnchorDef[] = [
  { id: 'roller', label: '1. Núm xoay', scope: 'dynamo', offsetX: 88, offsetY: -22 },
  { id: 'shaft', label: '2. Trục quay', scope: 'dynamo', offsetX: 98, offsetY: -8 },
  { id: 'magnet', label: '3. Nam châm (N - S)', scope: 'dynamo', offsetX: 108, offsetY: 4 },
  { id: 'ironCore', label: '4. Lõi sắt non', scope: 'dynamo', offsetX: 102, offsetY: 16 },
  { id: 'coil', label: '5. Cuộn dây dẫn', scope: 'dynamo', offsetX: 88, offsetY: 28 },
  { id: 'headlamp', label: 'Bóng đèn', scope: 'global', offsetX: 0, offsetY: -36 },
  { id: 'storage', label: 'Bộ lưu trữ', scope: 'global', offsetX: -84, offsetY: -18 },
];

const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

export const DynamoViewport: React.FC<DynamoViewportProps> = ({
  config,
  resetSignal,
  onTelemetry,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lineRefs = useRef<Record<string, SVGLineElement | null>>({});

  const configRef = useRef<SimulationConfig>(config);
  const onTelemetryRef = useRef(onTelemetry);
  const cameraTransitionRef = useRef<{ active: boolean; preset: CameraPreset }>({
    active: false,
    preset: config.cameraPreset,
  });
  const batteryRef = useRef<number>(35);
  const [webglLost, setWebglLost] = useState(false);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  useEffect(() => {
    cameraTransitionRef.current = {
      active: true,
      preset: config.cameraPreset,
    };
  }, [config.cameraPreset, resetSignal]);

  useEffect(() => {
    if (resetSignal > 0) {
      batteryRef.current = 35;
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard (detect SwiftShader / llvmpipe / software rasterizer)
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 2. Renderer Setup
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // 3. Scene, Environment & Horizon Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = roomEnvTex;
    pmremGenerator.dispose();

    // 4. Camera & OrbitControls
    const initialPreset = CAMERA_PRESETS[configRef.current.cameraPreset];
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.copy(initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.8;
    controls.maxDistance = 18.5;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.update();

    controls.addEventListener('start', () => {
      // Never fight manual user dragging/zooming
      cameraTransitionRef.current.active = false;
    });

    // 5. Balanced 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(2.5, 9.5, 7.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    const d = 8.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.85);
    fillLight.position.set(-5.0, 3.0, 4.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 1.05);
    rimLight.position.set(-2.0, 5.5, -5.5);
    scene.add(rimLight);

    // 6. Textures, Materials & Composite 3D Assemblies
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const materials = createDynamoMaterials(textures, isSoftwareGl);

    // Studio Ground & Contact Shadow Plane
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.82,
      metalness: 0.12,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -2.14;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const contactGeo = new THREE.PlaneGeometry(14.5, 4.8);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: textures.floorShadowMap,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(contactGeo, contactMat);
    contactPlane.position.set(-3.3, -2.12, 0.0);
    scene.add(contactPlane);

    const bicycle = buildBicycleAndWheel(materials);
    scene.add(bicycle.rootGroup);

    const dynamo = buildDynamoAssembly(materials);
    scene.add(dynamo.hingeGroup);

    const accessories = buildHeadlampAndStorage(materials);
    scene.add(accessories.rootGroup);

    // 7. Post-Processing Bloom (GPU only)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.55,
        0.45,
        0.82
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 8. Physics & Render Loop State
    let frameId = 0;
    let lastTime = performance.now();
    let wheelSpeedSmoothed = 0;
    let hingeTilt = configRef.current.isEngaged
      ? DYNAMO_ENGAGED_TILT
      : DYNAMO_DISENGAGED_TILT;
    let cutawayBlend = configRef.current.cutawayEnabled ? 1 : 0;
    let magnetAngle = 0;
    let lastTelemetryPush = 0;

    const anchorMap: Record<string, THREE.Object3D> = {
      roller: dynamo.anchors.roller,
      shaft: dynamo.anchors.shaft,
      magnet: dynamo.anchors.magnet,
      ironCore: dynamo.anchors.ironCore,
      coil: dynamo.anchors.coil,
      headlamp: accessories.headlampAnchor,
      storage: accessories.storageAnchor,
    };

    const updateAnnotations = (vw: number, vh: number) => {
      const cfg = configRef.current;
      const show = cfg.showLabels;
      const isOverview = cfg.cameraPreset === 'overview';

      for (const def of LABEL_DEFS) {
        const el = labelRefs.current[def.id];
        const line = lineRefs.current[def.id];
        const anchor = anchorMap[def.id];
        if (!el || !anchor) continue;

        if (!show) {
          el.style.opacity = '0';
          if (line) line.style.opacity = '0';
          continue;
        }

        // In close-up view, hide storage/headlamp if off-screen or keep them clamped gracefully;
        // actually hiding 'headlamp' when behind top of closeup or projecting cleanly works well!
        if (def.id === 'storage' && !cfg.storageEnabled && !isOverview) {
          el.style.opacity = '0';
          if (line) line.style.opacity = '0';
          continue;
        }

        anchor.getWorldPosition(_projVec);
        _projVec.project(camera);

        // Hide if behind camera or out of clip bounds
        if (
          _projVec.z > 1 ||
          _projVec.x < -1.05 ||
          _projVec.x > 1.05 ||
          _projVec.y < -1.05 ||
          _projVec.y > 1.05
        ) {
          el.style.opacity = '0';
          if (line) line.style.opacity = '0';
          continue;
        }

        const sx = ((_projVec.x + 1) * 0.5) * vw;
        const sy = ((-_projVec.y + 1) * 0.5) * vh;

        // Responsive label offset scaling for smaller mobile screens
        const scaleOffset = vw < 640 ? 0.65 : 1;
        const tx = Math.max(12, Math.min(vw - 148, sx + def.offsetX * scaleOffset));
        const ty = Math.max(16, Math.min(vh - 96, sy + def.offsetY * scaleOffset));

        el.style.opacity = '1';
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;

        if (line) {
          line.style.opacity = '0.75';
          line.setAttribute('x1', sx.toFixed(1));
          line.setAttribute('y1', sy.toFixed(1));
          line.setAttribute('x2', (tx + (def.offsetX >= 0 ? 4 : 96)).toFixed(1));
          line.setAttribute('y2', (ty + 12).toFixed(1));
        }
      }
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      const cfg = configRef.current;

      // A. Smooth Camera Preset Damping
      if (cameraTransitionRef.current.active) {
        const presetKey = cameraTransitionRef.current.preset;
        const preset = CAMERA_PRESETS[presetKey];
        _camGoalPos.copy(preset.pos);
        // Adapt overview distance cleanly on narrow portrait screens
        if (presetKey === 'overview' && camera.aspect < 1.15) {
          _camGoalPos.z = preset.pos.z * (1.18 / Math.max(0.55, camera.aspect));
        }
        _camGoalTarget.copy(preset.target);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.2, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.2, dt);

        if (
          camera.position.distanceTo(_camGoalPos) < 0.015 &&
          controls.target.distanceTo(_camGoalTarget) < 0.015
        ) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.update();

      // B. Wheel Speed & Mechanical Gear Coupling
      // Target wheel angular velocity (rad/s) at 100% pedal speed -> ~4.2 rad/s
      const targetWheelOmega = (cfg.pedalSpeed / 100) * 4.2;
      wheelSpeedSmoothed = THREE.MathUtils.damp(wheelSpeedSmoothed, targetWheelOmega, 4.5, dt);

      // Spin front wheel, rear wheel, and crankset/pedals synchronously
      const wheelDelta = wheelSpeedSmoothed * dt;
      bicycle.wheelSpinGroup.rotation.z -= wheelDelta;
      bicycle.rearWheelSpinGroup.rotation.z -= wheelDelta;
      bicycle.crankSpinGroup.rotation.z -= wheelDelta * 0.42;
      bicycle.pedalLeftGroup.rotation.z = -bicycle.crankSpinGroup.rotation.z;
      bicycle.pedalRightGroup.rotation.z = -bicycle.crankSpinGroup.rotation.z;

      // Hinge tilt damping (Engage / Disengage)
      const targetTilt = cfg.isEngaged ? DYNAMO_ENGAGED_TILT : DYNAMO_DISENGAGED_TILT;
      hingeTilt = THREE.MathUtils.damp(hingeTilt, targetTilt, 8.0, dt);
      dynamo.hingeGroup.rotation.z = hingeTilt;

      // Contact ratio: engaged when hinge is close enough to tire
      const engageFactor = THREE.MathUtils.clamp(
        1 - Math.abs(hingeTilt - DYNAMO_ENGAGED_TILT) / 0.14,
        0,
        1
      );

      // Physical gear ratio ~ (R_tire / R_roller) scaled so rotation of poles is clearly observable
      const tireContactRadius = TIRE_MAJOR_RADIUS + TIRE_TUBE_RADIUS * 0.72;
      const rollerRadius = 0.155;
      const visualGearRatio = (tireContactRadius / rollerRadius) * 0.24; // ~3.7x visual spin so N/S poles are crystal clear
      const rotorOmega = wheelSpeedSmoothed * visualGearRatio * engageFactor;

      magnetAngle += rotorOmega * dt;
      dynamo.rotorGroup.rotation.y = magnetAngle;

      // Real-world equivalent RPM readout (0 - 1800 RPM)
      const realRpm = Math.round((wheelSpeedSmoothed / 4.2) * engageFactor * 1800);

      // C. Cutaway Casing & Magnetic Field Visibility
      const targetCutaway = cfg.cutawayEnabled ? 1 : 0;
      cutawayBlend = THREE.MathUtils.damp(cutawayBlend, targetCutaway, 7.5, dt);

      dynamo.casingSolidMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshPhysicalMaterial;
        mat.opacity = 1 - cutawayBlend;
        mat.visible = mat.opacity > 0.04;
      });
      dynamo.casingGlassMeshes.forEach((m) => {
        m.visible = cutawayBlend > 0.05;
        materials.casingCutawayGlass.opacity = (isSoftwareGl ? 0.2 : 0.24) * cutawayBlend;
      });

      dynamo.magneticFieldGroup.visible = cfg.showFieldLines;

      // D. Electromagnetic Induction & Energy Storage Physics
      // Instantaneous normalized induced EMF: e(t) = (ω / ω_max) * sin(θ)
      const normalizedSpeed = THREE.MathUtils.clamp(
        (wheelSpeedSmoothed / 4.2) * engageFactor,
        0,
        1
      );
      const isGenerating = normalizedSpeed > 0.02;
      const acInstant = isGenerating ? normalizedSpeed * Math.sin(magnetAngle) : 0;
      const dynamoVoltage = Number((normalizedSpeed * 6.0).toFixed(1)); // Peak 6.0 V bicycle dynamo

      // Storage battery charging/discharging dynamics
      let batteryLevel = batteryRef.current;
      let isCharging = false;
      let isSupplyingFromBattery = false;
      let powerSource: TelemetryData['powerSource'] = 'off';

      if (cfg.storageEnabled) {
        if (isGenerating && normalizedSpeed > 0.08) {
          // Charging battery while simultaneously powering the lamp
          batteryLevel = Math.min(100, batteryLevel + normalizedSpeed * 9.5 * dt);
          isCharging = true;
          powerSource = 'dynamo+charge';
        } else if (batteryLevel > 0.4) {
          // Bike stopped or dynamo disengaged -> storage unit supplies steady DC power!
          batteryLevel = Math.max(0, batteryLevel - 3.6 * dt);
          isSupplyingFromBattery = true;
          powerSource = 'battery';
        }
      } else if (isGenerating) {
        powerSource = 'dynamo';
      }
      batteryRef.current = batteryLevel;

      // Effective lamp brightness (0 - 1)
      let lampFactor = 0;
      if (isGenerating) {
        // Subtle realistic AC flicker at very low RPM, steady bright at normal RPM
        const lowSpeedFlicker =
          normalizedSpeed < 0.28 ? 0.72 + 0.28 * Math.abs(Math.sin(magnetAngle)) : 1;
        lampFactor = Math.min(1, normalizedSpeed * 1.05 * lowSpeedFlicker);
      } else if (isSupplyingFromBattery) {
        lampFactor = 0.82; // Steady bright regulated DC output from storage unit!
      }

      // E. Update Headlamp Glow, Volumetric Beam & Storage LEDs
      materials.filamentGlow.emissiveIntensity = 0.05 + lampFactor * 4.8;
      accessories.bulbLight.intensity = lampFactor * 9.5;
      accessories.bulbPointLight.intensity = lampFactor * 3.2;
      materials.headlampBeam.opacity = lampFactor * 0.22;
      accessories.beamMesh.visible = lampFactor > 0.02;

      // Subtle storage pack visibility highlight when enabled
      accessories.storageGroup.scale.setScalar(cfg.storageEnabled ? 1.0 : 0.92);
      accessories.updateStorageLeds(
        batteryLevel,
        isCharging,
        isSupplyingFromBattery,
        cfg.storageEnabled
      );

      // Update animated AC / DC current particles along coil & wires
      dynamo.updateCoilParticles(dt, acInstant, isGenerating);
      accessories.updateCurrentParticles(
        dt,
        acInstant,
        isSupplyingFromBattery || (cfg.storageEnabled && isGenerating) ? 0.9 : 0,
        isGenerating,
        cfg.storageEnabled && (isSupplyingFromBattery || isGenerating)
      );

      // F. Render Frame
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // G. Update 3D Projected HTML Labels
      updateAnnotations(container.clientWidth, container.clientHeight);

      // H. Push throttled telemetry (~15 Hz) to React HUD
      if (now - lastTelemetryPush > 66) {
        lastTelemetryPush = now;
        onTelemetryRef.current({
          rpm: realRpm,
          dynamoVoltage,
          lampBrightness: Math.round(lampFactor * 100),
          batteryLevel: Math.round(batteryLevel),
          magnetAngle,
          acInstant,
          powerSource,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    // 9. Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 10. Clean Disposal
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      bicycle.dispose();
      dynamo.dispose();
      accessories.dispose();
      materials.dispose();
      textures.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      roomEnvTex.dispose();
      composer?.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1120]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Crisp SVG Leader Lines for 3D Annotations */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        aria-hidden="true"
      >
        {LABEL_DEFS.map((def) => (
          <line
            key={def.id}
            ref={(el) => {
              lineRefs.current[def.id] = el;
            }}
            stroke="rgba(226, 232, 240, 0.55)"
            strokeWidth="1.25"
            strokeDasharray="3 3"
            style={{ opacity: 0, transition: 'opacity 160ms ease' }}
          />
        ))}
      </svg>

      {/* Projected 3D Vietnamese Callouts */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {LABEL_DEFS.map((def) => (
          <div
            key={def.id}
            ref={(el) => {
              labelRefs.current[def.id] = el;
            }}
            style={{
              opacity: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.88)',
              borderColor: 'rgba(148, 163, 184, 0.35)',
            }}
            className="absolute top-0 left-0 px-2.5 py-1 rounded-md border text-[11px] sm:text-xs font-medium text-slate-100 whitespace-nowrap shadow-md transition-opacity duration-150"
          >
            {def.label}
          </div>
        ))}
      </div>

      {/* WebGL Context Loss Fallback */}
      {webglLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm font-semibold text-slate-100">
              Ngữ cảnh đồ họa 3D tạm gián đoạn
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              Trình duyệt đang khôi phục WebGL. Vui lòng tải lại trang nếu hình ảnh chưa hiển thị.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
