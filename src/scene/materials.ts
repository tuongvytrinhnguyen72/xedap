import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface DynamoMaterials {
  tireRubber: THREE.MeshStandardMaterial;
  rimBlackAnodized: THREE.MeshStandardMaterial;
  rimAccentWhite: THREE.MeshStandardMaterial;
  spokeBlack: THREE.MeshStandardMaterial;
  discRotorSteel: THREE.MeshStandardMaterial;
  caliperRedPad: THREE.MeshStandardMaterial;
  chromeRim: THREE.MeshStandardMaterial;
  tealFramePaint: THREE.MeshPhysicalMaterial;
  tealDownTubeDecal: THREE.MeshPhysicalMaterial;
  tealForkDecal: THREE.MeshPhysicalMaterial;
  anodizedBlack: THREE.MeshStandardMaterial;
  forkLockoutRed: THREE.MeshStandardMaterial;
  amberReflector: THREE.MeshStandardMaterial;
  redReflector: THREE.MeshStandardMaterial;
  saddleLeather: THREE.MeshStandardMaterial;
  darkSteelHardware: THREE.MeshStandardMaterial;
  knurledSteel: THREE.MeshStandardMaterial;
  rotorShaftSteel: THREE.MeshStandardMaterial;
  brassCollar: THREE.MeshStandardMaterial;
  magnetNorth: THREE.MeshStandardMaterial;
  magnetSouth: THREE.MeshStandardMaterial;
  softIronCore: THREE.MeshStandardMaterial;
  copperCoil: THREE.MeshStandardMaterial;
  casingOuter: THREE.MeshPhysicalMaterial;
  casingCutawayGlass: THREE.MeshPhysicalMaterial;
  casingInnerLip: THREE.MeshStandardMaterial;
  wireRed: THREE.MeshStandardMaterial;
  wireDark: THREE.MeshStandardMaterial;
  headlampChrome: THREE.MeshStandardMaterial;
  headlampReflector: THREE.MeshStandardMaterial;
  headlampGlass: THREE.MeshPhysicalMaterial;
  filamentGlow: THREE.MeshStandardMaterial;
  headlampBeam: THREE.MeshBasicMaterial;
  storageBody: THREE.MeshStandardMaterial;
  storageLedBase: THREE.MeshStandardMaterial;
  fieldLineBlue: THREE.MeshBasicMaterial;
  currentParticle: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createDynamoMaterials(
  textures: ProceduralTextures,
  isSoftwareGl: boolean
): DynamoMaterials {
  const allMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    allMaterials.push(m);
    return m;
  };

  // MTB knobby tire rubber (deep matte black)
  const tireRubber = track(
    new THREE.MeshStandardMaterial({
      color: 0x161619,
      roughness: 0.9,
      metalness: 0.04,
      bumpMap: textures.tireBump,
      bumpScale: 0.042,
    })
  );

  // Double-wall black anodized alloy rim + white stripe accent
  const rimBlackAnodized = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.34,
      metalness: 0.78,
    })
  );

  const rimAccentWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.45,
      metalness: 0.15,
    })
  );

  // Black stainless spokes (matching reference MTB photos)
  const spokeBlack = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.32,
      metalness: 0.84,
    })
  );

  // Brushed stainless 160mm disc rotor
  const discRotorSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe3ec,
      roughness: 0.22,
      metalness: 0.94,
    })
  );

  // Red brake pad tabs inside caliper (visible in image_0a9e1301.png)
  const caliperRedPad = track(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.45,
      metalness: 0.25,
    })
  );

  // Polished aluminum / chrome accents
  const chromeRim = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.93,
    })
  );

  // Satin metallic teal-blue bicycle frame paint (exact match to reference MTB)
  const tealFramePaint = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e5c78,
      roughness: 0.28,
      metalness: 0.56,
      clearcoat: 0.68,
      clearcoatRoughness: 0.18,
    })
  );

  const tealDownTubeDecal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.frameGraphicMap,
      roughness: 0.28,
      metalness: 0.45,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    })
  );

  const tealForkDecal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.forkGraphicMap,
      roughness: 0.28,
      metalness: 0.45,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    })
  );

  // Matte anodized black (fork stanchions, stem, handlebar, seatpost, crank arms, kickstand)
  const anodizedBlack = track(
    new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.38,
      metalness: 0.68,
    })
  );

  // Red anodized fork lockout dial
  const forkLockoutRed = track(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.28,
      metalness: 0.72,
    })
  );

  // Amber spoke reflector & red rear reflector
  const amberReflector = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xb45309),
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.1,
    })
  );

  const redReflector = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0x991b1b),
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.1,
    })
  );

  // Saddle & grips matte synthetic leather/rubber
  const saddleLeather = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1d24,
      roughness: 0.82,
      metalness: 0.05,
    })
  );

  // Dark powder-coated mounting bracket / bolts / calipers
  const darkSteelHardware = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.48,
      metalness: 0.68,
    })
  );

  // Knurled friction roller ("Núm xoay")
  const knurledSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.48,
      metalness: 0.82,
      bumpMap: textures.knurlBump,
      bumpScale: 0.035,
    })
  );

  // Mirror-finished steel rotor shaft ("Trục quay")
  const rotorShaftSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.14,
      metalness: 0.95,
    })
  );

  // Brass bearing bushing
  const brassCollar = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.32,
      metalness: 0.88,
    })
  );

  // Permanent magnet North (Red) & South (Blue)
  const magnetNorth = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.poleNorthMap,
      roughness: 0.36,
      metalness: 0.25,
    })
  );

  const magnetSouth = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.poleSouthMap,
      roughness: 0.36,
      metalness: 0.25,
    })
  );

  // Laminated soft iron U-core ("Lõi sắt non")
  const softIronCore = track(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.56,
      metalness: 0.72,
    })
  );

  // Enameled copper wire coil ("Cuộn dây dẫn")
  const copperCoil = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      map: textures.copperColor,
      bumpMap: textures.copperBump,
      bumpScale: 0.025,
      roughness: 0.24,
      metalness: 0.88,
    })
  );

  // Solid outer dynamo housing
  const casingOuter = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      roughness: 0.32,
      metalness: 0.78,
      clearcoat: 0.35,
      transparent: true,
      opacity: 1,
    })
  );

  // Cutaway X-ray front shell
  const casingCutawayGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.1,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.78,
      ior: 1.48,
      thickness: 0.15,
      transparent: true,
      opacity: isSoftwareGl ? 0.2 : 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const casingInnerLip = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.85,
      transparent: true,
      opacity: 0.85,
    })
  );

  const wireRed = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.65,
      metalness: 0.05,
    })
  );

  const wireDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.7,
      metalness: 0.05,
    })
  );

  const headlampChrome = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.94,
    })
  );

  const headlampReflector = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.08,
      metalness: 0.98,
      side: THREE.DoubleSide,
    })
  );

  const headlampGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfefce8,
      roughness: 0.08,
      metalness: 0,
      transmission: isSoftwareGl ? 0 : 0.85,
      ior: 1.5,
      thickness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 0.9,
      depthWrite: false,
    })
  );

  const filamentGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.05,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const headlampBeam = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const storageBody = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.62,
    })
  );

  const storageLedBase = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.3,
      metalness: 0.2,
    })
  );

  const fieldLineBlue = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const currentParticle = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: new THREE.Color(0xfacc15),
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1,
    })
  );

  return {
    tireRubber,
    rimBlackAnodized,
    rimAccentWhite,
    spokeBlack,
    discRotorSteel,
    caliperRedPad,
    chromeRim,
    tealFramePaint,
    tealDownTubeDecal,
    tealForkDecal,
    anodizedBlack,
    forkLockoutRed,
    amberReflector,
    redReflector,
    saddleLeather,
    darkSteelHardware,
    knurledSteel,
    rotorShaftSteel,
    brassCollar,
    magnetNorth,
    magnetSouth,
    softIronCore,
    copperCoil,
    casingOuter,
    casingCutawayGlass,
    casingInnerLip,
    wireRed,
    wireDark,
    headlampChrome,
    headlampReflector,
    headlampGlass,
    filamentGlow,
    headlampBeam,
    storageBody,
    storageLedBase,
    fieldLineBlue,
    currentParticle,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
