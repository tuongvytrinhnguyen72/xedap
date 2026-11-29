import * as THREE from 'three';
import { DynamoMaterials } from './materials';

export interface BicycleAndWheelBuild {
  rootGroup: THREE.Group;
  wheelSpinGroup: THREE.Group;
  rearWheelSpinGroup: THREE.Group;
  crankSpinGroup: THREE.Group;
  pedalLeftGroup: THREE.Group;
  pedalRightGroup: THREE.Group;
  dispose: () => void;
}

export const WHEEL_CENTER = new THREE.Vector3(0, 0.35, 0);
export const REAR_WHEEL_CENTER = new THREE.Vector3(-7.15, 0.35, 0);
export const BB_CENTER = new THREE.Vector3(-4.05, 0.12, 0);
export const TIRE_MAJOR_RADIUS = 2.24;
export const TIRE_TUBE_RADIUS = 0.18; // Outer radius = 2.42

export function buildBicycleAndWheel(materials: DynamoMaterials): BicycleAndWheelBuild {
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const rootGroup = new THREE.Group();
  rootGroup.name = 'bicycle_assembly';

  // Helper: 160mm Ventilated Disc Brake Rotor Geometry (matching image_0a9e1301.png)
  const buildDiscRotor = (): THREE.Group => {
    const rotorGroup = new THREE.Group();
    const outerR = 0.72;
    const innerTrackR = 0.51;
    const hubR = 0.21;

    // Outer perforated braking ring
    const ringShape = new THREE.Shape();
    const waveSegments = 24;
    for (let i = 0; i <= waveSegments; i++) {
      const a = (i / waveSegments) * Math.PI * 2;
      const r = outerR + (i % 2 === 0 ? 0.018 : -0.012);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ringShape.moveTo(x, y);
      else ringShape.lineTo(x, y);
    }
    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, innerTrackR, 0, Math.PI * 2, true);
    ringShape.holes.push(innerHole);

    // 18 cooling drill holes around braking track
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const rMid = (outerR + innerTrackR) * 0.5 + (i % 2 === 0 ? 0.025 : -0.02);
      const hole = new THREE.Path();
      hole.absarc(Math.cos(a) * rMid, Math.sin(a) * rMid, 0.024, 0, Math.PI * 2, true);
      ringShape.holes.push(hole);
    }

    const ringGeo = trackGeo(
      new THREE.ExtrudeGeometry(ringShape, { depth: 0.02, bevelEnabled: false })
    );
    ringGeo.translate(0, 0, -0.01);
    rotorGroup.add(new THREE.Mesh(ringGeo, materials.discRotorSteel));

    // Hub mounting flange
    const centerGeo = trackGeo(new THREE.CylinderGeometry(hubR, hubR, 0.022, 24));
    centerGeo.rotateX(Math.PI / 2);
    rotorGroup.add(new THREE.Mesh(centerGeo, materials.discRotorSteel));

    // 6 curved spider arms + 6 stainless Torx rotor bolts
    const armGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.052, 0.02));
    const boltGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.036, 6));
    boltGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arm = new THREE.Mesh(armGeo, materials.discRotorSteel);
      arm.position.set(Math.cos(a + 0.25) * 0.36, Math.sin(a + 0.25) * 0.36, 0);
      arm.rotation.z = a + 0.65;
      rotorGroup.add(arm);

      const bolt = new THREE.Mesh(boltGeo, materials.chromeRim);
      bolt.position.set(Math.cos(a) * 0.155, Math.sin(a) * 0.155, -0.01);
      rotorGroup.add(bolt);
    }

    return rotorGroup;
  };

  // Helper: Mechanical Disc Brake Caliper (YIN-ING style from image_0a9e1301.png)
  const buildBrakeCaliper = (): THREE.Group => {
    const calGroup = new THREE.Group();
    const bodyGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.2));
    const bodyMesh = new THREE.Mesh(bodyGeo, materials.anodizedBlack);
    calGroup.add(bodyMesh);

    const armGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.22, 0.07));
    const actArm = new THREE.Mesh(armGeo, materials.darkSteelHardware);
    actArm.position.set(0.06, 0.1, -0.12);
    actArm.rotation.z = -0.35;
    calGroup.add(actArm);

    // Red brake pad tabs peeking out
    const padGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.09));
    const padMesh = new THREE.Mesh(padGeo, materials.caliperRedPad);
    padMesh.position.set(-0.02, -0.06, 0);
    calGroup.add(padMesh);

    return calGroup;
  };

  // Helper: Complete MTB Wheel Builder (Knobby Tire, Deep Rim, 32 Spokes, Reflector, Disc Rotor)
  const buildMtbWheel = (isRear: boolean): THREE.Group => {
    const wheelGroup = new THREE.Group();

    // Tire Torus
    const tireGeo = trackGeo(new THREE.TorusGeometry(TIRE_MAJOR_RADIUS, TIRE_TUBE_RADIUS, 24, 96));
    const tireMesh = new THREE.Mesh(tireGeo, materials.tireRubber);
    tireMesh.castShadow = true;
    tireMesh.receiveShadow = true;
    wheelGroup.add(tireMesh);

    // Instanced Knobby Tread Lugs around tire crown
    const lugCount = 60;
    const lugGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.048, 0.18));
    const lugsInstanced = new THREE.InstancedMesh(lugGeo, materials.tireRubber, lugCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const r = TIRE_MAJOR_RADIUS + TIRE_TUBE_RADIUS - 0.005;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      dummy.rotation.set(0, 0, a + Math.PI / 2);
      dummy.updateMatrix();
      lugsInstanced.setMatrixAt(i, dummy.matrix);
    }
    lugsInstanced.instanceMatrix.needsUpdate = true;
    lugsInstanced.computeBoundingSphere();
    wheelGroup.add(lugsInstanced);

    // Double-wall black anodized alloy rim
    const rimGeo = trackGeo(new THREE.TorusGeometry(2.04, 0.075, 16, 96));
    const rimMesh = new THREE.Mesh(rimGeo, materials.rimBlackAnodized);
    rimMesh.castShadow = true;
    wheelGroup.add(rimMesh);

    const rimBedGeo = trackGeo(new THREE.CylinderGeometry(1.97, 1.97, 0.15, 72, 1, true));
    rimBedGeo.rotateX(Math.PI / 2);
    wheelGroup.add(new THREE.Mesh(rimBedGeo, materials.rimBlackAnodized));

    // White sporty rim decal arcs (2 opposite arcs like reference MTB)
    const accentGeo = trackGeo(new THREE.TorusGeometry(1.99, 0.02, 8, 24, Math.PI * 0.35));
    [0.3, Math.PI + 0.3].forEach((rot) => {
      [-0.068, 0.068].forEach((zSide) => {
        const arc = new THREE.Mesh(accentGeo, materials.rimAccentWhite);
        arc.position.z = zSide;
        arc.rotation.z = rot;
        wheelGroup.add(arc);
      });
    });

    // Brass Schrader valve stem
    const valveGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.18, 10));
    const valve = new THREE.Mesh(valveGeo, materials.brassCollar);
    valve.position.set(0, -1.89, 0);
    wheelGroup.add(valve);

    // Hub Barrel & Flanges
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.56, 24));
    hubGeo.rotateX(Math.PI / 2);
    wheelGroup.add(new THREE.Mesh(hubGeo, materials.anodizedBlack));

    const flangeGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 28));
    flangeGeo.rotateX(Math.PI / 2);
    [-0.19, 0.19].forEach((zPos) => {
      const flange = new THREE.Mesh(flangeGeo, materials.anodizedBlack);
      flange.position.z = zPos;
      wheelGroup.add(flange);
    });

    // 32 Black Stainless Spokes (3-cross tangential lace)
    const spokeCount = 32;
    const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 1, 6));
    const spokesInstanced = new THREE.InstancedMesh(spokeGeo, materials.spokeBlack, spokeCount);
    const sStart = new THREE.Vector3();
    const sEnd = new THREE.Vector3();
    const sMid = new THREE.Vector3();
    const sDir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion();

    for (let i = 0; i < spokeCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const baseAngle = (i / spokeCount) * Math.PI * 2;
      const hubAngle = baseAngle + (i % 4 < 2 ? 0.42 : -0.42);
      sStart.set(Math.cos(hubAngle) * 0.22, Math.sin(hubAngle) * 0.22, side * 0.19);
      sEnd.set(Math.cos(baseAngle) * 1.96, Math.sin(baseAngle) * 1.96, 0);
      sMid.addVectors(sStart, sEnd).multiplyScalar(0.5);
      sDir.subVectors(sEnd, sStart);
      const len = sDir.length();
      sDir.normalize();
      quat.setFromUnitVectors(up, sDir);
      dummy.position.copy(sMid);
      dummy.quaternion.copy(quat);
      dummy.scale.set(1, len, 1);
      dummy.updateMatrix();
      spokesInstanced.setMatrixAt(i, dummy.matrix);
    }
    spokesInstanced.instanceMatrix.needsUpdate = true;
    spokesInstanced.computeBoundingSphere();
    wheelGroup.add(spokesInstanced);

    // Amber Spoke Reflector (matching reference MTB)
    const reflGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.04));
    const reflMesh = new THREE.Mesh(reflGeo, materials.amberReflector);
    reflMesh.position.set(0, 1.38, 0.02);
    reflMesh.rotation.z = -0.15;
    wheelGroup.add(reflMesh);

    // 160mm Disc Brake Rotor on Left (-Z) Side
    const discRotor = buildDiscRotor();
    discRotor.position.z = -0.25;
    wheelGroup.add(discRotor);

    // Rear 7-Speed Freewheel Cassette on Right (+Z) Side
    if (isRear) {
      const sprocketRadii = [0.36, 0.31, 0.26, 0.22, 0.18, 0.15];
      sprocketRadii.forEach((r, idx) => {
        const cogGeo = trackGeo(new THREE.CylinderGeometry(r, r, 0.018, 20));
        cogGeo.rotateX(Math.PI / 2);
        const cog = new THREE.Mesh(cogGeo, idx === 0 ? materials.anodizedBlack : materials.chromeRim);
        cog.position.z = 0.22 + idx * 0.026;
        wheelGroup.add(cog);
      });
    }

    return wheelGroup;
  };

  // --- 1. FRONT & REAR MTB WHEELS ---
  const wheelSpinGroup = buildMtbWheel(false);
  wheelSpinGroup.position.copy(WHEEL_CENTER);
  rootGroup.add(wheelSpinGroup);

  const rearWheelSpinGroup = buildMtbWheel(true);
  rearWheelSpinGroup.position.copy(REAR_WHEEL_CENTER);
  rootGroup.add(rearWheelSpinGroup);

  // --- 2. METALLIC TEAL-BLUE SUSPENSION FORK & COCKPIT ---
  const frameGroup = new THREE.Group();
  rootGroup.add(frameGroup);

  // Helper to build a tapered or straight cylinder between two 3D points
  const addTubeSegment = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    rBottom: number,
    rTop: number,
    mat: THREE.Material,
    parent: THREE.Object3D = frameGroup
  ) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geo = trackGeo(new THREE.CylinderGeometry(rTop, rBottom, len, 20));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Front Axle & Nuts
  addTubeSegment(
    new THREE.Vector3(0, 0.35, -0.39),
    new THREE.Vector3(0, 0.35, 0.39),
    0.055,
    0.055,
    materials.anodizedBlack
  );

  // Front Suspension Fork Lower Legs (Teal-Blue Metallic, tilted ~20 deg)
  [-1, 1].forEach((side) => {
    const dropout = new THREE.Vector3(0, 0.35, side * 0.34);
    const sealTop = new THREE.Vector3(-0.78, 2.5, side * 0.33);
    const crownPt = new THREE.Vector3(-1.14, 3.48, side * 0.29);

    // Teal lower fork slider with sport decal
    addTubeSegment(dropout, sealTop, 0.105, 0.118, materials.tealForkDecal);

    // Fork dropout tab
    const tabGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.24, 0.06));
    const tab = new THREE.Mesh(tabGeo, materials.tealFramePaint);
    tab.position.copy(dropout);
    frameGroup.add(tab);

    // Black rubber dust seal collar
    addTubeSegment(
      sealTop,
      new THREE.Vector3(-0.82, 2.61, side * 0.325),
      0.122,
      0.118,
      materials.anodizedBlack
    );

    // Upper black anodized stanchion tube
    addTubeSegment(
      new THREE.Vector3(-0.82, 2.61, side * 0.325),
      crownPt,
      0.088,
      0.088,
      materials.anodizedBlack
    );
  });

  // Curved Teal Fork Arch Bridge over Front Tire
  const forkArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 2.48, -0.33),
    new THREE.Vector3(-0.62, 2.95, -0.18),
    new THREE.Vector3(-0.56, 3.04, 0),
    new THREE.Vector3(-0.62, 2.95, 0.18),
    new THREE.Vector3(-0.78, 2.48, 0.33),
  ]);
  const forkArchGeo = trackGeo(new THREE.TubeGeometry(forkArchCurve, 24, 0.075, 12, false));
  const forkArch = new THREE.Mesh(forkArchGeo, materials.tealFramePaint);
  forkArch.castShadow = true;
  frameGroup.add(forkArch);

  // Fork Crown & Red Lockout Cap
  addTubeSegment(
    new THREE.Vector3(-1.14, 3.48, -0.33),
    new THREE.Vector3(-1.14, 3.48, 0.33),
    0.11,
    0.11,
    materials.anodizedBlack
  );
  const lockoutGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 16));
  const lockoutCap = new THREE.Mesh(lockoutGeo, materials.forkLockoutRed);
  lockoutCap.position.set(-1.17, 3.57, 0.29);
  lockoutCap.rotation.z = 0.34;
  frameGroup.add(lockoutCap);

  // Front Disc Brake Caliper on Left Fork Leg (-Z)
  const frontCaliper = buildBrakeCaliper();
  frontCaliper.position.set(-0.62, 0.68, -0.27);
  frontCaliper.rotation.z = -0.45;
  frameGroup.add(frontCaliper);

  // Dynamo Cantilever Mounting Bracket (clamped to Right Fork Leg +Z -> Dynamo Hinge)
  const clampGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.16, 20));
  const forkClamp = new THREE.Mesh(clampGeo, materials.darkSteelHardware);
  forkClamp.position.set(-0.34, 1.28, 0.335);
  forkClamp.rotation.z = 0.34;
  frameGroup.add(forkClamp);

  const dynamoMountCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 1.28, 0.36),
    new THREE.Vector3(0.95, 1.18, 0.42),
    new THREE.Vector3(2.26, 1.08, 0.25),
  ]);
  const dynamoMountGeo = trackGeo(new THREE.TubeGeometry(dynamoMountCurve, 24, 0.05, 12, false));
  const dynamoMount = new THREE.Mesh(dynamoMountGeo, materials.darkSteelHardware);
  dynamoMount.castShadow = true;
  frameGroup.add(dynamoMount);

  // --- 3. DIAMOND MTB FRAME (METALLIC TEAL-BLUE) ---
  const headBottom = new THREE.Vector3(-1.14, 3.48, 0);
  const headTop = new THREE.Vector3(-1.44, 4.24, 0);
  const seatCluster = new THREE.Vector3(-4.92, 2.66, 0);
  const seatTop = new THREE.Vector3(-5.08, 3.12, 0);

  // Head Tube
  addTubeSegment(headBottom, headTop, 0.145, 0.145, materials.tealFramePaint);

  // Hydroformed Down Tube (with FARLLERI decal texture)
  addTubeSegment(
    new THREE.Vector3(-1.23, 3.68, 0),
    BB_CENTER,
    0.16,
    0.175,
    materials.tealDownTubeDecal
  );

  // Sloped Top Tube
  addTubeSegment(
    new THREE.Vector3(-1.38, 4.10, 0),
    seatCluster,
    0.105,
    0.125,
    materials.tealFramePaint
  );

  // Seat Tube
  addTubeSegment(BB_CENTER, seatTop, 0.125, 0.125, materials.tealFramePaint);

  // Bottom Bracket Shell
  addTubeSegment(
    new THREE.Vector3(BB_CENTER.x, BB_CENTER.y, -0.22),
    new THREE.Vector3(BB_CENTER.x, BB_CENTER.y, 0.22),
    0.15,
    0.15,
    materials.anodizedBlack
  );

  // Rear Triangle (Chainstays + Seatstays) & Rear Disc Caliper
  [-1, 1].forEach((side) => {
    const rearDrop = new THREE.Vector3(REAR_WHEEL_CENTER.x, REAR_WHEEL_CENTER.y, side * 0.31);
    addTubeSegment(
      new THREE.Vector3(BB_CENTER.x, BB_CENTER.y, side * 0.14),
      rearDrop,
      0.082,
      0.062,
      materials.tealFramePaint
    );
    addTubeSegment(
      rearDrop,
      new THREE.Vector3(seatCluster.x, seatCluster.y + 0.08, side * 0.11),
      0.052,
      0.064,
      materials.tealFramePaint
    );
  });

  // Rear Axle
  addTubeSegment(
    new THREE.Vector3(REAR_WHEEL_CENTER.x, REAR_WHEEL_CENTER.y, -0.36),
    new THREE.Vector3(REAR_WHEEL_CENTER.x, REAR_WHEEL_CENTER.y, 0.36),
    0.055,
    0.055,
    materials.anodizedBlack
  );

  // Rear Disc Caliper (-Z)
  const rearCaliper = buildBrakeCaliper();
  rearCaliper.position.set(REAR_WHEEL_CENTER.x + 0.48, REAR_WHEEL_CENTER.y + 0.48, -0.27);
  rearCaliper.rotation.z = 0.72;
  frameGroup.add(rearCaliper);

  // --- 4. SADDLE, SEATPOST, STEM & WIDE MTB HANDLEBARS ---
  const seatpostTop = new THREE.Vector3(-5.38, 4.02, 0);
  addTubeSegment(seatTop, seatpostTop, 0.095, 0.095, materials.anodizedBlack);

  // Quick release seat clamp
  const clampSeatGeo = trackGeo(new THREE.CylinderGeometry(0.138, 0.138, 0.09, 18));
  const clampSeat = new THREE.Mesh(clampSeatGeo, materials.anodizedBlack);
  clampSeat.position.copy(seatTop);
  clampSeat.rotation.z = 0.32;
  frameGroup.add(clampSeat);

  // Red Rear Seatpost Reflector
  const rearReflGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.18, 0.12));
  const rearRefl = new THREE.Mesh(rearReflGeo, materials.redReflector);
  rearRefl.position.set(-5.32, 3.68, 0);
  rearRefl.rotation.z = 0.32;
  frameGroup.add(rearRefl);

  // Sculpted Ergonomic MTB Saddle
  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.75, 0.02);
  saddleShape.quadraticCurveTo(-0.7, 0.16, -0.25, 0.12);
  saddleShape.quadraticCurveTo(0.25, 0.08, 0.65, 0.1);
  saddleShape.quadraticCurveTo(0.76, 0.04, 0.68, -0.04);
  saddleShape.quadraticCurveTo(0.1, -0.06, -0.68, -0.06);
  saddleShape.closePath();
  const saddleGeo = trackGeo(
    new THREE.ExtrudeGeometry(saddleShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    })
  );
  saddleGeo.translate(0, 0, -0.19);
  const saddleMesh = new THREE.Mesh(saddleGeo, materials.saddleLeather);
  saddleMesh.position.set(-5.4, 4.12, 0);
  saddleMesh.castShadow = true;
  frameGroup.add(saddleMesh);

  // Stem & Wide Riser MTB Handlebar
  const stemBase = new THREE.Vector3(-1.48, 4.35, 0);
  const stemTip = new THREE.Vector3(-1.14, 4.52, 0);
  addTubeSegment(headTop, stemBase, 0.1, 0.1, materials.anodizedBlack);
  addTubeSegment(stemBase, stemTip, 0.085, 0.085, materials.anodizedBlack);

  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.26, 4.62, -1.22),
    new THREE.Vector3(-1.16, 4.56, -0.55),
    new THREE.Vector3(-1.14, 4.52, 0),
    new THREE.Vector3(-1.16, 4.56, 0.55),
    new THREE.Vector3(-1.26, 4.62, 1.22),
  ]);
  const barGeo = trackGeo(new THREE.TubeGeometry(barCurve, 28, 0.052, 12, false));
  const barMesh = new THREE.Mesh(barGeo, materials.anodizedBlack);
  barMesh.castShadow = true;
  frameGroup.add(barMesh);

  // Rubber Handlebar Grips & Brake Levers
  [-1, 1].forEach((side) => {
    const gripGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.45, 16));
    gripGeo.rotateX(Math.PI / 2);
    const grip = new THREE.Mesh(gripGeo, materials.saddleLeather);
    grip.position.set(-1.22, 4.6, side * 1.02);
    grip.rotation.y = side * -0.14;
    frameGroup.add(grip);

    const leverGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.14));
    const lever = new THREE.Mesh(leverGeo, materials.anodizedBlack);
    lever.position.set(-1.04, 4.54, side * 0.72);
    lever.rotation.y = side * -0.3;
    frameGroup.add(lever);
  });

  // Sweeping Black Brake & Shift Cables (matching reference MTB)
  const cable1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.0, 4.52, 0.68),
    new THREE.Vector3(-0.78, 3.85, 0.42),
    new THREE.Vector3(-0.75, 2.3, -0.25),
    new THREE.Vector3(-0.62, 0.85, -0.28),
  ]);
  const cable2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.0, 4.52, -0.68),
    new THREE.Vector3(-0.88, 3.92, -0.34),
    new THREE.Vector3(-1.42, 3.52, -0.16),
    new THREE.Vector3(-3.8, 0.32, -0.14),
  ]);
  [cable1, cable2].forEach((c) => {
    const cGeo = trackGeo(new THREE.TubeGeometry(c, 28, 0.018, 6, false));
    frameGroup.add(new THREE.Mesh(cGeo, materials.anodizedBlack));
  });

  // --- 5. DRIVETRAIN (SPINNING CRANKSET, PEDALS, CHAIN, DERAILLEUR) & KICKSTAND ---
  const crankSpinGroup = new THREE.Group();
  crankSpinGroup.position.copy(BB_CENTER);
  rootGroup.add(crankSpinGroup);

  // Triple Front Chainring on +Z side
  [0.52, 0.40, 0.28].forEach((r, idx) => {
    const ringGeo = trackGeo(new THREE.CylinderGeometry(r, r, 0.025, 32));
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      idx === 0 ? materials.anodizedBlack : materials.darkSteelHardware
    );
    ring.position.z = 0.27 - idx * 0.032;
    crankSpinGroup.add(ring);
  });

  // Crank Arms & Leveling Pedals
  const buildPedal = (): THREE.Group => {
    const pGroup = new THREE.Group();
    const bodyGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.075, 0.34));
    const body = new THREE.Mesh(bodyGeo, materials.anodizedBlack);
    body.castShadow = true;
    pGroup.add(body);
    return pGroup;
  };

  const armGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.02, 0.055));

  // Right Crank Arm (+Z)
  const rightArm = new THREE.Mesh(armGeo, materials.anodizedBlack);
  rightArm.position.set(0, -0.45, 0.31);
  crankSpinGroup.add(rightArm);

  const pedalRightGroup = buildPedal();
  pedalRightGroup.position.set(0, -0.92, 0.48);
  crankSpinGroup.add(pedalRightGroup);

  // Left Crank Arm (-Z, 180 deg opposite)
  const leftArm = new THREE.Mesh(armGeo, materials.anodizedBlack);
  leftArm.position.set(0, 0.45, -0.27);
  crankSpinGroup.add(leftArm);

  const pedalLeftGroup = buildPedal();
  pedalLeftGroup.position.set(0, 0.92, -0.44);
  crankSpinGroup.add(pedalLeftGroup);

  // Metallic Bicycle Chain (Upper + Lower span between Chainring and Rear Cassette)
  addTubeSegment(
    new THREE.Vector3(BB_CENTER.x, BB_CENTER.y + 0.51, 0.27),
    new THREE.Vector3(REAR_WHEEL_CENTER.x, REAR_WHEEL_CENTER.y + 0.34, 0.25),
    0.024,
    0.024,
    materials.chromeRim
  );
  addTubeSegment(
    new THREE.Vector3(BB_CENTER.x, BB_CENTER.y - 0.51, 0.27),
    new THREE.Vector3(REAR_WHEEL_CENTER.x + 0.15, REAR_WHEEL_CENTER.y - 0.55, 0.25),
    0.024,
    0.024,
    materials.chromeRim
  );

  // Rear Derailleur Cage
  const derBodyGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.38, 0.1));
  const derMesh = new THREE.Mesh(derBodyGeo, materials.anodizedBlack);
  derMesh.position.set(REAR_WHEEL_CENTER.x + 0.1, REAR_WHEEL_CENTER.y - 0.38, 0.28);
  derMesh.rotation.z = 0.25;
  frameGroup.add(derMesh);

  // Black Rear Kickstand (resting solidly at y = -2.10 studio floor)
  addTubeSegment(
    new THREE.Vector3(-6.25, 0.26, -0.31),
    new THREE.Vector3(-6.52, -2.08, -0.78),
    0.055,
    0.07,
    materials.anodizedBlack
  );
  const footGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.06, 0.22));
  const foot = new THREE.Mesh(footGeo, materials.saddleLeather);
  foot.position.set(-6.52, -2.09, -0.78);
  frameGroup.add(foot);

  return {
    rootGroup,
    wheelSpinGroup,
    rearWheelSpinGroup,
    crankSpinGroup,
    pedalLeftGroup,
    pedalRightGroup,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
