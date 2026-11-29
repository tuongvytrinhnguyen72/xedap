import * as THREE from 'three';
import { DynamoMaterials } from './materials';

export interface DynamoAssemblyBuild {
  hingeGroup: THREE.Group;
  bodyGroup: THREE.Group;
  rotorGroup: THREE.Group;
  magneticFieldGroup: THREE.Group;
  casingSolidMeshes: THREE.Mesh[];
  casingGlassMeshes: THREE.Mesh[];
  anchors: {
    roller: THREE.Object3D;
    shaft: THREE.Object3D;
    magnet: THREE.Object3D;
    ironCore: THREE.Object3D;
    coil: THREE.Object3D;
  };
  terminalPositiveWorld: THREE.Vector3;
  terminalNegativeWorld: THREE.Vector3;
  updateCoilParticles: (dt: number, acInstant: number, isGenerating: boolean) => void;
  dispose: () => void;
}

// Hinge location bolted to fork bracket near tire shoulder
export const DYNAMO_HINGE_POS = new THREE.Vector3(2.26, 1.08, 0.25);
export const DYNAMO_ENGAGED_TILT = 0.29; // Tilted toward tire so knurled roller contacts tire shoulder
export const DYNAMO_DISENGAGED_TILT = -0.22; // Swung outward cleanly from tire

export function buildDynamoAssembly(materials: DynamoMaterials): DynamoAssemblyBuild {
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Hinge group pivots around Z to press or separate roller from tire
  const hingeGroup = new THREE.Group();
  hingeGroup.position.copy(DYNAMO_HINGE_POS);
  hingeGroup.rotation.z = DYNAMO_ENGAGED_TILT;

  // Hinge pivot pin & clevis
  const clevisGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 18));
  clevisGeo.rotateX(Math.PI / 2);
  const clevisMesh = new THREE.Mesh(clevisGeo, materials.darkSteelHardware);
  hingeGroup.add(clevisMesh);

  // Body group positioned relative to hinge so:
  // local origin (0,0,0) of bodyGroup is center of the Permanent Magnet,
  // roller sits at y_local = +0.86, touching tire shoulder!
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.02, -0.05);
  hingeGroup.add(bodyGroup);

  // Mounting collar connecting body to hinge
  const mountArmGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.14));
  const mountArm = new THREE.Mesh(mountArmGeo, materials.darkSteelHardware);
  mountArm.position.set(0.16, -0.02, 0.05);
  bodyGroup.add(mountArm);

  // =========================================================
  // 1, 2, 3: ROTOR ASSEMBLY (Roller + Shaft + Permanent Magnet + Magnetic Field)
  // =========================================================
  const rotorGroup = new THREE.Group();
  bodyGroup.add(rotorGroup);

  // Part 1: Núm xoay (Knurled Friction Roller)
  const rollerProfile = [
    new THREE.Vector2(0.05, -0.14),
    new THREE.Vector2(0.155, -0.11),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.145, 0.12),
    new THREE.Vector2(0.08, 0.15),
    new THREE.Vector2(0.0, 0.15),
  ];
  const rollerGeo = trackGeo(new THREE.LatheGeometry(rollerProfile, 32));
  const rollerMesh = new THREE.Mesh(rollerGeo, materials.knurledSteel);
  rollerMesh.position.y = 0.88;
  rollerMesh.castShadow = true;
  rotorGroup.add(rollerMesh);

  // Add subtle knurl collar rings so spin is unmistakably readable
  const notchGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.035, 0.035));
  for (let i = 0; i < 4; i++) {
    const notch = new THREE.Mesh(notchGeo, materials.darkSteelHardware);
    notch.position.y = 0.88;
    notch.rotation.y = (i * Math.PI) / 4;
    rotorGroup.add(notch);
  }

  // Part 2: Trục quay (Metal Rotor Shaft)
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.92, 20));
  const shaftMesh = new THREE.Mesh(shaftGeo, materials.rotorShaftSteel);
  shaftMesh.position.y = 0.38;
  shaftMesh.castShadow = true;
  rotorGroup.add(shaftMesh);

  // Visual spin keyway marker on shaft
  const shaftMarkerGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.12, 0.022));
  const shaftMarker = new THREE.Mesh(shaftMarkerGeo, materials.brassCollar);
  shaftMarker.position.y = 0.44;
  rotorGroup.add(shaftMarker);

  // Stationary brass top bearing bushing (attached to bodyGroup, not rotor)
  const bearingGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 20));
  const bearingMesh = new THREE.Mesh(bearingGeo, materials.brassCollar);
  bearingMesh.position.y = 0.56;
  bodyGroup.add(bearingMesh);

  // Part 3: Nam châm vĩnh cửu (Cylindrical 2-pole magnet: North Red & South Blue)
  const magnetRadius = 0.21;
  const magnetHeight = 0.36;

  // North half (+X in rotorGroup local space)
  const northGeo = trackGeo(
    new THREE.CylinderGeometry(magnetRadius, magnetRadius, magnetHeight, 28, 1, false, -Math.PI / 2, Math.PI)
  );
  const northMesh = new THREE.Mesh(northGeo, materials.magnetNorth);
  northMesh.position.y = 0.02;
  northMesh.castShadow = true;
  rotorGroup.add(northMesh);

  // Flat inner divider face for North half
  const halfDividerGeo = trackGeo(new THREE.PlaneGeometry(magnetRadius * 2, magnetHeight));
  const northCap = new THREE.Mesh(halfDividerGeo, materials.magnetNorth);
  northCap.position.set(0, 0.02, 0);
  northCap.rotation.y = -Math.PI / 2;
  rotorGroup.add(northCap);

  // South half (-X in rotorGroup local space)
  const southGeo = trackGeo(
    new THREE.CylinderGeometry(magnetRadius, magnetRadius, magnetHeight, 28, 1, false, Math.PI / 2, Math.PI)
  );
  const southMesh = new THREE.Mesh(southGeo, materials.magnetSouth);
  southMesh.position.y = 0.02;
  southMesh.castShadow = true;
  rotorGroup.add(southMesh);

  const southCap = new THREE.Mesh(halfDividerGeo, materials.magnetSouth);
  southCap.position.set(0, 0.02, 0);
  southCap.rotation.y = Math.PI / 2;
  rotorGroup.add(southCap);

  // Top & Bottom Pole End Plates with crisp N / S markings
  const poleBadgeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.02));
  const northBadgeFront = new THREE.Mesh(poleBadgeGeo, materials.magnetNorth);
  northBadgeFront.position.set(magnetRadius * 0.52, 0.02, magnetRadius * 0.45);
  northBadgeFront.rotation.y = 0.45;
  rotorGroup.add(northBadgeFront);

  const southBadgeFront = new THREE.Mesh(poleBadgeGeo, materials.magnetSouth);
  southBadgeFront.position.set(-magnetRadius * 0.52, 0.02, magnetRadius * 0.45);
  southBadgeFront.rotation.y = -0.45;
  rotorGroup.add(southBadgeFront);

  // =========================================================
  // MAGNETIC FIELD LINES ("Đường sức từ" - rotate with magnet!)
  // =========================================================
  const magneticFieldGroup = new THREE.Group();
  magneticFieldGroup.position.y = 0.02;
  rotorGroup.add(magneticFieldGroup);

  const arrowGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.085, 10));
  arrowGeo.rotateZ(-Math.PI / 2); // Point along +X by default

  // Create clean 3D dipole loops from North (+X) curving through U-core & space into South (-X)
  const loopConfigs = [
    { yOffset: 0.06, zSpread: 0.0, archY: -0.62, archZ: 0.0 },
    { yOffset: -0.06, zSpread: 0.0, archY: -0.78, archZ: 0.0 },
    { yOffset: 0.0, zSpread: 0.24, archY: -0.46, archZ: 0.34 },
    { yOffset: 0.0, zSpread: -0.24, archY: -0.46, archZ: -0.34 },
    { yOffset: 0.14, zSpread: 0.0, archY: 0.42, archZ: 0.0 },
  ];

  loopConfigs.forEach((cfg) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.21, cfg.yOffset, cfg.zSpread * 0.25),
      new THREE.Vector3(0.46, cfg.yOffset * 0.5 + cfg.archY * 0.35, cfg.archZ * 0.65),
      new THREE.Vector3(0.0, cfg.archY, cfg.archZ),
      new THREE.Vector3(-0.46, cfg.yOffset * 0.5 + cfg.archY * 0.35, cfg.archZ * 0.65),
      new THREE.Vector3(-0.21, cfg.yOffset, cfg.zSpread * 0.25),
    ]);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 32, 0.011, 8, false));
    const tubeMesh = new THREE.Mesh(tubeGeo, materials.fieldLineBlue);
    magneticFieldGroup.add(tubeMesh);

    // Add N -> S directional arrowhead at curve midpoint (t = 0.5)
    const midPt = curve.getPoint(0.5);
    const tangent = curve.getTangent(0.5).normalize();
    const arrow = new THREE.Mesh(arrowGeo, materials.fieldLineBlue);
    arrow.position.copy(midPt);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tangent);
    magneticFieldGroup.add(arrow);
  });

  // =========================================================
  // 4. LÕI SẮT NON HÌNH CHỮ U (U-Shaped Soft Iron Core)
  // =========================================================
  const uShape = new THREE.Shape();
  // Outer U-profile in XY plane
  uShape.moveTo(-0.37, 0.20);
  uShape.lineTo(-0.26, 0.20);
  uShape.lineTo(-0.26, -0.44);
  uShape.quadraticCurveTo(-0.26, -0.58, -0.14, -0.58);
  uShape.lineTo(0.14, -0.58);
  uShape.quadraticCurveTo(0.26, -0.58, 0.26, -0.44);
  uShape.lineTo(0.26, 0.20);
  uShape.lineTo(0.37, 0.20);
  uShape.lineTo(0.37, -0.50);
  uShape.quadraticCurveTo(0.37, -0.72, 0.16, -0.72);
  uShape.lineTo(-0.16, -0.72);
  uShape.quadraticCurveTo(-0.37, -0.72, -0.37, -0.50);
  uShape.closePath();

  const uCoreGeo = trackGeo(
    new THREE.ExtrudeGeometry(uShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  uCoreGeo.translate(0, 0, -0.14);
  const uCoreMesh = new THREE.Mesh(uCoreGeo, materials.softIronCore);
  uCoreMesh.castShadow = true;
  uCoreMesh.receiveShadow = true;
  bodyGroup.add(uCoreMesh);

  // =========================================================
  // 5. CUỘN DÂY DẪN BẰNG ĐỒNG (Copper Wire Coil)
  // =========================================================
  const coilGroup = new THREE.Group();
  bodyGroup.add(coilGroup);

  // Main bottom yoke winding block + individual visible copper loops (just like Hình 11.10)
  const bobbinGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.34, 24));
  bobbinGeo.rotateZ(Math.PI / 2);
  const bobbinMesh = new THREE.Mesh(bobbinGeo, materials.copperCoil);
  bobbinMesh.position.set(0, -0.65, 0);
  bobbinMesh.castShadow = true;
  coilGroup.add(bobbinMesh);

  // Distinct copper wire turns on bottom yoke & lower arms for macro detail
  const loopGeo = trackGeo(new THREE.TorusGeometry(0.152, 0.017, 10, 28));
  loopGeo.rotateY(Math.PI / 2);
  for (let i = -6; i <= 6; i++) {
    const turn = new THREE.Mesh(loopGeo, materials.copperCoil);
    turn.position.set(i * 0.025, -0.65, 0);
    coilGroup.add(turn);
  }

  // Side coil windings on the two U-core arms
  const sideBobbinGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.24, 20));
  [-0.315, 0.315].forEach((xArm) => {
    const armCoil = new THREE.Mesh(sideBobbinGeo, materials.copperCoil);
    armCoil.position.set(xArm, -0.34, 0);
    coilGroup.add(armCoil);
  });

  // Helical AC Current Particles oscillating directly inside the copper coil turns
  const coilParticleCount = 14;
  const coilParticleGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 8));
  const coilParticlesInstanced = new THREE.InstancedMesh(
    coilParticleGeo,
    materials.currentParticle,
    coilParticleCount
  );
  coilParticlesInstanced.frustumCulled = false;
  coilGroup.add(coilParticlesInstanced);

  const coilPhases = Array.from({ length: coilParticleCount }, (_, i) => i / coilParticleCount);
  const _cpPos = new THREE.Vector3();
  const _cpScale = new THREE.Vector3();
  const _cpMat = new THREE.Matrix4();
  const _cpQuat = new THREE.Quaternion();

  const updateCoilParticles = (dt: number, acInstant: number, isGenerating: boolean) => {
    const vel = isGenerating ? acInstant * 1.15 : 0;
    const scale = isGenerating ? 0.6 + Math.abs(acInstant) * 0.6 : 0;
    for (let i = 0; i < coilParticleCount; i++) {
      coilPhases[i] = (coilPhases[i] + vel * dt + 10) % 1;
      const t = coilPhases[i];
      const angle = t * Math.PI * 2 * 6; // 6 helical turns across bottom bobbin
      const x = -0.155 + t * 0.31;
      const r = 0.172;
      _cpPos.set(x, -0.65 + Math.sin(angle) * r, Math.cos(angle) * r);
      _cpScale.setScalar(scale);
      _cpMat.compose(_cpPos, _cpQuat, _cpScale);
      coilParticlesInstanced.setMatrixAt(i, _cpMat);
    }
    coilParticlesInstanced.instanceMatrix.needsUpdate = true;
  };

  // Output terminal posts at bottom of dynamo
  const termGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 12));
  const termPosMesh = new THREE.Mesh(termGeo, materials.brassCollar);
  termPosMesh.position.set(-0.14, -0.84, 0.08);
  bodyGroup.add(termPosMesh);

  const termNegMesh = new THREE.Mesh(termGeo, materials.brassCollar);
  termNegMesh.position.set(0.14, -0.84, 0.08);
  bodyGroup.add(termNegMesh);

  // =========================================================
  // OUTER DYNAMO CASING (Cutaway / X-Ray vs Solid Housing)
  // =========================================================
  const casingSolidMeshes: THREE.Mesh[] = [];
  const casingGlassMeshes: THREE.Mesh[] = [];

  // Back half shell (always visible metal housing cradling the internals)
  const backShellGeo = trackGeo(
    new THREE.CylinderGeometry(0.45, 0.43, 1.38, 32, 1, false, Math.PI * 0.5, Math.PI)
  );
  const backShell = new THREE.Mesh(backShellGeo, materials.casingOuter);
  backShell.position.y = -0.14;
  backShell.castShadow = true;
  bodyGroup.add(backShell);

  // Top tapered neck (always solid brushed metal collar)
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.45, 0.22, 32));
  const neckMesh = new THREE.Mesh(neckGeo, materials.casingOuter);
  neckMesh.position.y = 0.66;
  bodyGroup.add(neckMesh);

  // Bottom endcap
  const bottomCapGeo = trackGeo(new THREE.CylinderGeometry(0.43, 0.36, 0.12, 32));
  const bottomCap = new THREE.Mesh(bottomCapGeo, materials.casingOuter);
  bottomCap.position.y = -0.85;
  bodyGroup.add(bottomCap);

  // Front half shell: Solid material (toggles opacity smoothly when cutaway ON/OFF)
  const frontSolidGeo = trackGeo(
    new THREE.CylinderGeometry(0.45, 0.43, 1.38, 32, 1, false, -Math.PI * 0.5, Math.PI)
  );
  const frontSolidMat = materials.casingOuter.clone();
  frontSolidMat.opacity = 0;
  frontSolidMat.visible = false;
  const frontSolidMesh = new THREE.Mesh(frontSolidGeo, frontSolidMat);
  frontSolidMesh.position.y = -0.14;
  bodyGroup.add(frontSolidMesh);
  casingSolidMeshes.push(frontSolidMesh);

  // Front half shell: Cutaway optical ghost shell (visible when cutaway ON)
  const frontGlassMesh = new THREE.Mesh(frontSolidGeo, materials.casingCutawayGlass);
  frontGlassMesh.position.y = -0.14;
  frontGlassMesh.renderOrder = 5;
  bodyGroup.add(frontGlassMesh);
  casingGlassMeshes.push(frontGlassMesh);

  // Cutaway wall cross-section rim strips (left & right edges at z = 0)
  const rimStripGeo = trackGeo(new THREE.BoxGeometry(0.032, 1.38, 0.028));
  [-0.435, 0.435].forEach((xEdge) => {
    const strip = new THREE.Mesh(rimStripGeo, materials.casingInnerLip);
    strip.position.set(xEdge, -0.14, 0);
    bodyGroup.add(strip);
  });

  // =========================================================
  // 3D ANNOTATION ANCHORS
  // =========================================================
  const makeAnchor = (x: number, y: number, z: number) => {
    const obj = new THREE.Object3D();
    obj.position.set(x, y, z);
    bodyGroup.add(obj);
    return obj;
  };

  const anchors = {
    roller: makeAnchor(0, 0.9, 0.16),
    shaft: makeAnchor(0, 0.44, 0.06),
    magnet: makeAnchor(0, 0.04, 0.22),
    ironCore: makeAnchor(0.37, -0.15, 0.15),
    coil: makeAnchor(0, -0.65, 0.16),
  };

  return {
    hingeGroup,
    bodyGroup,
    rotorGroup,
    magneticFieldGroup,
    casingSolidMeshes,
    casingGlassMeshes,
    anchors,
    terminalPositiveWorld: new THREE.Vector3(-0.14, -0.9, 0.08),
    terminalNegativeWorld: new THREE.Vector3(0.14, -0.9, 0.08),
    updateCoilParticles,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      frontSolidMat.dispose();
    },
  };
}
