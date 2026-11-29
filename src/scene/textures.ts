import * as THREE from 'three';

export interface ProceduralTextures {
  tireBump: THREE.CanvasTexture;
  knurlBump: THREE.CanvasTexture;
  copperBump: THREE.CanvasTexture;
  copperColor: THREE.CanvasTexture;
  poleNorthMap: THREE.CanvasTexture;
  poleSouthMap: THREE.CanvasTexture;
  frameGraphicMap: THREE.CanvasTexture;
  forkGraphicMap: THREE.CanvasTexture;
  floorShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const applyAniso = (tex: THREE.CanvasTexture, isColor: boolean) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  // 1. Knobby MTB Tire tread + sidewall dynamo track
  const tireCanvas = document.createElement('canvas');
  tireCanvas.width = 512;
  tireCanvas.height = 256;
  const tCtx = tireCanvas.getContext('2d')!;
  tCtx.fillStyle = '#404040';
  tCtx.fillRect(0, 0, 512, 256);
  // Aggressive MTB tread blocks
  tCtx.fillStyle = '#e5e5e5';
  for (let x = 0; x < 512; x += 22) {
    tCtx.fillRect(x, 112, 12, 32);
    tCtx.fillRect(x + 8, 76, 10, 26);
    tCtx.fillRect(x + 8, 154, 10, 26);
  }
  // Sidewall dynamo traction ribs
  tCtx.fillStyle = '#bdbdbd';
  for (let x = 0; x < 512; x += 6) {
    tCtx.fillRect(x, 38, 3, 24);
    tCtx.fillRect(x, 194, 3, 24);
  }
  const tireBump = new THREE.CanvasTexture(tireCanvas);
  tireBump.wrapS = THREE.RepeatWrapping;
  tireBump.wrapT = THREE.ClampToEdgeWrapping;
  tireBump.repeat.set(22, 1);
  applyAniso(tireBump, false);

  // 2. Knurled metal roller bump map
  const knurlCanvas = document.createElement('canvas');
  knurlCanvas.width = 256;
  knurlCanvas.height = 128;
  const kCtx = knurlCanvas.getContext('2d')!;
  kCtx.fillStyle = '#404040';
  kCtx.fillRect(0, 0, 256, 128);
  kCtx.fillStyle = '#e5e5e5';
  for (let x = 0; x < 256; x += 8) {
    kCtx.fillRect(x, 0, 4, 128);
  }
  kCtx.fillStyle = '#999999';
  for (let y = 0; y < 128; y += 16) {
    kCtx.fillRect(0, y, 256, 3);
  }
  const knurlBump = new THREE.CanvasTexture(knurlCanvas);
  knurlBump.wrapS = THREE.RepeatWrapping;
  knurlBump.wrapT = THREE.RepeatWrapping;
  knurlBump.repeat.set(3, 1);
  applyAniso(knurlBump, false);

  // 3. Copper wire winding color & bump textures
  const copperColorCanvas = document.createElement('canvas');
  copperColorCanvas.width = 256;
  copperColorCanvas.height = 256;
  const ccCtx = copperColorCanvas.getContext('2d')!;
  const copperBumpCanvas = document.createElement('canvas');
  copperBumpCanvas.width = 256;
  copperBumpCanvas.height = 256;
  const cbCtx = copperBumpCanvas.getContext('2d')!;

  for (let y = 0; y < 256; y += 8) {
    const grad = ccCtx.createLinearGradient(0, y, 0, y + 8);
    grad.addColorStop(0, '#78350f');
    grad.addColorStop(0.25, '#d97706');
    grad.addColorStop(0.5, '#fbbf24');
    grad.addColorStop(0.75, '#b45309');
    grad.addColorStop(1, '#451a03');
    ccCtx.fillStyle = grad;
    ccCtx.fillRect(0, y, 256, 8);

    const bGrad = cbCtx.createLinearGradient(0, y, 0, y + 8);
    bGrad.addColorStop(0, '#181818');
    bGrad.addColorStop(0.5, '#ffffff');
    bGrad.addColorStop(1, '#181818');
    cbCtx.fillStyle = bGrad;
    cbCtx.fillRect(0, y, 256, 8);
  }
  const copperColor = new THREE.CanvasTexture(copperColorCanvas);
  copperColor.wrapS = THREE.RepeatWrapping;
  copperColor.wrapT = THREE.RepeatWrapping;
  copperColor.repeat.set(1, 3);
  applyAniso(copperColor, true);

  const copperBump = new THREE.CanvasTexture(copperBumpCanvas);
  copperBump.wrapS = THREE.RepeatWrapping;
  copperBump.wrapT = THREE.RepeatWrapping;
  copperBump.repeat.set(1, 3);
  applyAniso(copperBump, false);

  // 4. Magnet Pole Labels ('N' and 'S')
  const makePoleTexture = (letter: 'N' | 'S', bgHex: string, edgeHex: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, bgHex);
    grad.addColorStop(1, edgeHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 236, 236);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 144px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.fillText(letter, 128, 134);

    const tex = new THREE.CanvasTexture(c);
    return applyAniso(tex, true);
  };

  const poleNorthMap = makePoleTexture('N', '#ef4444', '#b91c1c');
  const poleSouthMap = makePoleTexture('S', '#3b82f6', '#1d4ed8');

  // 5. MTB Frame Metallic Teal-Blue with Crisp White Graphic Decal (inspired by reference MTB)
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = 512;
  frameCanvas.height = 256;
  const frCtx = frameCanvas.getContext('2d')!;
  const frameGrad = frCtx.createLinearGradient(0, 0, 512, 256);
  frameGrad.addColorStop(0, '#1e5b78');
  frameGrad.addColorStop(0.5, '#256c8d');
  frameGrad.addColorStop(1, '#164962');
  frCtx.fillStyle = frameGrad;
  frCtx.fillRect(0, 0, 512, 256);

  // Sport white geometric decal text/stripes along tube
  frCtx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  frCtx.font = 'italic 700 54px "Plus Jakarta Sans", sans-serif';
  frCtx.textAlign = 'center';
  frCtx.textBaseline = 'middle';
  frCtx.fillText('FARLLERI', 256, 86);
  frCtx.fillText('FARLLERI', 256, 214);
  const frameGraphicMap = new THREE.CanvasTexture(frameCanvas);
  applyAniso(frameGraphicMap, true);

  // Fork leg angled white & silver speed stripes (matching reference close-up)
  const forkCanvas = document.createElement('canvas');
  forkCanvas.width = 256;
  forkCanvas.height = 256;
  const fkCtx = forkCanvas.getContext('2d')!;
  fkCtx.fillStyle = '#1e5b78';
  fkCtx.fillRect(0, 0, 256, 256);
  fkCtx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  for (let i = 0; i < 4; i++) {
    fkCtx.beginPath();
    fkCtx.moveTo(40, 120 + i * 24);
    fkCtx.lineTo(135, 96 + i * 24);
    fkCtx.lineTo(135, 108 + i * 24);
    fkCtx.lineTo(40, 132 + i * 24);
    fkCtx.closePath();
    fkCtx.fill();
  }
  const forkGraphicMap = new THREE.CanvasTexture(forkCanvas);
  applyAniso(forkGraphicMap, true);

  // 6. Soft studio floor contact shadow
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.clearRect(0, 0, 512, 512);
  const rad = fCtx.createRadialGradient(256, 256, 16, 256, 256, 250);
  rad.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
  rad.addColorStop(0.5, 'rgba(2, 6, 23, 0.38)');
  rad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  fCtx.fillStyle = rad;
  fCtx.fillRect(0, 0, 512, 512);
  const floorShadowMap = new THREE.CanvasTexture(floorCanvas);
  applyAniso(floorShadowMap, true);

  return {
    tireBump,
    knurlBump,
    copperBump,
    copperColor,
    poleNorthMap,
    poleSouthMap,
    frameGraphicMap,
    forkGraphicMap,
    floorShadowMap,
    dispose: () => {
      tireBump.dispose();
      knurlBump.dispose();
      copperBump.dispose();
      copperColor.dispose();
      poleNorthMap.dispose();
      poleSouthMap.dispose();
      frameGraphicMap.dispose();
      forkGraphicMap.dispose();
      floorShadowMap.dispose();
    },
  };
}
