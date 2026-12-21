import * as THREE from 'three';

interface MaterialTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
}

const cache = new Map<string, MaterialTextureSet>();

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return [canvas, ctx];
}

function toRepeatTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Brushed anodized steel / aluminum texture set for tracks, blocks, and hoists.
 */
export function getBrushedMetalTextures(
  tint = '#B8C4D0',
  repeatX = 2,
  repeatY = 2,
): MaterialTextureSet {
  const key = `metal_${tint}_${repeatX}_${repeatY}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const [cColor, ctxC] = makeCanvas(512, 512);
  ctxC.fillStyle = tint;
  ctxC.fillRect(0, 0, 512, 512);

  const [cRough, ctxR] = makeCanvas(512, 512);
  ctxR.fillStyle = '#4B4B4B';
  ctxR.fillRect(0, 0, 512, 512);

  // Fine directional anisotropic grain
  for (let i = 0; i < 1400; i++) {
    const y = Math.floor((i * 197) % 512);
    const x = (i * 83) % 512;
    const len = 60 + ((i * 31) % 240);
    const alpha = 0.04 + ((i * 13) % 10) * 0.008;
    const bright = i % 2 === 0 ? 255 : 20;
    ctxC.fillStyle = `rgba(${bright},${bright},${bright},${alpha})`;
    ctxC.fillRect(x, y, len, 1);

    const rVal = 55 + ((i * 29) % 70);
    ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    ctxR.fillRect(x, y, len, 1);
  }

  const set: MaterialTextureSet = {
    map: toRepeatTexture(cColor, repeatX, repeatY, true),
    roughnessMap: toRepeatTexture(cRough, repeatX, repeatY, false),
    bumpMap: toRepeatTexture(cRough, repeatX, repeatY, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Warm oak laboratory bench wood grain texture set.
 */
export function getOakWoodTextures(repeatX = 3, repeatY = 2): MaterialTextureSet {
  const key = `oak_${repeatX}_${repeatY}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const [cColor, ctxC] = makeCanvas(512, 512);
  const grad = ctxC.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#7A5434');
  grad.addColorStop(0.5, '#6C492C');
  grad.addColorStop(1, '#7D5838');
  ctxC.fillStyle = grad;
  ctxC.fillRect(0, 0, 512, 512);

  const [cBump, ctxB] = makeCanvas(512, 512);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.06) * 8 + Math.sin(y * 0.19) * 3;
    const dark = (Math.sin((y + wave) * 0.25) + 1) * 0.5;
    ctxC.fillStyle = `rgba(38, 22, 10, ${0.05 + dark * 0.14})`;
    ctxC.fillRect(0, y, 512, 2);

    const b = Math.floor(110 + dark * 36);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(0, y, 512, 2);
  }

  const set: MaterialTextureSet = {
    map: toRepeatTexture(cColor, repeatX, repeatY, true),
    bumpMap: toRepeatTexture(cBump, repeatX, repeatY, false),
    roughnessMap: toRepeatTexture(cBump, repeatX, repeatY, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Optical bench matte slate floor with calibrated 1 m & 0.25 m ruler ticks.
 */
export function getOpticalBenchTextures(repeatX = 12, repeatY = 12): MaterialTextureSet {
  const key = `bench_${repeatX}_${repeatY}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const [cColor, ctxC] = makeCanvas(512, 512);
  ctxC.fillStyle = '#18202B';
  ctxC.fillRect(0, 0, 512, 512);

  // Subtle 0.25 m sub-grid
  ctxC.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctxC.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const p = i * 128;
    ctxC.beginPath();
    ctxC.moveTo(p, 0);
    ctxC.lineTo(p, 512);
    ctxC.moveTo(0, p);
    ctxC.lineTo(512, p);
    ctxC.stroke();
  }

  // Primary 1.0 m precision border lines
  ctxC.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctxC.lineWidth = 2;
  ctxC.strokeRect(1, 1, 510, 510);

  // Optical bench tapped mounting holes (M6 grid look)
  ctxC.fillStyle = 'rgba(10, 14, 20, 0.72)';
  for (let gx = 64; gx < 512; gx += 128) {
    for (let gy = 64; gy < 512; gy += 128) {
      ctxC.beginPath();
      ctxC.arc(gx, gy, 5, 0, Math.PI * 2);
      ctxC.fill();
    }
  }

  const set: MaterialTextureSet = {
    map: toRepeatTexture(cColor, repeatX, repeatY, true),
  };
  cache.set(key, set);
  return set;
}

/**
 * Textured dark vulcanized rubber (bumpers, grip pads, friction treads).
 */
export function getRubberTextures(): MaterialTextureSet {
  const key = 'rubber_pad';
  const existing = cache.get(key);
  if (existing) return existing;

  const [cColor, ctxC] = makeCanvas(256, 256);
  ctxC.fillStyle = '#20242A';
  ctxC.fillRect(0, 0, 256, 256);

  const [cBump, ctxB] = makeCanvas(256, 256);
  ctxB.fillStyle = '#7A7A7A';
  ctxB.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const v = 24 + ((i * 17) % 24);
    ctxC.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctxC.fillRect(x, y, 2, 2);

    const b = 95 + ((i * 23) % 60);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(x, y, 2, 2);
  }

  const set: MaterialTextureSet = {
    map: toRepeatTexture(cColor, 2, 2, true),
    bumpMap: toRepeatTexture(cBump, 2, 2, false),
  };
  cache.set(key, set);
  return set;
}
