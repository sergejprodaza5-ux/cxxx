import * as THREE from 'three';

export const TERRAIN_SIZE = 340;
export const TERRAIN_SEGMENTS = 200;
export const RIVER_Z = -18;
export const TRENCH_Z = 24;
export const RIDGE_Z = 42;
export const BUNKER_POS = new THREE.Vector3(0, 0, 36.5);

export const HOWITZER_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [-13.5, 43.2],
  [13.5, 43.2],
];

// Flanking concrete pillboxes
export const PILLBOX_SLOTS: ReadonlyArray<readonly [number, number, number]> = [
  [-27.5, 34.0, 0.24],
  [27.5, 34.0, -0.24],
];

export const MG_NEST_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [-22, 24.4],
  [-9.5, 25.2],
  [9.5, 25.2],
  [22, 24.4],
];

export const SECTOR_DEFS = [
  { id: 'west', name: 'Запад', x: -28, z: -2, isPrimary: false },
  { id: 'bridge', name: 'Переправа', x: 0, z: -4, isPrimary: true },
  { id: 'east', name: 'Ферма', x: 28, z: -6, isPrimary: false },
] as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Smooth pseudo-noise for realistic ridge erosion & natural meadow rolling. */
function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function vnoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbmHeight(x: number, z: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    sum += (vnoise(x * freq, z * freq) - 0.5) * 2.0 * amp;
    freq *= 2.07;
    amp *= 0.48;
  }
  return sum;
}

/** Winding valley dirt road centerline X as a function of Z. */
export function roadCenterAt(z: number): number {
  if (z > 18) {
    const t = smoothstep(18, 34, z);
    const base = Math.sin(18 * 0.042) * 7.2 + Math.cos(18 * 0.024) * 2.2;
    return THREE.MathUtils.lerp(base, 0, t);
  }
  return Math.sin(z * 0.042) * 7.2 + Math.cos(z * 0.024) * 2.2;
}

export function roadHalfWidthAt(z: number): number {
  return z > 22 ? 5.1 : 4.6;
}

export function riverCenterZ(x: number): number {
  return RIVER_Z + Math.sin(x * 0.036) * 3.8 + Math.cos(x * 0.08) * 1.1;
}

/** Realistic European battlefield heightmap with eroded ridges, rutted road, river terraces & trench line. */
export function groundHeightAt(x: number, z: number): number {
  const macro = fbmHeight(x * 0.022 + 3.1, z * 0.022 - 1.7) * 2.4;
  const micro = fbmHeight(x * 0.095 - 5.2, z * 0.095 + 2.4) * 0.42;
  const detail = Math.sin(x * 0.062 - z * 0.04) * 0.35;

  const ridgeBlend = smoothstep(17, 34, z);
  const rearSlope = smoothstep(56, 112, z);
  let h = 1.15 + (macro + micro + detail) * (1.0 - ridgeBlend * 0.72) + ridgeBlend * 6.05 + rearSlope * 11.0;

  // Forward trench terrace & shallow dug-in firing lip
  const trenchDist = Math.abs(z - TRENCH_Z);
  if (trenchDist < 5.6 && Math.abs(x) < 34) {
    const t = 1 - smoothstep(0.9, 5.6, trenchDist);
    const lip = Math.exp(-Math.pow((z - (TRENCH_Z - 1.4)) / 1.1, 2)) * 0.55;
    h = THREE.MathUtils.lerp(h, 3.82 + lip, t * 0.68);
  }

  // Flat fortified battery pad at the crest (artillery & flanking pillboxes)
  if (z > 29 && z < 52 && Math.abs(x) < 35) {
    const padX = 1 - smoothstep(23, 35, Math.abs(x));
    const padZ = 1 - smoothstep(5, 11.5, Math.abs(z - 40.5));
    h = THREE.MathUtils.lerp(h, 7.15, padX * padZ);
  }

  // Flatten village crossroads square around the Gothic church
  if (z > -10 && z < 11 && Math.abs(x) < 35) {
    const vx = 1 - smoothstep(24, 35, Math.abs(x));
    const vz = 1 - smoothstep(4, 10.5, Math.abs(z));
    h = THREE.MathUtils.lerp(h, 1.45, vx * vz * 0.78);
  }

  // Scenic eroded flanking embankments & layered hills
  const flank = smoothstep(46, 122, Math.abs(x));
  const ridgeNoise = 1.0 - Math.abs(fbmHeight(x * 0.03 + 7.2, z * 0.038 - 4.1));
  const flankCrag = ridgeNoise * 13.5 + fbmHeight(x * 0.075, z * 0.075) * 4.2;
  h += flank * (20.0 + flankCrag);

  // Far northern horizon mountains (-Z) with dramatic eroded ridges
  const northRidge = smoothstep(-66, -142, z);
  const peakNoise = 1.0 - Math.abs(fbmHeight(x * 0.025 - 1.4, z * 0.028 + 3.7));
  h += northRidge * (18.0 + peakNoise * 24.0 + fbmHeight(x * 0.08, z * 0.08) * 3.8);

  // Winding river valley bed with subtle stepped banks
  const distToRiver = Math.abs(z - riverCenterZ(x));
  if (distToRiver < 10.2) {
    const bank = 1 - smoothstep(1.9, 10.2, distToRiver);
    h = THREE.MathUtils.lerp(h, -1.65, bank * bank * 1.15);
  }

  // Grade main tank-rutted dirt highway with physically carved tread ruts!
  const rx = roadCenterAt(z);
  const rd = Math.abs(x - rx);
  const rw = roadHalfWidthAt(z);
  if (rd < rw + 3.6 && z > -106 && z < 36) {
    const blend = 1 - smoothstep(rw * 0.6, rw + 3.6, rd);
    const roadBase = 1.2 + smoothstep(17, 34, z) * 5.95;
    const bridgeRaise = distToRiver < 6.8 ? 0.65 * (1 - smoothstep(2.0, 6.8, distToRiver)) : 0;
    const rut =
      distToRiver > 5.8
        ? -(Math.exp(-Math.pow((rd - 1.55) / 0.34, 2)) + Math.exp(-Math.pow((rd - 2.35) / 0.3, 2))) * 0.14
        : 0;
    const targetH = distToRiver < 6.8 ? Math.max(h, 1.05 + bridgeRaise) : THREE.MathUtils.lerp(h, roadBase, 0.48) + rut;
    h = THREE.MathUtils.lerp(h, targetH, blend * 0.88);
  }

  return h;
}

export function groundNormalAt(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.55;
  return out
    .set(
      groundHeightAt(x - eps, z) - groundHeightAt(x + eps, z),
      2 * eps,
      groundHeightAt(x, z - eps) - groundHeightAt(x, z + eps)
    )
    .normalize();
}

export function buildTerrainGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  // Rich photorealistic European countryside palette
  const cMoss = new THREE.Color('#2f3f21');
  const cLushGrass = new THREE.Color('#4a5c2c');
  const cOliveGrass = new THREE.Color('#646b39');
  const cDryGrass = new THREE.Color('#95844a');
  const cWheat = new THREE.Color('#b79a4c');
  const cLoam = new THREE.Color('#483928');
  const cMud = new THREE.Color('#352b1f');
  const cDirtRoad = new THREE.Color('#8c7555');
  const cDirtEdge = new THREE.Color('#6d5c42');
  const cTrackRut = new THREE.Color('#443625');
  const cCobble = new THREE.Color('#7f786c');
  const cCobbleDark = new THREE.Color('#504c45');
  const cRockLight = new THREE.Color('#8d867a');
  const cRockDark = new THREE.Color('#4a4741');
  const cRiverBank = new THREE.Color('#827256');
  const cTemp = new THREE.Color();
  const cRock = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, groundHeightAt(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);

    const f1 = fbmHeight(x * 0.045, z * 0.045) * 0.5 + 0.5;
    const f2 = fbmHeight(x * 0.14 + 9.1, z * 0.14 - 3.7) * 0.5 + 0.5;
    const dryPatch = smoothstep(0.32, 0.85, fbmHeight(x * 0.065 - 2.3, z * 0.055 + 4.1) * 0.5 + 0.5);

    cTemp.copy(cMoss).lerp(cLushGrass, f1);
    cTemp.lerp(cOliveGrass, f2 * 0.65);
    cTemp.lerp(cDryGrass, dryPatch * 0.62);

    // Subtle elevation AO darkening in damp hollows
    if (y < 2.2) {
      cTemp.lerp(cMoss, (1 - smoothstep(0.0, 2.2, y)) * 0.28);
    }

    // Golden wheat fields west & east
    const inWestWheat = x < -14 && x > -58 && z > -58 && z < -28;
    const inEastWheat = x > 14 && x < 56 && z > -14 && z < 16;
    if (inWestWheat || inEastWheat) {
      const furrow = Math.sin((inWestWheat ? z : x) * 1.5) * 0.5 + 0.5;
      cTemp.lerp(cWheat, 0.42 + furrow * 0.36);
    }

    // Dark plowed farmland north-east
    if (x > 16 && x < 48 && z < -26 && z > -56) {
      const furrow = Math.sin(x * 1.8) * 0.5 + 0.5;
      cTemp.lerp(cLoam, 0.58 + furrow * 0.22);
    }

    // Cobblestone square around the Gothic church & crossroads
    const rx = roadCenterAt(z);
    if (Math.abs(x - rx) < 19 && z > -10 && z < 9) {
      const vx = 1 - smoothstep(11, 19, Math.abs(x - rx));
      const vz = 1 - smoothstep(4, 9.5, Math.abs(z + 0.5));
      const cobbleVar = (Math.sin(x * 2.4) * Math.cos(z * 2.4) * 0.5 + 0.5) * 0.5;
      cTemp.lerp(cCobble.clone().lerp(cCobbleDark, cobbleVar), vx * vz * 0.88);
    }

    // Stratified limestone cliffs on steep embankments & mountain peaks
    const slope = 1 - THREE.MathUtils.clamp(ny, 0, 1);
    const strata = Math.sin(y * 1.9 + f2 * 2.5) * 0.5 + 0.5;
    cRock.copy(cRockDark).lerp(cRockLight, strata * 0.78 + 0.14);
    cTemp.lerp(cRock, smoothstep(0.11, 0.32, slope));

    // Damp sandy riverbank silt
    const distRiver = Math.abs(z - riverCenterZ(x));
    if (distRiver < 10.4) {
      const rb = 1 - smoothstep(2.4, 10.4, distRiver);
      cTemp.lerp(cRiverBank, rb * 0.85);
      if (distRiver < 4.5) cTemp.lerp(cMud, (1 - smoothstep(1.5, 4.5, distRiver)) * 0.45);
    }

    // Churned mud trench earth line
    const distTrench = Math.abs(z - TRENCH_Z);
    if (distTrench < 6.0 && Math.abs(x) < 35) {
      const m = (1 - smoothstep(1.1, 6.0, distTrench)) * (1 - smoothstep(25, 35, Math.abs(x)));
      cTemp.lerp(cLoam, m * 0.9);
    }

    // Signature sandy-brown tank-rutted dirt highway
    const rd = Math.abs(x - rx);
    const rw = roadHalfWidthAt(z);
    if (rd < rw + 2.8 && z > -108 && z < 38) {
      const shoulder = 1 - smoothstep(rw * 0.68, rw + 2.8, rd);
      const roadCore = 1 - smoothstep(rw * 0.25, rw * 0.84, rd);
      cTemp.lerp(cDirtEdge, shoulder * 0.85);
      cTemp.lerp(cDirtRoad, roadCore * 0.9);

      const laneOffset = Math.abs(rd - 1.55);
      const laneOffset2 = Math.abs(rd - 2.35);
      const rutWave = Math.sin(z * 1.9 + x * 0.3) * 0.14 + 0.86;
      if (laneOffset < 0.44 || laneOffset2 < 0.36) {
        cTemp.lerp(cTrackRut, 0.56 * rutWave * roadCore);
      }
    }

    // Cross-valley lateral dirt road connecting sectors
    const laneDist = Math.abs(z + 3 + Math.sin(x * 0.08) * 1.4);
    if (laneDist < 4.2 && Math.abs(x) < 46) {
      const lm = 1 - smoothstep(1.2, 4.2, laneDist);
      cTemp.lerp(cDirtRoad, lm * 0.8);
      if (Math.abs(laneDist - 1.25) < 0.36) {
        cTemp.lerp(cTrackRut, lm * 0.48);
      }
    }

    // Curving dirt fork to eastern pillbox
    const forkX = 14 + (z - 22) * 0.9;
    if (z > 18 && z < 44 && Math.abs(x - forkX) < 3.6) {
      const fm = 1 - smoothstep(1.0, 3.6, Math.abs(x - forkX));
      cTemp.lerp(cDirtRoad, fm * 0.78);
    }

    // Gravel battery pad
    if (z > 30 && z < 50 && Math.abs(x) < 32) {
      const padM = (1 - smoothstep(20, 32, Math.abs(x))) * (1 - smoothstep(4, 9.5, Math.abs(z - 40.5)));
      cTemp.lerp(cDirtEdge, padM * 0.72);
    }

    // Subtle darkening underwater
    if (y < 0.22) {
      cTemp.multiplyScalar(THREE.MathUtils.lerp(0.55, 1.0, THREE.MathUtils.clamp((y + 1.6) / 1.82, 0, 1)));
    }

    colors[i * 3] = cTemp.r;
    colors[i * 3 + 1] = cTemp.g;
    colors[i * 3 + 2] = cTemp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}
