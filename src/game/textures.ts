import * as THREE from 'three';

export interface ProceduralTextureSet {
  terrainDetail: THREE.CanvasTexture;
  terrainNormal: THREE.DataTexture;
  terrainRoughness: THREE.DataTexture;
  terrainAo: THREE.DataTexture;
  armorMap: THREE.CanvasTexture;
  armorNormal: THREE.DataTexture;
  armorRoughness: THREE.DataTexture;
  concreteMap: THREE.CanvasTexture;
  concreteNormal: THREE.DataTexture;
  concreteRoughness: THREE.DataTexture;
  concreteAo: THREE.DataTexture;
  sandbagMap: THREE.CanvasTexture;
  sandbagNormal: THREE.DataTexture;
  sandbagRoughness: THREE.DataTexture;
  woodMap: THREE.CanvasTexture;
  woodNormal: THREE.DataTexture;
  woodRoughness: THREE.DataTexture;
  shingleMap: THREE.CanvasTexture;
  shingleNormal: THREE.DataTexture;
  shingleRoughness: THREE.DataTexture;
  gothicStoneMap: THREE.CanvasTexture;
  gothicStoneNormal: THREE.DataTexture;
  gothicStoneRoughness: THREE.DataTexture;
  barkNormal: THREE.DataTexture;
  waterNormal: THREE.DataTexture;
  craterMap: THREE.CanvasTexture;
  reticleMap: THREE.CanvasTexture;
  // Soft billboard VFX sprites & explosion plumes
  smokeSprite: THREE.CanvasTexture;
  fireSprite: THREE.CanvasTexture;
  dirtPlumeSprite: THREE.CanvasTexture;
  dustRingMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  sparkSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  cloudSprite: THREE.CanvasTexture;
  grassBladeMap: THREE.CanvasTexture;
  pineBranchMap: THREE.CanvasTexture;
  leafClusterMap: THREE.CanvasTexture;
  lightRayMap: THREE.CanvasTexture;
  moteMap: THREE.CanvasTexture;
  mistMap: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2D(ix: number, iy: number, seed: number): number {
  let n = ix * 374761393 + iy * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function tileableNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const wrap = (n: number) => ((n % period) + period) % period;

  const n00 = hash2D(wrap(ix), wrap(iy), seed);
  const n10 = hash2D(wrap(ix + 1), wrap(iy), seed);
  const n01 = hash2D(wrap(ix), wrap(iy + 1), seed);
  const n11 = hash2D(wrap(ix + 1), wrap(iy + 1), seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTileable(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    val += tileableNoise(u, v, basePeriod * freq, seed + o * 37) * amp;
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return val / total;
}

/** Tileable cellular / Worley noise for organic stone pitting, soil pebbles, and bark fissures. */
function worleyTileable(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const wrap = (n: number) => ((n % cells) + cells) % cells;
  let minDist = 1.5;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = wrap(ix + ox);
      const cy = wrap(iy + oy);
      const px = ix + ox + hash2D(cx, cy, seed);
      const py = iy + oy + hash2D(cx, cy, seed + 113);
      const dx = px - x;
      const dy = py - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < minDist) minDist = d;
    }
  }
  return Math.min(1, minDist);
}

/** Ridged multifractal noise for sharp cracks, crevices, and bark ridges. */
function ridgedTileable(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = tileableNoise(u, v, basePeriod * freq, seed + o * 53);
    const r = 1 - Math.abs(n * 2 - 1);
    sum += r * r * amp;
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / total;
}

/** Tileable separable 3-tap Gaussian blur to remove noisy high-frequency speckle from heightmaps. */
function smoothHeightField(src: Float32Array, size: number, passes = 1): Float32Array {
  let a = src;
  let b = new Float32Array(size * size);
  const wrap = (n: number) => ((n % size) + size) % size;
  for (let p = 0; p < passes; p++) {
    // Horizontal pass
    for (let y = 0; y < size; y++) {
      const row = y * size;
      for (let x = 0; x < size; x++) {
        b[row + x] = a[row + wrap(x - 1)] * 0.25 + a[row + x] * 0.5 + a[row + wrap(x + 1)] * 0.25;
      }
    }
    // Vertical pass
    for (let y = 0; y < size; y++) {
      const ym = wrap(y - 1) * size;
      const y0 = y * size;
      const yp = wrap(y + 1) * size;
      for (let x = 0; x < size; x++) {
        a[y0 + x] = b[ym + x] * 0.25 + b[y0 + x] * 0.5 + b[yp + x] * 0.25;
      }
    }
  }
  return a;
}

function buildNormalFromHeight(heights: Float32Array, size: number, strength: number, smoothPasses = 1): THREE.DataTexture {
  const clean = smoothPasses > 0 ? smoothHeightField(heights.slice(), size, smoothPasses) : heights;
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => clean[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1))) * strength;
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1))) * strength;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const i = (y * size + x) * 4;
      data[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Derive a crisp cavity ambient-occlusion texture from a heightmap (darkens crevices & pores). */
function buildAoFromHeight(heights: Float32Array, size: number, strength = 0.65): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => heights[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = at(x, y);
      const avg = (at(x - 2, y) + at(x + 2, y) + at(x, y - 2) + at(x, y + 2) + at(x - 1, y - 1) + at(x + 1, y + 1)) / 6;
      const cavity = THREE.MathUtils.clamp(h - avg, -0.5, 0.25);
      const ao = THREE.MathUtils.clamp(1.0 + cavity * strength * 2.4 - (1 - h) * 0.14 * strength, 0.36, 1.0);
      const v = Math.round(ao * 255);
      const i = (y * size + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildGrayDataTex(values: Float32Array, size: number): THREE.DataTexture {
  const clean = smoothHeightField(values.slice(), size, 1);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(THREE.MathUtils.clamp(clean[i], 0, 1) * 255);
    const k = i * 4;
    data[k] = v;
    data[k + 1] = v;
    data[k + 2] = v;
    data[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function setupTex<T extends THREE.Texture>(tex: T, srgb: boolean, aniso: number, rx = 1, ry = 1): T {
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeSpriteTex(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. High-resolution terrain micro-detail (fBm + Worley soil pebbles + ridged cracks)
  const tSize = 512;
  const tCanvas = document.createElement('canvas');
  tCanvas.width = tSize;
  tCanvas.height = tSize;
  const tCtx = tCanvas.getContext('2d')!;
  const tImg = tCtx.createImageData(tSize, tSize);
  const tHeights = new Float32Array(tSize * tSize);
  const tRough = new Float32Array(tSize * tSize);

  for (let y = 0; y < tSize; y++) {
    for (let x = 0; x < tSize; x++) {
      const u = x / tSize;
      const v = y / tSize;
      const broad = fbmTileable(u, v, 4, 3, 19);
      const clump = fbmTileable(u, v, 10, 2, 57);
      const pebbles = 1 - worleyTileable(u, v, 14, 101);
      const h = THREE.MathUtils.clamp(broad * 0.62 + clump * 0.28 + pebbles * 0.10, 0, 1);
      tHeights[y * tSize + x] = h;
      const lum = Math.round(218 + (h - 0.5) * 46);
      const i = (y * tSize + x) * 4;
      tImg.data[i] = Math.min(255, Math.max(0, lum + 3));
      tImg.data[i + 1] = Math.min(255, Math.max(0, lum + 4));
      tImg.data[i + 2] = Math.min(255, Math.max(0, lum - 4));
      tImg.data[i + 3] = 255;

      // Smooth matte soil/grass response with subtle pebble contrast
      tRough[y * tSize + x] = THREE.MathUtils.clamp(0.84 + (1 - h) * 0.12 - pebbles * 0.05, 0.72, 0.98);
    }
  }
  tCtx.putImageData(tImg, 0, 0);
  // Soft organic grass blade sweeps (clean, no harsh pixel static)
  tCtx.lineCap = 'round';
  for (let b = 0; b < 520; b++) {
    const gx = (hash2D(b, 1, 7) * tSize) | 0;
    const gy = (hash2D(b, 2, 7) * tSize) | 0;
    const len = 10 + hash2D(b, 3, 7) * 14;
    const ang = -Math.PI * 0.5 + (hash2D(b, 4, 7) - 0.5) * 1.4;
    const bright = hash2D(b, 5, 7) > 0.5;
    tCtx.strokeStyle = bright ? 'rgba(248, 250, 224, 0.10)' : 'rgba(56, 64, 42, 0.09)';
    tCtx.lineWidth = 2.0;
    tCtx.beginPath();
    tCtx.moveTo(gx, gy);
    tCtx.lineTo(gx + Math.cos(ang) * len, gy + Math.sin(ang) * len);
    tCtx.stroke();
  }
  const terrainDetail = setupTex(new THREE.CanvasTexture(tCanvas), true, aniso, 16, 16);
  const terrainNormal = setupTex(buildNormalFromHeight(tHeights, tSize, 1.35, 2), false, aniso, 16, 16);
  const terrainRoughness = setupTex(buildGrayDataTex(tRough, tSize), false, aniso, 16, 16);
  const terrainAo = setupTex(buildAoFromHeight(smoothHeightField(tHeights.slice(), tSize, 2), tSize, 0.55), false, aniso, 16, 16);

  // 2. Rolled homogeneous painted armor steel (weld seams, rivets, wear scratches, PBR roughness)
  const aSize = 512;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = aSize;
  aCanvas.height = aSize;
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.fillStyle = '#cdd1ca';
  aCtx.fillRect(0, 0, aSize, aSize);
  // Smooth subtle rolled-steel vertical tonal sheen (zero horizontal scanline noise)
  const aGrad = aCtx.createLinearGradient(0, 0, aSize, aSize);
  aGrad.addColorStop(0.0, 'rgba(242,244,238,0.18)');
  aGrad.addColorStop(0.5, 'rgba(182,188,180,0.08)');
  aGrad.addColorStop(1.0, 'rgba(235,238,232,0.16)');
  aCtx.fillStyle = aGrad;
  aCtx.fillRect(0, 0, aSize, aSize);
  // Soft organic weathering patches
  for (let p = 0; p < 36; p++) {
    const px = hash2D(p, 11, 2) * aSize;
    const py = hash2D(p, 12, 2) * aSize;
    const rad = 32 + hash2D(p, 13, 2) * 64;
    const gr = aCtx.createRadialGradient(px, py, 0, px, py, rad);
    gr.addColorStop(0, hash2D(p, 14, 2) > 0.5 ? 'rgba(244,246,240,0.10)' : 'rgba(62,68,60,0.10)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = gr;
    aCtx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  // Subtle bare steel edge scuffs
  aCtx.strokeStyle = 'rgba(238, 240, 236, 0.16)';
  aCtx.lineWidth = 1.4;
  aCtx.lineCap = 'round';
  for (let sc = 0; sc < 28; sc++) {
    const sx = hash2D(sc, 21, 5) * aSize;
    const sy = hash2D(sc, 22, 5) * aSize;
    const ang = hash2D(sc, 23, 5) * Math.PI * 2;
    const len = 14 + hash2D(sc, 24, 5) * 32;
    aCtx.beginPath();
    aCtx.moveTo(sx, sy);
    aCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    aCtx.stroke();
  }
  // Crisp armor plate seams with soft ambient bevel
  aCtx.strokeStyle = 'rgba(42, 48, 42, 0.56)';
  aCtx.lineWidth = 4;
  aCtx.strokeRect(4, 4, aSize - 8, aSize - 8);
  aCtx.beginPath();
  aCtx.moveTo(0, aSize / 2);
  aCtx.lineTo(aSize, aSize / 2);
  aCtx.moveTo(aSize / 2, 0);
  aCtx.lineTo(aSize / 2, aSize);
  aCtx.stroke();
  // Clean bevelled rivets
  for (let i = 32; i < aSize; i += 48) {
    for (const [rx, ry] of [
      [i, 18],
      [i, aSize - 18],
      [i, aSize / 2 - 18],
      [i, aSize / 2 + 18],
    ]) {
      aCtx.fillStyle = 'rgba(38,42,38,0.45)';
      aCtx.beginPath();
      aCtx.arc(rx + 1.5, ry + 1.5, 4.5, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.fillStyle = '#ecefe8';
      aCtx.beginPath();
      aCtx.arc(rx, ry, 4.0, 0, Math.PI * 2);
      aCtx.fill();
    }
  }
  const aImg = aCtx.getImageData(0, 0, aSize, aSize).data;
  const aHeights = new Float32Array(aSize * aSize);
  const aRough = new Float32Array(aSize * aSize);
  for (let y = 0; y < aSize; y++) {
    for (let x = 0; x < aSize; x++) {
      const idx = y * aSize + x;
      const lum = aImg[idx * 4] / 255;
      aHeights[idx] = lum;
      const grime = fbmTileable(x / aSize, y / aSize, 4, 2, 177);
      const seamFactor = lum < 0.45 ? 0.28 : lum > 0.86 ? -0.14 : 0.0;
      aRough[idx] = THREE.MathUtils.clamp(0.42 + grime * 0.16 + seamFactor, 0.24, 0.86);
    }
  }
  const armorMap = setupTex(new THREE.CanvasTexture(aCanvas), true, aniso, 1, 1);
  const armorNormal = setupTex(buildNormalFromHeight(aHeights, aSize, 1.8, 1), false, aniso, 1, 1);
  const armorRoughness = setupTex(buildGrayDataTex(aRough, aSize), false, aniso, 1, 1);

  // 3. Clean architectural poured reinforced concrete with formwork seams & smooth AO
  const cSize = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cSize;
  cCanvas.height = cSize;
  const cCtx = cCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(cSize, cSize);
  const cHeights = new Float32Array(cSize * cSize);
  const cRough = new Float32Array(cSize * cSize);
  for (let y = 0; y < cSize; y++) {
    for (let x = 0; x < cSize; x++) {
      const u = x / cSize;
      const v = y / cSize;
      const base = fbmTileable(u, v, 4, 3, 83);
      const pit = worleyTileable(u, v, 10, 149);
      const crack = Math.pow(ridgedTileable(u, v, 3, 2, 211), 8) * -0.16;
      const board = Math.floor(y / 64);
      const boardTone = (hash2D(board, 3, 99) - 0.5) * 0.06;
      const seam = y % 64 < 3 ? -0.22 : 0;
      const vSeam = (x + board * 128) % 256 < 3 ? -0.16 : 0;
      const hole = ((x % 128) - 64) ** 2 + ((y % 64) - 32) ** 2 < 20 ? -0.34 : 0;
      const h = THREE.MathUtils.clamp(base * 0.88 + pit * 0.12 + boardTone + seam + vSeam + hole + crack, 0, 1);
      cHeights[y * cSize + x] = h;
      const dampStreak = Math.max(0, 1 - v * 2.2) * (fbmTileable(u, 0.2, 6, 2, 77) - 0.42) * 0.18;
      const vCol = Math.round((166 + h * 54) * (1 - Math.max(0, dampStreak)));
      const i = (y * cSize + x) * 4;
      cImg.data[i] = vCol;
      cImg.data[i + 1] = vCol - 2;
      cImg.data[i + 2] = vCol - 6;
      cImg.data[i + 3] = 255;
      cRough[y * cSize + x] = THREE.MathUtils.clamp(0.84 + (1 - h) * 0.12 - Math.max(0, dampStreak) * 0.35, 0.55, 0.96);
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  const concreteMap = setupTex(new THREE.CanvasTexture(cCanvas), true, aniso, 2, 1);
  const concreteNormal = setupTex(buildNormalFromHeight(cHeights, cSize, 2.0, 2), false, aniso, 2, 1);
  const concreteRoughness = setupTex(buildGrayDataTex(cRough, cSize), false, aniso, 2, 1);
  const concreteAo = setupTex(buildAoFromHeight(smoothHeightField(cHeights.slice(), cSize, 2), cSize, 0.65), false, aniso, 2, 1);

  // 4. High-res clean woven burlap sandbag texture (512px, zero pixel shimmer)
  const sSize = 512;
  const sCanvas = document.createElement('canvas');
  sCanvas.width = sSize;
  sCanvas.height = sSize;
  const sCtx = sCanvas.getContext('2d')!;
  const sImg = sCtx.createImageData(sSize, sSize);
  const sHeights = new Float32Array(sSize * sSize);
  const sRough = new Float32Array(sSize * sSize);
  for (let y = 0; y < sSize; y++) {
    for (let x = 0; x < sSize; x++) {
      const warp = Math.sin((x / sSize) * Math.PI * 44) * 0.5 + 0.5;
      const weft = Math.sin((y / sSize) * Math.PI * 44) * 0.5 + 0.5;
      const weave = ((Math.floor(x / 6) + Math.floor(y / 6)) & 1) === 0 ? warp * 0.72 + weft * 0.28 : weft * 0.72 + warp * 0.28;
      const broad = fbmTileable(x / sSize, y / sSize, 4, 2, 127);
      const h = weave * 0.34 + broad * 0.66;
      sHeights[y * sSize + x] = h;
      sRough[y * sSize + x] = THREE.MathUtils.clamp(0.88 + (1 - weave) * 0.08, 0.84, 0.98);
      const i = (y * sSize + x) * 4;
      sImg.data[i] = Math.round(168 + h * 46);
      sImg.data[i + 1] = Math.round(145 + h * 42);
      sImg.data[i + 2] = Math.round(104 + h * 34);
      sImg.data[i + 3] = 255;
    }
  }
  sCtx.putImageData(sImg, 0, 0);
  const sandbagMap = setupTex(new THREE.CanvasTexture(sCanvas), true, aniso, 2, 2);
  const sandbagNormal = setupTex(buildNormalFromHeight(sHeights, sSize, 2.0, 2), false, aniso, 2, 2);
  const sandbagRoughness = setupTex(buildGrayDataTex(sRough, sSize), false, aniso, 2, 2);

  // 5. High-res timber planks with clean organic grain & bevel seams (512px)
  const wSize = 512;
  const wCanvas = document.createElement('canvas');
  wCanvas.width = wSize;
  wCanvas.height = wSize;
  const wCtx = wCanvas.getContext('2d')!;
  const wHeights = new Float32Array(wSize * wSize);
  const wRough = new Float32Array(wSize * wSize);
  for (let y = 0; y < wSize; y++) {
    const grain = fbmTileable(0.15, y / wSize, 10, 2, 211) * 0.78 + ridgedTileable(0.2, y / wSize, 6, 2, 311) * 0.22;
    const plank = Math.floor(y / 128);
    const shift = (hash2D(plank, 5, 33) - 0.5) * 16;
    const r = Math.round(122 + grain * 48 + shift);
    const g = Math.round(88 + grain * 36 + shift * 0.7);
    const b = Math.round(54 + grain * 22 + shift * 0.5);
    wCtx.fillStyle = `rgb(${r},${g},${b})`;
    wCtx.fillRect(0, y, wSize, 1);
    for (let x = 0; x < wSize; x++) {
      const idx = y * wSize + x;
      const isGap = y % 128 < 5;
      wHeights[idx] = isGap ? 0.14 : grain;
      wRough[idx] = isGap ? 0.96 : THREE.MathUtils.clamp(0.72 + (1 - grain) * 0.2, 0.62, 0.94);
    }
  }
  wCtx.strokeStyle = 'rgba(34, 22, 12, 0.64)';
  wCtx.lineWidth = 6;
  for (let y = 0; y <= wSize; y += 128) {
    wCtx.beginPath();
    wCtx.moveTo(0, y);
    wCtx.lineTo(wSize, y);
    wCtx.stroke();
  }
  wCtx.strokeStyle = '#333832';
  wCtx.lineWidth = 14;
  wCtx.strokeRect(7, 7, wSize - 14, wSize - 14);
  const woodMap = setupTex(new THREE.CanvasTexture(wCanvas), true, aniso, 1, 1);
  const woodNormal = setupTex(buildNormalFromHeight(wHeights, wSize, 1.9, 2), false, aniso, 1, 1);
  const woodRoughness = setupTex(buildGrayDataTex(wRough, wSize), false, aniso, 1, 1);

  // 6. Smooth water ripple normal map
  const wnSize = 256;
  const wnH = new Float32Array(wnSize * wnSize);
  for (let y = 0; y < wnSize; y++) {
    for (let x = 0; x < wnSize; x++) {
      const u = x / wnSize;
      const v = y / wnSize;
      wnH[y * wnSize + x] = fbmTileable(u, v, 6, 3, 307) * 0.72 + Math.sin((u * 8 + v * 4) * Math.PI * 2) * 0.18;
    }
  }
  const waterNormal = setupTex(buildNormalFromHeight(wnH, wnSize, 1.4, 2), false, aniso, 10, 2);

  // 7. Rich crater decal with raised scorched earth rim & ejecta
  const craterMap = makeSpriteTex(256, (ctx, s) => {
    const cx = s / 2;
    const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx - 4);
    g.addColorStop(0.0, 'rgba(16, 13, 10, 0.96)');
    g.addColorStop(0.32, 'rgba(34, 27, 20, 0.88)');
    g.addColorStop(0.54, 'rgba(84, 68, 48, 0.66)');
    g.addColorStop(0.68, 'rgba(104, 88, 62, 0.42)');
    g.addColorStop(0.86, 'rgba(72, 60, 44, 0.16)');
    g.addColorStop(1.0, 'rgba(72, 60, 44, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < 18; r++) {
      const ang = (r / 18) * Math.PI * 2 + (r % 3) * 0.14;
      ctx.save();
      ctx.translate(cx, cx);
      ctx.rotate(ang);
      const rg = ctx.createLinearGradient(28, 0, 118, 0);
      rg.addColorStop(0, 'rgba(28, 22, 16, 0.36)');
      rg.addColorStop(1, 'rgba(28, 22, 16, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(28, -4.5, 90, 9);
      ctx.restore();
    }
  }, aniso);

  // 8. Sharp artillery impact ring reticle
  const reticleMap = makeSpriteTex(256, (ctx, s) => {
    const c = s / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c, c, 112, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.arc(c, c, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r0 = i % 4 === 0 ? 94 : 103;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      ctx.lineTo(c + Math.cos(a) * 114, c + Math.sin(a) * 114);
      ctx.stroke();
    }
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 14, c + Math.sin(a) * 14);
      ctx.lineTo(c + Math.cos(a) * 44, c + Math.sin(a) * 44);
      ctx.stroke();
    }
    const fg = ctx.createRadialGradient(c, c, 8, c, c, 112);
    fg.addColorStop(0, 'rgba(255,255,255,0.22)');
    fg.addColorStop(0.6, 'rgba(255,255,255,0.06)');
    fg.addColorStop(1, 'rgba(255,255,255,0.16)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(c, c, 112, 0, Math.PI * 2);
    ctx.fill();
  }, aniso);

  // 9. Soft volumetric billowing smoke sprite
  const smokeSprite = makeSpriteTex(256, (ctx) => {
    const lobes = [
      [128, 128, 86, 0.52],
      [96, 112, 62, 0.45],
      [158, 114, 58, 0.42],
      [112, 152, 64, 0.38],
      [152, 152, 54, 0.34],
      [124, 92, 54, 0.42],
    ];
    for (const [lx, ly, r, a] of lobes) {
      const g = ctx.createRadialGradient(lx, ly - r * 0.15, r * 0.08, lx, ly, r);
      g.addColorStop(0.0, `rgba(255, 252, 246, ${a})`);
      g.addColorStop(0.45, `rgba(205, 198, 190, ${a * 0.85})`);
      g.addColorStop(0.78, `rgba(145, 140, 134, ${a * 0.35})`);
      g.addColorStop(1.0, 'rgba(120, 116, 112, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, aniso);

  // 10. Fiery incandescent explosion core sprite
  const fireSprite = makeSpriteTex(256, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, c - 4);
    g.addColorStop(0.0, 'rgba(255, 255, 232, 1.0)');
    g.addColorStop(0.22, 'rgba(255, 210, 96, 0.96)');
    g.addColorStop(0.48, 'rgba(255, 118, 32, 0.78)');
    g.addColorStop(0.76, 'rgba(180, 46, 12, 0.25)');
    g.addColorStop(1.0, 'rgba(80, 14, 4, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);

  // 11. Soft radial glow sprite
  const glowSprite = makeSpriteTex(128, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 1, c, c, c);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.25, 'rgba(255, 230, 175, 0.7)');
    g.addColorStop(0.6, 'rgba(255, 180, 90, 0.2)');
    g.addColorStop(1.0, 'rgba(255, 160, 60, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);

  // 12. Crisp spark streak sprite
  const sparkSprite = makeSpriteTex(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 1, c, c, 28);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.4, 'rgba(255,190,80,0.85)');
    g.addColorStop(1, 'rgba(255,100,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);

  // 13. Soft contact ambient-occlusion shadow blob beneath vehicles & props
  const contactShadow = makeSpriteTex(128, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 8, c, c, c - 4);
    g.addColorStop(0.0, 'rgba(10, 14, 10, 0.68)');
    g.addColorStop(0.52, 'rgba(10, 14, 10, 0.36)');
    g.addColorStop(1.0, 'rgba(10, 14, 10, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);

  // 14. Soft fluffy sunlit cumulus cloud sprite
  const cloudSprite = makeSpriteTex(256, (ctx) => {
    const puffs = [
      [84, 148, 52],
      [128, 126, 68],
      [172, 148, 50],
      [108, 118, 48],
      [152, 122, 46],
    ];
    for (const [x, y, r] of puffs) {
      const g = ctx.createRadialGradient(x, y - 14, 6, x, y, r);
      g.addColorStop(0, 'rgba(255, 250, 240, 0.92)');
      g.addColorStop(0.58, 'rgba(244, 236, 224, 0.65)');
      g.addColorStop(1, 'rgba(220, 224, 232, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, aniso);

  // 15. Spiky golden-tan dirt & fire geyser plume
  const dirtPlumeSprite = makeSpriteTex(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const baseX = s / 2;
    const baseY = s * 0.92;
    for (let i = 0; i < 19; i++) {
      const spread = (i / 18 - 0.5) * 1.48;
      const len = s * (0.42 + hash2D(i, 7, 19) * 0.44);
      const w = 10 + hash2D(i, 11, 19) * 18;
      const tipX = baseX + Math.sin(spread) * len * 0.85;
      const tipY = baseY - Math.cos(spread) * len;

      const grad = ctx.createLinearGradient(baseX, baseY, tipX, tipY);
      grad.addColorStop(0.0, 'rgba(72, 56, 38, 0.92)');
      grad.addColorStop(0.32, 'rgba(186, 146, 86, 0.88)');
      grad.addColorStop(0.72, 'rgba(242, 198, 122, 0.62)');
      grad.addColorStop(1.0, 'rgba(255, 228, 166, 0.0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      const perpX = Math.cos(spread) * w * 0.5;
      const perpY = Math.sin(spread) * w * 0.5;
      ctx.moveTo(baseX - perpX, baseY - perpY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(baseX + perpX, baseY + perpY);
      ctx.closePath();
      ctx.fill();
    }
    const bg = ctx.createRadialGradient(baseX, baseY - 24, 6, baseX, baseY - 18, 86);
    bg.addColorStop(0.0, 'rgba(255, 206, 120, 0.82)');
    bg.addColorStop(0.5, 'rgba(132, 108, 76, 0.68)');
    bg.addColorStop(1.0, 'rgba(84, 70, 52, 0.0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 20, 86, 0, Math.PI * 2);
    ctx.fill();
  }, aniso);

  // 16. Soft expanding translucent ground shockwave dust ring
  const dustRingMap = makeSpriteTex(256, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, c * 0.42, c, c, c - 2);
    g.addColorStop(0.0, 'rgba(218, 198, 166, 0.0)');
    g.addColorStop(0.55, 'rgba(214, 192, 158, 0.14)');
    g.addColorStop(0.76, 'rgba(232, 212, 178, 0.64)');
    g.addColorStop(0.88, 'rgba(196, 178, 148, 0.34)');
    g.addColorStop(1.0, 'rgba(180, 162, 134, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);

  // 17. High-res weathered wooden roof shingles (512px, clean mortar AO & smooth normals)
  const shSize = 512;
  const shCanvas = document.createElement('canvas');
  shCanvas.width = shSize;
  shCanvas.height = shSize;
  const shCtx = shCanvas.getContext('2d')!;
  const shHeights = new Float32Array(shSize * shSize);
  const shRough = new Float32Array(shSize * shSize);
  shCtx.fillStyle = '#534c40';
  shCtx.fillRect(0, 0, shSize, shSize);
  const rows = 10;
  const rowH = shSize / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 8;
    const colW = shSize / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 78 + Math.round(hash2D(c + 10, r, 61) * 34);
      const warm = Math.round(hash2D(c + 10, r, 91) * 12);
      shCtx.fillStyle = `rgb(${shade + warm},${shade + Math.round(warm * 0.5)},${shade - 6})`;
      shCtx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
      shCtx.fillStyle = 'rgba(20,16,12,0.48)';
      shCtx.fillRect(c * colW + offset, (r + 1) * rowH - 4, colW, 4);
    }
  }
  const shData = shCtx.getImageData(0, 0, shSize, shSize).data;
  for (let y = 0; y < shSize; y++) {
    const rowFrac = (y % rowH) / rowH;
    for (let x = 0; x < shSize; x++) {
      const idx = y * shSize + x;
      const lum = shData[idx * 4] / 255;
      const noise = fbmTileable(x / shSize, y / shSize, 6, 2, 29);
      shHeights[idx] = THREE.MathUtils.clamp(lum * 0.68 + rowFrac * 0.24 + noise * 0.08, 0, 1);
      shRough[idx] = THREE.MathUtils.clamp(0.76 + (1 - lum) * 0.16, 0.7, 0.94);
    }
  }
  const shingleMap = setupTex(new THREE.CanvasTexture(shCanvas), true, aniso, 2, 2);
  const shingleNormal = setupTex(buildNormalFromHeight(shHeights, shSize, 2.2, 2), false, aniso, 2, 2);
  const shingleRoughness = setupTex(buildGrayDataTex(shRough, shSize), false, aniso, 2, 2);

  // 18. High-res Gothic carved stone masonry (512px, clean ashlar blocks, soft pitting)
  const gsSize = 512;
  const gsCanvas = document.createElement('canvas');
  gsCanvas.width = gsSize;
  gsCanvas.height = gsSize;
  const gsCtx = gsCanvas.getContext('2d')!;
  const gsHeights = new Float32Array(gsSize * gsSize);
  const gsRough = new Float32Array(gsSize * gsSize);
  gsCtx.fillStyle = '#565045';
  gsCtx.fillRect(0, 0, gsSize, gsSize);
  for (let y = 0; y < gsSize; y += 48) {
    const off = ((y / 48) % 2) * 48;
    for (let x = -48; x < gsSize + 48; x += 96) {
      const v = 108 + Math.round(hash2D(x + 30, y + 30, 17) * 34);
      gsCtx.fillStyle = `rgb(${v + 4},${v},${v - 6})`;
      gsCtx.fillRect(x + off + 3, y + 3, 90, 42);
    }
  }
  const gGrad = gsCtx.createLinearGradient(0, gsSize, 0, 0);
  gGrad.addColorStop(0, 'rgba(26, 28, 20, 0.44)');
  gGrad.addColorStop(0.45, 'rgba(26, 28, 20, 0)');
  gsCtx.fillStyle = gGrad;
  gsCtx.fillRect(0, 0, gsSize, gsSize);
  const gsData = gsCtx.getImageData(0, 0, gsSize, gsSize).data;
  for (let y = 0; y < gsSize; y++) {
    for (let x = 0; x < gsSize; x++) {
      const idx = y * gsSize + x;
      const u = x / gsSize;
      const v = y / gsSize;
      const lum = gsData[idx * 4] / 255;
      const pit = worleyTileable(u, v, 10, 233);
      const isMortar = y % 48 < 4 || ((x + ((Math.floor(y / 48) % 2) * 48)) % 96) < 4;
      gsHeights[idx] = isMortar ? 0.16 : THREE.MathUtils.clamp(lum * 0.78 + pit * 0.22, 0.35, 1);
      gsRough[idx] = isMortar ? 0.94 : THREE.MathUtils.clamp(0.78 + (1 - pit) * 0.14, 0.7, 0.95);
    }
  }
  const gothicStoneMap = setupTex(new THREE.CanvasTexture(gsCanvas), true, aniso, 2, 2);
  const gothicStoneNormal = setupTex(buildNormalFromHeight(gsHeights, gsSize, 2.3, 2), false, aniso, 2, 2);
  const gothicStoneRoughness = setupTex(buildGrayDataTex(gsRough, gsSize), false, aniso, 2, 2);

  // 18b. Smooth sculpted tree bark normal map
  const bkSize = 256;
  const bkHeights = new Float32Array(bkSize * bkSize);
  for (let y = 0; y < bkSize; y++) {
    for (let x = 0; x < bkSize; x++) {
      const u = x / bkSize;
      const v = y / bkSize;
      bkHeights[y * bkSize + x] = ridgedTileable(u * 1.8, v * 0.4, 6, 3, 419);
    }
  }
  const barkNormal = setupTex(buildNormalFromHeight(bkHeights, bkSize, 2.2, 2), false, aniso, 2, 3);

  // 19. Lush multi-blade alpha-cutout grass clump
  const grassBladeMap = makeSpriteTex(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const bladeCount = 19;
    for (let i = 0; i < bladeCount; i++) {
      const t = i / (bladeCount - 1);
      const baseX = s * (0.1 + t * 0.8) + (hash2D(i, 1, 71) - 0.5) * 14;
      const baseY = s;
      const h = s * (0.48 + hash2D(i, 2, 71) * 0.48);
      const lean = (t - 0.5) * 58 + (hash2D(i, 3, 71) - 0.5) * 34;
      const ctrlX = baseX + lean * 0.35;
      const ctrlY = baseY - h * 0.55;
      const tipX = baseX + lean;
      const tipY = baseY - h;
      const w = 7 + hash2D(i, 4, 71) * 7;

      const grad = ctx.createLinearGradient(baseX, baseY, tipX, tipY);
      const warm = hash2D(i, 5, 71);
      grad.addColorStop(0.0, 'rgba(34, 42, 20, 1.0)');
      grad.addColorStop(0.32, warm > 0.5 ? 'rgba(92, 108, 46, 1.0)' : 'rgba(72, 94, 42, 1.0)');
      grad.addColorStop(0.75, warm > 0.5 ? 'rgba(154, 168, 72, 1.0)' : 'rgba(128, 152, 68, 1.0)');
      grad.addColorStop(1.0, 'rgba(218, 212, 128, 1.0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - w * 0.55, baseY + 2);
      ctx.quadraticCurveTo(ctrlX - w * 0.25, ctrlY, tipX, tipY);
      ctx.quadraticCurveTo(ctrlX + w * 0.3, ctrlY, baseX + w * 0.55, baseY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 240, 178, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    }
  }, aniso);
  grassBladeMap.wrapS = THREE.ClampToEdgeWrapping;
  grassBladeMap.wrapT = THREE.ClampToEdgeWrapping;

  // 20. Evergreen conifer bough card
  const pineBranchMap = makeSpriteTex(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const cx = s * 0.5;
    const cy = s * 0.52;
    ctx.strokeStyle = 'rgba(54, 42, 28, 0.92)';
    ctx.lineWidth = 4;
    for (let b = 0; b < 7; b++) {
      const ang = (b / 7) * Math.PI * 2 + hash2D(b, 1, 93) * 0.3;
      const len = s * (0.28 + hash2D(b, 2, 93) * 0.14);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }
    for (let i = 0; i < 240; i++) {
      const ang = hash2D(i, 3, 93) * Math.PI * 2;
      const r0 = hash2D(i, 4, 93) * s * 0.18;
      const len = s * (0.14 + hash2D(i, 5, 93) * 0.28);
      const sx = cx + Math.cos(ang) * r0;
      const sy = cy + Math.sin(ang) * r0;
      const ex = cx + Math.cos(ang + (hash2D(i, 6, 93) - 0.5) * 0.35) * (r0 + len);
      const ey = cy + Math.sin(ang + (hash2D(i, 6, 93) - 0.5) * 0.35) * (r0 + len);
      const lum = 0.62 + ((r0 + len) / (s * 0.55)) * 0.58;
      const r = Math.min(255, Math.round(52 * lum));
      const g = Math.min(255, Math.round(96 * lum));
      const b = Math.min(255, Math.round(44 * lum));
      ctx.strokeStyle = `rgba(${r},${g},${b},0.96)`;
      ctx.lineWidth = 2.6 + hash2D(i, 7, 93) * 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    const ao = ctx.createRadialGradient(cx, cy, 4, cx, cy, s * 0.24);
    ao.addColorStop(0, 'rgba(18, 30, 16, 0.58)');
    ao.addColorStop(1, 'rgba(18, 30, 16, 0.0)');
    ctx.fillStyle = ao;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }, aniso);
  pineBranchMap.wrapS = THREE.ClampToEdgeWrapping;
  pineBranchMap.wrapT = THREE.ClampToEdgeWrapping;

  // 21. Broadleaf tree cluster alpha-cutout card
  const leafClusterMap = makeSpriteTex(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const cx = s * 0.5;
    const cy = s * 0.5;
    for (let i = 0; i < 64; i++) {
      const ang = hash2D(i, 1, 137) * Math.PI * 2;
      const dist = Math.sqrt(hash2D(i, 2, 137)) * s * 0.34;
      const lx = cx + Math.cos(ang) * dist;
      const ly = cy + Math.sin(ang) * dist;
      const rot = ang + (hash2D(i, 3, 137) - 0.5) * 1.4;
      const rx = 14 + hash2D(i, 4, 137) * 16;
      const ry = 8 + hash2D(i, 5, 137) * 9;
      const lit = 0.62 + (1 - dist / (s * 0.42)) * 0.12 + (ly < cy ? 0.34 : -0.1) + (hash2D(i, 6, 137) - 0.5) * 0.24;
      const r = Math.min(255, Math.max(30, Math.round(112 * lit)));
      const g = Math.min(255, Math.max(40, Math.round(142 * lit)));
      const b = Math.min(255, Math.max(20, Math.round(58 * lit)));
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(${r},${g},${b},0.98)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${Math.min(255, r + 28)},${Math.min(255, g + 28)},${Math.min(255, b + 12)},0.28)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.8, 0);
      ctx.lineTo(rx * 0.8, 0);
      ctx.stroke();
      ctx.restore();
    }
  }, aniso);
  leafClusterMap.wrapS = THREE.ClampToEdgeWrapping;
  leafClusterMap.wrapT = THREE.ClampToEdgeWrapping;

  // 22. Soft volumetric sunbeam light shaft gradient
  const lightRayMap = makeSpriteTex(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const vGrad = ctx.createLinearGradient(0, 0, 0, s);
    vGrad.addColorStop(0.0, 'rgba(255, 240, 200, 0.0)');
    vGrad.addColorStop(0.18, 'rgba(255, 232, 178, 0.85)');
    vGrad.addColorStop(0.68, 'rgba(255, 224, 164, 0.38)');
    vGrad.addColorStop(1.0, 'rgba(255, 212, 148, 0.0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, s, s);

    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, s, 0);
    hGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    hGrad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
    hGrad.addColorStop(0.5, 'rgba(255,255,255,1.0)');
    hGrad.addColorStop(0.72, 'rgba(255,255,255,0.85)');
    hGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, s, s);
    ctx.globalCompositeOperation = 'source-over';
  }, aniso);
  lightRayMap.wrapS = THREE.ClampToEdgeWrapping;
  lightRayMap.wrapT = THREE.ClampToEdgeWrapping;

  // 23. Sunlit floating dust & pollen mote sprite
  const moteMap = makeSpriteTex(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 0.5, c, c, c - 2);
    g.addColorStop(0.0, 'rgba(255, 248, 218, 0.95)');
    g.addColorStop(0.35, 'rgba(255, 228, 168, 0.45)');
    g.addColorStop(1.0, 'rgba(255, 210, 140, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);
  moteMap.wrapS = THREE.ClampToEdgeWrapping;
  moteMap.wrapT = THREE.ClampToEdgeWrapping;

  // 24. Ultra-soft river mist wisp sprite
  const mistMap = makeSpriteTex(128, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 4, c, c, c - 4);
    g.addColorStop(0.0, 'rgba(232, 238, 236, 0.55)');
    g.addColorStop(0.45, 'rgba(218, 226, 222, 0.28)');
    g.addColorStop(1.0, 'rgba(205, 214, 210, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, aniso);
  mistMap.wrapS = THREE.ClampToEdgeWrapping;
  mistMap.wrapT = THREE.ClampToEdgeWrapping;

  const all: THREE.Texture[] = [
    terrainDetail, terrainNormal, terrainRoughness, terrainAo,
    armorMap, armorNormal, armorRoughness,
    concreteMap, concreteNormal, concreteRoughness, concreteAo,
    sandbagMap, sandbagNormal, sandbagRoughness,
    woodMap, woodNormal, woodRoughness,
    shingleMap, shingleNormal, shingleRoughness,
    gothicStoneMap, gothicStoneNormal, gothicStoneRoughness,
    barkNormal, waterNormal,
    craterMap, reticleMap,
    smokeSprite, fireSprite, dirtPlumeSprite, dustRingMap, glowSprite, sparkSprite,
    contactShadow, cloudSprite,
    grassBladeMap, pineBranchMap, leafClusterMap, lightRayMap, moteMap, mistMap,
  ];

  return {
    terrainDetail, terrainNormal, terrainRoughness, terrainAo,
    armorMap, armorNormal, armorRoughness,
    concreteMap, concreteNormal, concreteRoughness, concreteAo,
    sandbagMap, sandbagNormal, sandbagRoughness,
    woodMap, woodNormal, woodRoughness,
    shingleMap, shingleNormal, shingleRoughness,
    gothicStoneMap, gothicStoneNormal, gothicStoneRoughness,
    barkNormal, waterNormal,
    craterMap, reticleMap,
    smokeSprite, fireSprite, dirtPlumeSprite, dustRingMap, glowSprite, sparkSprite,
    contactShadow, cloudSprite,
    grassBladeMap, pineBranchMap, leafClusterMap, lightRayMap, moteMap, mistMap,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
