import * as THREE from 'three';
import { DynamoMaterials } from './materials';

export interface HeadlampAndStorageBuild {
  rootGroup: THREE.Group;
  headlampGroup: THREE.Group;
  storageGroup: THREE.Group;
  bulbLight: THREE.SpotLight;
  bulbPointLight: THREE.PointLight;
  beamMesh: THREE.Mesh;
  storageLedMeshes: THREE.Mesh[];
  storageLedMaterials: THREE.MeshStandardMaterial[];
  headlampAnchor: THREE.Object3D;
  storageAnchor: THREE.Object3D;
  updateCurrentParticles: (
    dt: number,
    acInstant: number,
    dcFlow: number,
    isGenerating: boolean,
    storageActiveSupply: boolean
  ) => void;
  updateStorageLeds: (batteryLevel: number, isCharging: boolean, isSupplying: boolean, storageOn: boolean) => void;
  dispose: () => void;
}

export function buildHeadlampAndStorage(materials: DynamoMaterials): HeadlampAndStorageBuild {
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const rootGroup = new THREE.Group();

  // =========================================================
  // 1. BICYCLE HEADLAMP (Mounted on MTB Fork Crown)
  // =========================================================
  const headlampGroup = new THREE.Group();
  headlampGroup.position.set(-0.46, 3.44, 0);
  rootGroup.add(headlampGroup);

  // Support bracket from fork crown (-1.12, 3.46, 0) to lamp
  const lampMountCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, 0.02, 0),
    new THREE.Vector3(-0.32, -0.06, 0),
    new THREE.Vector3(-0.04, -0.16, 0),
  ]);
  const lampMountGeo = trackGeo(new THREE.TubeGeometry(lampMountCurve, 12, 0.036, 10, false));
  const lampMount = new THREE.Mesh(lampMountGeo, materials.darkSteelHardware);
  headlampGroup.add(lampMount);

  // Parabolic Chrome Shell (Lathe along X axis)
  const shellProfile = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.14, -0.32),
    new THREE.Vector2(0.26, -0.18),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.33, 0.22),
  ];
  const shellGeo = trackGeo(new THREE.LatheGeometry(shellProfile, 32));
  shellGeo.rotateZ(-Math.PI / 2); // Open face points +X
  const shellMesh = new THREE.Mesh(shellGeo, materials.headlampChrome);
  shellMesh.castShadow = true;
  headlampGroup.add(shellMesh);

  // Inner Mirror Reflector Cone
  const reflGeo = trackGeo(new THREE.ConeGeometry(0.295, 0.42, 32, 1, true));
  reflGeo.rotateZ(Math.PI / 2);
  const reflMesh = new THREE.Mesh(reflGeo, materials.headlampReflector);
  reflMesh.position.x = -0.02;
  headlampGroup.add(reflMesh);

  // Glowing Bulb Filament Sphere
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.095, 20, 20));
  const bulbMesh = new THREE.Mesh(bulbGeo, materials.filamentGlow);
  bulbMesh.position.set(0.04, 0, 0);
  headlampGroup.add(bulbMesh);

  // Front Glass Lens
  const lensGeo = trackGeo(new THREE.SphereGeometry(0.315, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.35));
  lensGeo.rotateZ(-Math.PI / 2);
  const lensMesh = new THREE.Mesh(lensGeo, materials.headlampGlass);
  lensMesh.position.set(0.05, 0, 0);
  lensMesh.renderOrder = 6;
  headlampGroup.add(lensMesh);

  // Chrome Bezel Ring
  const bezelGeo = trackGeo(new THREE.TorusGeometry(0.325, 0.025, 12, 36));
  bezelGeo.rotateY(Math.PI / 2);
  const bezelMesh = new THREE.Mesh(bezelGeo, materials.headlampChrome);
  bezelMesh.position.set(0.21, 0, 0);
  headlampGroup.add(bezelMesh);

  // Volumetric Light Cone + SpotLight + PointLight
  const beamGeo = trackGeo(new THREE.ConeGeometry(1.35, 4.4, 32, 1, true));
  beamGeo.translate(0, -2.2, 0);
  beamGeo.rotateZ(Math.PI / 2);
  const beamMesh = new THREE.Mesh(beamGeo, materials.headlampBeam);
  beamMesh.position.set(0.23, 0, 0);
  beamMesh.renderOrder = 7;
  headlampGroup.add(beamMesh);

  const bulbLight = new THREE.SpotLight(0xfef08a, 0, 14, Math.PI / 4.5, 0.65, 1.5);
  bulbLight.position.set(0.24, 0, 0);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(4.5, -0.4, 0);
  headlampGroup.add(spotTarget);
  bulbLight.target = spotTarget;
  headlampGroup.add(bulbLight);

  const bulbPointLight = new THREE.PointLight(0xfde047, 0, 4.0, 2);
  bulbPointLight.position.set(0.3, 0, 0);
  headlampGroup.add(bulbPointLight);

  const headlampAnchor = new THREE.Object3D();
  headlampAnchor.position.set(0.05, 0.36, 0);
  headlampGroup.add(headlampAnchor);

  // =========================================================
  // 2. ENERGY STORAGE UNIT (Pin / Tụ sạc dự phòng trên khung xe)
  // =========================================================
  const storageGroup = new THREE.Group();
  storageGroup.position.set(-1.92, 2.74, 0.22);
  storageGroup.rotation.z = -0.66;
  rootGroup.add(storageGroup);

  // Casing
  const packGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.64, 0.24));
  const packMesh = new THREE.Mesh(packGeo, materials.storageBody);
  packMesh.castShadow = true;
  storageGroup.add(packMesh);

  // Accent bevel trim
  const trimGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.08, 0.26));
  const topTrim = new THREE.Mesh(trimGeo, materials.darkSteelHardware);
  topTrim.position.y = 0.28;
  storageGroup.add(topTrim);

  // Mount strap wrapping around down tube
  const strapGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.09, 0.34));
  const strapMesh = new THREE.Mesh(strapGeo, materials.darkSteelHardware);
  strapMesh.position.set(0, 0, -0.14);
  storageGroup.add(strapMesh);

  // 4 LED Charge Level Indicators on front face (+Z)
  const storageLedMeshes: THREE.Mesh[] = [];
  const storageLedMaterials: THREE.MeshStandardMaterial[] = [];
  const ledGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.055, 0.025));

  for (let i = 0; i < 4; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.1,
    });
    const ledMesh = new THREE.Mesh(ledGeo, ledMat);
    ledMesh.position.set(0, -0.14 + i * 0.1, 0.125);
    storageGroup.add(ledMesh);
    storageLedMeshes.push(ledMesh);
    storageLedMaterials.push(ledMat);
  }

  const storageAnchor = new THREE.Object3D();
  storageAnchor.position.set(-0.24, 0.22, 0.14);
  storageGroup.add(storageAnchor);

  // =========================================================
  // 3. ELECTRICAL WIRING & ANIMATED CURRENT PARTICLES
  // =========================================================
  // Path 1: Dynamo -> Junction (at Storage Unit on down tube)
  const acSupplyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.36, 0.24, 0.28),
    new THREE.Vector3(1.98, 0.16, 0.35),
    new THREE.Vector3(1.02, 1.14, 0.44),
    new THREE.Vector3(-0.34, 1.32, 0.42),
    new THREE.Vector3(-0.78, 2.48, 0.39),
    new THREE.Vector3(-1.32, 3.04, 0.28),
    new THREE.Vector3(-1.74, 2.86, 0.24),
  ]);

  const acReturnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.62, 0.32, 0.28),
    new THREE.Vector3(2.14, 0.22, 0.31),
    new THREE.Vector3(1.12, 1.22, 0.39),
    new THREE.Vector3(-0.26, 1.38, 0.37),
    new THREE.Vector3(-0.72, 2.52, 0.34),
    new THREE.Vector3(-1.26, 3.08, 0.24),
    new THREE.Vector3(-1.70, 2.91, 0.20),
  ]);

  // Path 2: Storage/Junction -> Headlamp
  const lampSupplyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.74, 2.94, 0.24),
    new THREE.Vector3(-1.32, 3.26, 0.24),
    new THREE.Vector3(-0.98, 3.42, 0.14),
    new THREE.Vector3(-0.56, 3.38, 0.05),
  ]);

  const lampReturnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.70, 2.99, 0.19),
    new THREE.Vector3(-1.28, 3.30, 0.19),
    new THREE.Vector3(-0.95, 3.46, 0.09),
    new THREE.Vector3(-0.54, 3.42, 0.0),
  ]);

  // Render Wire Tubes
  [acSupplyCurve, lampSupplyCurve].forEach((curve) => {
    const geo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.019, 8, false));
    const mesh = new THREE.Mesh(geo, materials.wireRed);
    rootGroup.add(mesh);
  });

  [acReturnCurve, lampReturnCurve].forEach((curve) => {
    const geo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.019, 8, false));
    const mesh = new THREE.Mesh(geo, materials.wireDark);
    rootGroup.add(mesh);
  });

  // Induced Current Particles (InstancedMesh)
  const acCount = 16; // Along dynamo-to-junction path (AC back-and-forth)
  const lampCount = 12; // Along junction-to-headlamp path (AC or DC depending on storage)
  const totalParticles = acCount + lampCount;

  const particleGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 10));
  const particlesInstanced = new THREE.InstancedMesh(
    particleGeo,
    materials.currentParticle,
    totalParticles
  );
  particlesInstanced.frustumCulled = false;
  rootGroup.add(particlesInstanced);

  const acPhases = Array.from({ length: acCount }, (_, i) => i / acCount);
  const lampPhases = Array.from({ length: lampCount }, (_, i) => i / lampCount);

  const _pPos = new THREE.Vector3();
  const _pScale = new THREE.Vector3();
  const _pMat = new THREE.Matrix4();
  const _pQuat = new THREE.Quaternion();

  const updateCurrentParticles = (
    dt: number,
    acInstant: number,
    dcFlow: number,
    isGenerating: boolean,
    storageActiveSupply: boolean
  ) => {
    // 1. Dynamo-to-Junction AC particles oscillate strictly with acInstant!
    const acSpeed = isGenerating ? acInstant * 1.45 : 0;
    const acVisibleScale = isGenerating ? 0.55 + Math.abs(acInstant) * 0.65 : 0;

    for (let i = 0; i < acCount; i++) {
      acPhases[i] = (acPhases[i] + acSpeed * dt + 10) % 1;
      const onReturn = i % 2 === 1;
      const curve = onReturn ? acReturnCurve : acSupplyCurve;
      const t = onReturn ? 1 - acPhases[i] : acPhases[i];
      curve.getPointAt(t, _pPos);
      _pScale.setScalar(acVisibleScale);
      _pMat.compose(_pPos, _pQuat, _pScale);
      particlesInstanced.setMatrixAt(i, _pMat);
    }

    // 2. Junction-to-Headlamp particles: steady DC when Storage ON & supplying, or AC when Storage OFF
    const lampActive = isGenerating || storageActiveSupply;
    const lampVel = storageActiveSupply
      ? dcFlow * 0.85 // Smooth unidirectional DC flow to lamp
      : isGenerating
        ? acInstant * 1.45 // AC oscillation directly from dynamo
        : 0;
    const lampScale = lampActive
      ? storageActiveSupply
        ? 0.85
        : 0.55 + Math.abs(acInstant) * 0.65
      : 0;

    for (let i = 0; i < lampCount; i++) {
      lampPhases[i] = (lampPhases[i] + lampVel * dt + 10) % 1;
      const onReturn = i % 2 === 1;
      const curve = onReturn ? lampReturnCurve : lampSupplyCurve;
      const t = onReturn ? 1 - lampPhases[i] : lampPhases[i];
      curve.getPointAt(t, _pPos);
      _pScale.setScalar(lampScale);
      _pMat.compose(_pPos, _pQuat, _pScale);
      particlesInstanced.setMatrixAt(acCount + i, _pMat);
    }

    particlesInstanced.instanceMatrix.needsUpdate = true;
  };

  const updateStorageLeds = (
    batteryLevel: number,
    isCharging: boolean,
    isSupplying: boolean,
    storageOn: boolean
  ) => {
    const litCount = Math.ceil((batteryLevel / 100) * 4);
    for (let i = 0; i < 4; i++) {
      const mat = storageLedMaterials[i];
      if (!storageOn) {
        mat.color.setHex(0x1e293b);
        mat.emissiveIntensity = 0;
      } else if (i < litCount && batteryLevel > 1) {
        if (isCharging) {
          mat.color.setHex(0x34d399);
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 1.6;
        } else if (isSupplying) {
          mat.color.setHex(0x38bdf8);
          mat.emissive.setHex(0x0ea5e9);
          mat.emissiveIntensity = 1.5;
        } else {
          mat.color.setHex(0x10b981);
          mat.emissive.setHex(0x059669);
          mat.emissiveIntensity = 0.7;
        }
      } else {
        mat.color.setHex(0x334155);
        mat.emissiveIntensity = 0;
      }
    }
  };

  return {
    rootGroup,
    headlampGroup,
    storageGroup,
    bulbLight,
    bulbPointLight,
    beamMesh,
    storageLedMeshes,
    storageLedMaterials,
    headlampAnchor,
    storageAnchor,
    updateCurrentParticles,
    updateStorageLeds,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      storageLedMaterials.forEach((m) => m.dispose());
    },
  };
}
