import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import {
  groundHeightAt,
  PILLBOX_SLOTS,
  riverCenterZ,
  roadCenterAt,
  roadHalfWidthAt,
  TRENCH_Z,
} from './terrain';

export interface MaterialLibrary {
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  stoneWarm: THREE.MeshStandardMaterial;
  gothicStone: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  shingleRoof: THREE.MeshStandardMaterial;
  copperRoof: THREE.MeshStandardMaterial;
  hayGold: THREE.MeshStandardMaterial;
  sandbag: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  timberLog: THREE.MeshStandardMaterial;
  oliveSteel: THREE.MeshStandardMaterial;
  oliveDark: THREE.MeshStandardMaterial;
  gunMetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  enemyHull: THREE.MeshStandardMaterial;
  enemyDark: THREE.MeshStandardMaterial;
  enemyAccent: THREE.MeshStandardMaterial;
  enemyInfantry: THREE.MeshStandardMaterial;
  friendlyCloth: THREE.MeshStandardMaterial;
  allyStar: THREE.MeshBasicMaterial;
  stripeBlack: THREE.MeshBasicMaterial;
  wingYellow: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  rustSteel: THREE.MeshStandardMaterial;
  burntHull: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  grassTuft: THREE.MeshStandardMaterial;
  grassCardMat: THREE.MeshStandardMaterial;
  reedMat: THREE.MeshStandardMaterial;
  pineCardMat: THREE.MeshStandardMaterial;
  leafCardMat: THREE.MeshStandardMaterial;
  stainedGlassMat: THREE.MeshStandardMaterial;
  canopyGlassMat: THREE.MeshStandardMaterial;
  camoNetMat: THREE.MeshStandardMaterial;
  propDiscMat: THREE.MeshBasicMaterial;
  flowerWhite: THREE.MeshStandardMaterial;
  flowerRed: THREE.MeshStandardMaterial;
  flowerGold: THREE.MeshStandardMaterial;
  flag: THREE.MeshStandardMaterial;
  warhead: THREE.MeshStandardMaterial;
  slitGlow: THREE.MeshBasicMaterial;
  headlight: THREE.MeshBasicMaterial;
  lampGlow: THREE.MeshBasicMaterial;
  wireMat: THREE.LineBasicMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(tex: ProceduralTextureSet): MaterialLibrary {
  const concrete = new THREE.MeshStandardMaterial({
    color: 0xc2bcb0,
    map: tex.concreteMap,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: tex.concreteRoughness,
    roughness: 1.0,
    metalness: 0.04,
  });
  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0x7b766c,
    map: tex.concreteMap,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: tex.concreteRoughness,
    roughness: 1.0,
    metalness: 0.08,
  });
  const stoneWarm = new THREE.MeshStandardMaterial({
    color: 0xaa9e88,
    map: tex.concreteMap,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: tex.concreteRoughness,
    roughness: 1.0,
    metalness: 0.02,
  });
  const gothicStone = new THREE.MeshStandardMaterial({
    color: 0xbcb4a6,
    map: tex.gothicStoneMap,
    normalMap: tex.gothicStoneNormal,
    normalScale: new THREE.Vector2(0.84, 0.84),
    roughnessMap: tex.gothicStoneRoughness,
    roughness: 1.0,
    metalness: 0.04,
  });
  const plaster = new THREE.MeshStandardMaterial({
    color: 0xd0c6b2,
    map: tex.concreteMap,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: tex.concreteRoughness,
    roughness: 1.0,
    metalness: 0.0,
  });
  const terracotta = new THREE.MeshStandardMaterial({
    color: 0x8f4936,
    map: tex.shingleMap,
    normalMap: tex.shingleNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: tex.shingleRoughness,
    roughness: 1.0,
    metalness: 0.04,
  });
  const shingleRoof = new THREE.MeshStandardMaterial({
    color: 0xbdb7aa,
    map: tex.shingleMap,
    normalMap: tex.shingleNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.shingleRoughness,
    roughness: 1.0,
    metalness: 0.04,
  });
  const copperRoof = new THREE.MeshStandardMaterial({
    color: 0x4c6f62,
    roughness: 0.44,
    metalness: 0.56,
  });
  const hayGold = new THREE.MeshStandardMaterial({
    color: 0xbe9f52,
    map: tex.sandbagMap,
    normalMap: tex.sandbagNormal,
    roughnessMap: tex.sandbagRoughness,
    roughness: 1.0,
    metalness: 0.0,
  });
  const sandbag = new THREE.MeshStandardMaterial({
    color: 0xcab892,
    map: tex.sandbagMap,
    normalMap: tex.sandbagNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: tex.sandbagRoughness,
    roughness: 1.0,
    metalness: 0.0,
  });
  const wood = new THREE.MeshStandardMaterial({
    color: 0xccb89c,
    map: tex.woodMap,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: tex.woodRoughness,
    roughness: 1.0,
    metalness: 0.03,
  });
  const timberLog = new THREE.MeshStandardMaterial({
    color: 0x674e34,
    map: tex.woodMap,
    normalMap: tex.barkNormal,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: tex.woodRoughness,
    roughness: 1.0,
    metalness: 0.0,
  });
  const oliveSteel = new THREE.MeshStandardMaterial({
    color: 0x52633f,
    map: tex.armorMap,
    normalMap: tex.armorNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: tex.armorRoughness,
    roughness: 1.0,
    metalness: 0.52,
  });
  const oliveDark = new THREE.MeshStandardMaterial({
    color: 0x354029,
    roughnessMap: tex.armorRoughness,
    roughness: 1.0,
    metalness: 0.44,
  });
  const gunMetal = new THREE.MeshStandardMaterial({
    color: 0x32373c,
    roughness: 0.24,
    metalness: 0.9,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xdcb252,
    roughness: 0.2,
    metalness: 0.94,
  });
  const enemyHull = new THREE.MeshStandardMaterial({
    color: 0x5c5951,
    map: tex.armorMap,
    normalMap: tex.armorNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: tex.armorRoughness,
    roughness: 1.0,
    metalness: 0.54,
  });
  const enemyDark = new THREE.MeshStandardMaterial({
    color: 0x2d2f33,
    roughnessMap: tex.armorRoughness,
    roughness: 1.0,
    metalness: 0.44,
  });
  const enemyAccent = new THREE.MeshStandardMaterial({
    color: 0xb03c30,
    roughness: 0.48,
    metalness: 0.24,
  });
  const enemyInfantry = new THREE.MeshStandardMaterial({
    color: 0x484f53,
    roughness: 0.86,
    metalness: 0.05,
  });
  const friendlyCloth = new THREE.MeshStandardMaterial({
    color: 0x5c6f44,
    roughness: 0.88,
    metalness: 0.02,
  });
  const allyStar = new THREE.MeshBasicMaterial({ color: 0xf2efe4 });
  const stripeBlack = new THREE.MeshBasicMaterial({ color: 0x1a1c1e });
  const wingYellow = new THREE.MeshStandardMaterial({ color: 0xdca834, roughness: 0.42, metalness: 0.22 });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x1f2021,
    roughness: 0.94,
    metalness: 0.06,
  });
  const rustSteel = new THREE.MeshStandardMaterial({
    color: 0x6e4a36,
    roughnessMap: tex.concreteRoughness,
    roughness: 1.0,
    metalness: 0.58,
  });
  const burntHull = new THREE.MeshStandardMaterial({
    color: 0x221f1c,
    roughness: 0.94,
    metalness: 0.22,
  });
  const rock = new THREE.MeshStandardMaterial({
    color: 0x7a776d,
    map: tex.concreteMap,
    normalMap: tex.gothicStoneNormal,
    normalScale: new THREE.Vector2(0.76, 0.76),
    roughnessMap: tex.gothicStoneRoughness,
    roughness: 1.0,
    metalness: 0.04,
  });
  const trunk = new THREE.MeshStandardMaterial({
    color: 0x4e3724,
    map: tex.woodMap,
    normalMap: tex.barkNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: tex.woodRoughness,
    roughness: 1.0,
    metalness: 0.0,
  });
  const foliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const grassTuft = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const grassCardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.grassBladeMap,
    alphaTest: 0.36,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const reedMat = new THREE.MeshStandardMaterial({
    color: 0xc2b878,
    map: tex.grassBladeMap,
    alphaTest: 0.36,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const pineCardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.pineBranchMap,
    alphaTest: 0.4,
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const leafCardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.leafClusterMap,
    alphaTest: 0.4,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const stainedGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e94,
    emissive: 0xdca04c,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.3,
  });
  const canopyGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9ec8dc,
    transparent: true,
    opacity: 0.56,
    roughness: 0.1,
    metalness: 0.85,
  });
  const camoNetMat = new THREE.MeshStandardMaterial({
    color: 0x4d5a34,
    map: tex.sandbagMap,
    normalMap: tex.sandbagNormal,
    roughness: 0.96,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const propDiscMat = new THREE.MeshBasicMaterial({
    color: 0xdfd8c0,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const flowerWhite = new THREE.MeshStandardMaterial({ color: 0xf2edda, roughness: 0.9 });
  const flowerRed = new THREE.MeshStandardMaterial({ color: 0xc93b2f, roughness: 0.88 });
  const flowerGold = new THREE.MeshStandardMaterial({ color: 0xe6be46, roughness: 0.88 });
  const flag = new THREE.MeshStandardMaterial({
    color: 0x3eb86b,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const warhead = new THREE.MeshStandardMaterial({
    color: 0xeae6d8,
    roughness: 0.34,
    metalness: 0.46,
  });
  const slitGlow = new THREE.MeshBasicMaterial({ color: 0xffc773 });
  const headlight = new THREE.MeshBasicMaterial({ color: 0xfff3c8 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffda8c });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x26292c, transparent: true, opacity: 0.56 });
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const all: THREE.Material[] = [
    concrete, concreteDark, stoneWarm, gothicStone, plaster, terracotta, shingleRoof,
    copperRoof, hayGold, sandbag, wood, timberLog, oliveSteel, oliveDark, gunMetal,
    brass, enemyHull, enemyDark, enemyAccent, enemyInfantry, friendlyCloth, allyStar,
    stripeBlack, wingYellow, rubber, rustSteel, burntHull, rock, trunk, foliage,
    grassTuft, grassCardMat, reedMat, pineCardMat, leafCardMat, stainedGlassMat,
    canopyGlassMat, camoNetMat, propDiscMat, flowerWhite, flowerRed, flowerGold,
    flag, warhead, slitGlow, headlight, lampGlow, wireMat, contactShadowMat,
  ];

  return {
    concrete, concreteDark, stoneWarm, gothicStone, plaster, terracotta, shingleRoof,
    copperRoof, hayGold, sandbag, wood, timberLog, oliveSteel, oliveDark, gunMetal,
    brass, enemyHull, enemyDark, enemyAccent, enemyInfantry, friendlyCloth, allyStar,
    stripeBlack, wingYellow, rubber, rustSteel, burntHull, rock, trunk, foliage,
    grassTuft, grassCardMat, reedMat, pineCardMat, leafCardMat, stainedGlassMat,
    canopyGlassMat, camoNetMat, propDiscMat, flowerWhite, flowerRed, flowerGold,
    flag, warhead, slitGlow, headlight, lampGlow, wireMat, contactShadowMat,
    dispose: () => all.forEach((m) => m.dispose()),
  };
}

const _sandbagGeo = new THREE.CapsuleGeometry(0.24, 0.72, 4, 10);
_sandbagGeo.rotateZ(Math.PI / 2);
_sandbagGeo.scale(1, 0.72, 1.18);

const _shadowPlaneGeo = new THREE.PlaneGeometry(1, 1);
_shadowPlaneGeo.rotateX(-Math.PI / 2);

function addContactShadow(parent: THREE.Object3D, mat: MaterialLibrary, sx: number, sz: number, y = 0.06): void {
  const s = new THREE.Mesh(_shadowPlaneGeo, mat.contactShadowMat);
  s.scale.set(sx, 1, sz);
  s.position.y = y;
  parent.add(s);
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && (child as THREE.Mesh).material !== undefined) {
      const m = (child as THREE.Mesh).material;
      if (m instanceof THREE.MeshBasicMaterial) return;
      if ((m as THREE.Material).transparent && (m as THREE.Material).opacity < 0.75) return;
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createLathedBarrel(length: number, breechR: number, muzzleR: number, withMuzzleBrake = false): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(breechR * 1.22, 0.02),
    new THREE.Vector2(breechR * 1.22, length * 0.22),
    new THREE.Vector2(breechR, length * 0.26),
    new THREE.Vector2(breechR * 0.86, length * 0.56),
    new THREE.Vector2(muzzleR * 1.18, length * 0.59),
    new THREE.Vector2(muzzleR * 1.18, length * 0.67),
    new THREE.Vector2(muzzleR, length * 0.7),
    new THREE.Vector2(muzzleR * 0.94, length * 0.9),
  ];
  if (withMuzzleBrake) {
    pts.push(
      new THREE.Vector2(muzzleR * 1.65, length * 0.91),
      new THREE.Vector2(muzzleR * 1.65, length * 0.945),
      new THREE.Vector2(muzzleR * 1.05, length * 0.95),
      new THREE.Vector2(muzzleR * 1.65, length * 0.96),
      new THREE.Vector2(muzzleR * 1.65, length),
      new THREE.Vector2(muzzleR * 0.55, length)
    );
  } else {
    pts.push(
      new THREE.Vector2(muzzleR * 1.4, length * 0.93),
      new THREE.Vector2(muzzleR * 1.4, length),
      new THREE.Vector2(muzzleR * 0.5, length)
    );
  }
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Build a crossed 3-plane grass clump geometry for rich multi-angle alpha-cutout blades. */
function buildCrossedCardGeo(width: number, height: number, planes = 3): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let p = 0; p < planes; p++) {
    const a = (p / planes) * Math.PI;
    const dx = Math.cos(a) * width * 0.5;
    const dz = Math.sin(a) * width * 0.5;
    const tilt = (p - (planes - 1) * 0.5) * 0.08;
    const base = p * 4;

    positions.push(
      -dx, 0, -dz,
      dx, 0, dz,
      -dx * 1.12 + tilt, height, -dz * 1.12,
      dx * 1.12 + tilt, height, dz * 1.12
    );
    // Slightly upward-biased normals blend nicely with sunlit terrain
    const nx = -Math.sin(a) * 0.35;
    const nz = Math.cos(a) * 0.35;
    for (let v = 0; v < 4; v++) normals.push(nx, 0.92, nz);
    uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Build layered star-like evergreen conifer bough tier geometry for alpha-cutout pine trees. */
function buildPineBoughTierGeo(radius: number, height: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 2 crossed slightly tilted saucer quads per tier + drooping skirt
  const tiltAngles = [
    { rx: 0.24, ry: 0.0 },
    { rx: 0.24, ry: Math.PI / 2 },
    { rx: -0.22, ry: Math.PI / 4 },
    { rx: -0.22, ry: -Math.PI / 4 },
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const corners = [
    [-radius, -height * 0.25, -radius, 0, 0],
    [radius, -height * 0.25, -radius, 1, 0],
    [-radius, height * 0.25, radius, 0, 1],
    [radius, height * 0.25, radius, 1, 1],
  ];

  tiltAngles.forEach((ta, idx) => {
    e.set(ta.rx, ta.ry, 0);
    q.setFromEuler(e);
    m.makeRotationFromQuaternion(q);
    const base = idx * 4;
    for (const [cx, cy, cz, u, vCoord] of corners) {
      v.set(cx, cy, cz).applyMatrix4(m);
      positions.push(v.x, v.y, v.z);
      n.set(cx * 0.22, 0.9, cz * 0.22).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(u, vCoord);
    }
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  });

  // 2 vertical crossed silhouette cards so trees look full from low angles
  for (let p = 0; p < 2; p++) {
    const a = p * (Math.PI * 0.5) + 0.4;
    const dx = Math.cos(a) * radius * 0.92;
    const dz = Math.sin(a) * radius * 0.92;
    const base = (tiltAngles.length + p) * 4;
    positions.push(
      -dx, -height * 0.72, -dz,
      dx, -height * 0.72, dz,
      -dx, height * 0.92, -dz,
      dx, height * 0.92, dz
    );
    for (let k = 0; k < 4; k++) normals.push(0, 0.95, 0.25);
    uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Build an organic multi-card broadleaf canopy cluster geometry. */
function buildLeafCanopyGeo(radius: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cards = [
    { x: 0, y: 0.4, z: 0, s: 1.0, rx: 0.25, ry: 0.0, rz: 0.0 },
    { x: -radius * 0.42, y: 0.0, z: radius * 0.28, s: 0.85, rx: 0.45, ry: 1.1, rz: 0.2 },
    { x: radius * 0.42, y: -0.05, z: -radius * 0.24, s: 0.88, rx: -0.35, ry: 0.7, rz: -0.18 },
    { x: 0.15, y: 0.15, z: -radius * 0.42, s: 0.82, rx: 0.18, ry: 1.85, rz: 0.1 },
    { x: -0.2, y: 0.25, z: radius * 0.36, s: 0.78, rx: -0.55, ry: -0.8, rz: 0.25 },
    { x: 0, y: radius * 0.35, z: 0, s: 0.92, rx: Math.PI * 0.48, ry: 0.3, rz: 0.0 },
    { x: 0, y: -radius * 0.1, z: 0, s: 0.95, rx: -Math.PI * 0.42, ry: 1.1, rz: 0.1 },
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const baseCorners = [
    [-1, -1, 0, 0, 0],
    [1, -1, 0, 1, 0],
    [-1, 1, 0, 0, 1],
    [1, 1, 0, 1, 1],
  ];
  cards.forEach((c, idx) => {
    e.set(c.rx, c.ry, c.rz);
    q.setFromEuler(e);
    m.makeRotationFromQuaternion(q);
    const sz = radius * c.s;
    const base = idx * 4;
    for (const [cx, cy, cz, u, vCoord] of baseCorners) {
      v.set(cx * sz, cy * sz, cz).applyMatrix4(m);
      positions.push(v.x + c.x, v.y + c.y, v.z + c.z);
      n.set(v.x + c.x, v.y + c.y + radius * 0.6, v.z + c.z).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(u, vCoord);
    }
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Detailed infantry soldier (distinct SSh-40 vs Stahlhelm silhouette, pack, canteen, shovel, rifle). */
export function createInfantryModel(mat: MaterialLibrary, isAlly = false): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 1.5, 1.5, 0.05);

  const uniformMat = isAlly ? mat.friendlyCloth : mat.enemyInfantry;
  const gearMat = isAlly ? mat.sandbag : mat.enemyDark;
  const helmMat = isAlly ? mat.oliveSteel : mat.enemyHull;

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.62, 0);
  const llThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.36, 4, 6), uniformMat);
  llThigh.position.y = -0.24;
  leftLeg.add(llThigh);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.3), mat.rubber);
  lBoot.position.set(0, -0.52, 0.05);
  leftLeg.add(lBoot);
  g.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.62, 0);
  const rlThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.36, 4, 6), uniformMat);
  rlThigh.position.y = -0.24;
  rightLeg.add(rlThigh);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.3), mat.rubber);
  rBoot.position.set(0, -0.52, 0.05);
  rightLeg.add(rBoot);
  g.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.78, 8), uniformMat);
  torso.position.set(0, 1.0, 0);
  g.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.315, 0.11, 8), mat.rubber);
  belt.position.set(0, 0.74, 0);
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), mat.brass);
  buckle.position.set(0, 0.74, 0.31);
  g.add(buckle);
  for (const sx of [-0.15, 0.15]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.12), mat.timberLog);
    pouch.position.set(sx, 0.76, 0.28);
    g.add(pouch);
  }
  // Canteen on hip
  const canteen = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), mat.oliveDark);
  canteen.scale.set(0.7, 1.0, 0.9);
  canteen.position.set(-0.32, 0.76, -0.06);
  g.add(canteen);

  // Backpack, bedroll, entrenching shovel
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.24), gearMat);
  pack.position.set(0, 1.04, -0.27);
  g.add(pack);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.5, 8), mat.wood);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.32, -0.26);
  g.add(bedroll);
  const shovelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 5), mat.wood);
  shovelHandle.position.set(0.22, 0.98, -0.34);
  shovelHandle.rotation.z = -0.32;
  g.add(shovelHandle);
  const shovelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.03), mat.gunMetal);
  shovelBlade.position.set(0.16, 0.74, -0.35);
  g.add(shovelBlade);

  // Shoulder pads for fuller silhouette
  for (const sx of [-0.3, 0.3]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 7, 6), uniformMat);
    sh.position.set(sx, 1.28, 0.02);
    g.add(sh);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 8, 6), mat.sandbag);
  head.position.set(0, 1.54, 0.02);
  g.add(head);
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(isAlly ? 0.24 : 0.23, 10, 7, 0, Math.PI * 2, 0, Math.PI * (isAlly ? 0.58 : 0.65)),
    helmMat
  );
  helmet.position.set(0, 1.59, 0.02);
  g.add(helmet);
  if (isAlly) {
    // Soviet SSh-40 rounded rim
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.28, 0.05, 10), helmMat);
    rim.position.set(0, 1.55, 0.01);
    g.add(rim);
  } else {
    // Flared German Stahlhelm skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.12, 10), helmMat);
    skirt.position.set(0, 1.52, -0.02);
    g.add(skirt);
  }

  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.4, 3, 6), uniformMat);
  armR.position.set(0.32, 1.06, 0.18);
  armR.rotation.x = Math.PI * 0.36;
  g.add(armR);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.42, 3, 6), uniformMat);
  armL.position.set(0.04, 1.04, 0.28);
  armL.rotation.set(Math.PI * 0.38, 0, -0.58);
  g.add(armL);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.72), mat.timberLog);
  stock.position.set(0.28, 1.02, 0.26);
  stock.rotation.x = 0.08;
  g.add(stock);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.08), mat.gunMetal);
  mag.position.set(0.28, 0.94, 0.46);
  g.add(mag);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.9, 6), mat.gunMetal);
  barrel.rotation.x = Math.PI / 2 + 0.08;
  barrel.position.set(0.28, 0.99, 0.9);
  g.add(barrel);
  const bayonet = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.04, 0.24), mat.warhead);
  bayonet.position.set(0.28, 0.94, 1.38);
  g.add(bayonet);

  g.userData.leftLeg = leftLeg;
  g.userData.rightLeg = rightLeg;
  setShadow(g, true, true);
  return g;
}

export interface HowitzerRig {
  group: THREE.Group;
  yawPivot: THREE.Group;
  pitchPivot: THREE.Group;
  barrelSlide: THREE.Group;
  muzzle: THREE.Object3D;
  ejectPoint: THREE.Object3D;
  recoil: number;
}

/** Elevated hexagonal sandbag-and-timber field artillery pit with camo netting, rangefinder & double-baffle brake. */
export function createHowitzerEmplacement(mat: MaterialLibrary): HowitzerRig {
  const group = new THREE.Group();
  addContactShadow(group, mat, 13.4, 13.4, 0.08);

  // Hexagonal timber revetment mound
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 6.4, 0.96, 6), mat.timberLog);
  mound.position.y = 0.44;
  group.add(mound);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.6, 0.16, 12), mat.wood);
  deck.position.y = 0.92;
  group.add(deck);

  // Layered sandbag parapet facing downrange
  for (let tier = 0; tier < 3; tier++) {
    const count = 13 - (tier === 2 ? 2 : 0);
    const stagger = tier % 2 === 0 ? 0 : 0.05;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.92 + (i / (count - 1)) * Math.PI * 0.84 + stagger;
      const r = 4.68 - tier * 0.12;
      const bag = new THREE.Mesh(_sandbagGeo, mat.sandbag);
      bag.position.set(Math.cos(a) * r, 1.04 + tier * 0.28, Math.sin(a) * r);
      bag.rotation.y = -a + Math.PI / 2;
      group.add(bag);
    }
  }

  // Timber stakes reinforcing parapet
  const stakeGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.45, 6);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const st = new THREE.Mesh(stakeGeo, mat.timberLog);
    st.position.set(Math.cos(a) * 5.2, 0.65, Math.sin(a) * 5.2);
    group.add(st);
  }

  // Side camo netting frame draping partially over rear wing
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6);
  for (const [px, pz] of [[-4.2, 2.8], [-4.8, -0.5], [4.2, 2.8], [4.8, -0.5]]) {
    const p = new THREE.Mesh(poleGeo, mat.timberLog);
    p.position.set(px, 2.6, pz);
    group.add(p);
  }
  const tarp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.1, 4, 4), mat.camoNetMat);
  tarp.position.set(-4.35, 4.15, 1.15);
  tarp.rotation.set(-Math.PI / 2 + 0.16, 0.12, 0.28);
  group.add(tarp);

  // Rangefinder tripod & field phone crate
  const tripodPos = new THREE.Vector3(3.45, 0.98, -1.35);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 5), mat.oliveDark);
    leg.position.set(tripodPos.x + Math.cos(ang) * 0.28, tripodPos.y + 0.68, tripodPos.z + Math.sin(ang) * 0.28);
    leg.rotation.set(Math.sin(ang) * 0.34, 0, -Math.cos(ang) * 0.34);
    group.add(leg);
  }
  const rfBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.1, 8), mat.oliveSteel);
  rfBar.rotation.z = Math.PI / 2;
  rfBar.position.set(tripodPos.x, tripodPos.y + 1.42, tripodPos.z);
  group.add(rfBar);

  // Stacked ammo crates, oil drum & brass shells
  for (let c = 0; c < 3; c++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.58, 0.72), mat.wood);
    crate.position.set(2.95 + (c === 2 ? -0.35 : 0), 1.2 + (c === 2 ? 0.58 : 0), 1.7 + (c === 1 ? 0.88 : 0));
    crate.rotation.y = 0.24 - c * 0.18;
    group.add(crate);
  }
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.12, 12), mat.oliveDark);
  drum.position.set(-3.3, 1.46, 2.2);
  group.add(drum);

  const shellGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.82, 10);
  const tipGeo = new THREE.ConeGeometry(0.11, 0.34, 10);
  for (let s = 0; s < 6; s++) {
    const sx = -2.65 + (s % 3) * 0.3;
    const sz = 1.45 + Math.floor(s / 3) * 0.32;
    const casing = new THREE.Mesh(shellGeo, mat.brass);
    casing.position.set(sx, 1.32, sz);
    group.add(casing);
    const tip = new THREE.Mesh(tipGeo, mat.enemyAccent);
    tip.position.set(sx, 1.9, sz);
    group.add(tip);
  }

  const crewL = createInfantryModel(mat, true);
  crewL.scale.setScalar(0.95);
  crewL.position.set(-1.95, 0.96, 0.95);
  crewL.rotation.y = Math.PI - 0.35;
  group.add(crewL);
  const crewR = createInfantryModel(mat, true);
  crewR.scale.setScalar(0.95);
  crewR.position.set(2.05, 0.96, 1.15);
  crewR.rotation.y = Math.PI + 0.4;
  group.add(crewR);

  const yawPivot = new THREE.Group();
  yawPivot.position.set(0, 1.0, 0);
  group.add(yawPivot);

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.82, 0.36, 18), mat.oliveDark);
  baseRing.position.y = 0.18;
  yawPivot.add(baseRing);

  for (const side of [-1, 1]) {
    const trail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 3.45), mat.oliveSteel);
    trail.position.set(side * 0.84, 0.28, 1.55);
    trail.rotation.y = side * -0.28;
    yawPivot.add(trail);
    const spade = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.46, 0.16), mat.rustSteel);
    spade.position.set(side * 1.28, 0.18, 3.16);
    yawPivot.add(spade);

    // Detailed spoked carriage wheel
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.21, 10, 20), mat.rubber);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(side * 1.52, 0.94, 0.05);
    yawPivot.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.2, 12), mat.oliveSteel);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(side * 1.52, 0.94, 0.05);
    yawPivot.add(rim);
    for (let sp = 0; sp < 6; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.08, 0.09), mat.oliveDark);
      spoke.position.set(side * 1.52, 0.94, 0.05);
      spoke.rotation.x = (sp / 6) * Math.PI;
      yawPivot.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 10), mat.gunMetal);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(side * 1.52, 0.94, 0.05);
    yawPivot.add(hub);
  }

  // Elevation handwheel & panoramic sighting dial
  const handWheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), mat.brass);
  handWheel.rotation.y = Math.PI / 2;
  handWheel.position.set(-0.92, 1.38, 0.55);
  yawPivot.add(handWheel);
  const sightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.55, 8), mat.gunMetal);
  sightPost.position.set(-0.78, 1.98, 0.12);
  yawPivot.add(sightPost);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 10), mat.brass);
  dial.position.set(-0.78, 2.28, 0.12);
  yawPivot.add(dial);

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-1.46, 0);
  shieldShape.lineTo(1.46, 0);
  shieldShape.lineTo(1.3, 1.64);
  shieldShape.quadraticCurveTo(0, 1.84, -1.3, 1.64);
  shieldShape.closePath();
  const shield = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shieldShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }),
    mat.oliveSteel
  );
  shield.position.set(0, 0.72, -0.58);
  shield.rotation.x = 0.24;
  yawPivot.add(shield);

  const pitchPivot = new THREE.Group();
  pitchPivot.position.set(0, 1.48, -0.05);
  pitchPivot.rotation.x = 0.44;
  yawPivot.add(pitchPivot);

  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.64, 2.25), mat.oliveDark);
  cradle.position.set(0, -0.06, 0.28);
  pitchPivot.add(cradle);

  const barrelSlide = new THREE.Group();
  pitchPivot.add(barrelSlide);

  const breech = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.98), mat.gunMetal);
  breech.position.set(0, 0.08, 1.2);
  barrelSlide.add(breech);

  // Dual recoil recuperator cylinders
  for (const ry of [0.44, -0.26]) {
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 2.45, 10), mat.oliveSteel);
    rec.rotation.x = Math.PI / 2;
    rec.position.set(0, ry, -0.48);
    barrelSlide.add(rec);
  }

  const barrel = new THREE.Mesh(createLathedBarrel(6.1, 0.28, 0.185, true), mat.gunMetal);
  barrel.position.set(0, 0.08, 0.72);
  barrelSlide.add(barrel);

  const brake = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 0.84), mat.gunMetal);
  brake.position.set(0, 0.08, -5.28);
  barrelSlide.add(brake);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.08, -5.8);
  barrelSlide.add(muzzle);

  const ejectPoint = new THREE.Object3D();
  ejectPoint.position.set(0.52, 0.1, 1.75);
  barrelSlide.add(ejectPoint);

  setShadow(group, true, true);
  return { group, yawPivot, pitchPivot, barrelSlide, muzzle, ejectPoint, recoil: 0 };
}

/** Low rounded concrete pillbox bunker flanking the artillery hill. */
export function createConcretePillbox(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 9.4, 9.4, 0.06);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.45, 1.2, 16), mat.concreteDark);
  plinth.position.y = 0.6;
  g.add(plinth);

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.7, 1.38, 18), mat.concrete);
  wall.position.y = 1.8;
  g.add(wall);

  const slit = new THREE.Mesh(new THREE.CylinderGeometry(3.62, 3.62, 0.44, 16, 1, false, Math.PI * 0.68, Math.PI * 0.64), mat.enemyDark);
  slit.position.y = 1.92;
  g.add(slit);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.65, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), mat.concreteDark);
  dome.scale.y = 0.36;
  dome.position.y = 2.42;
  g.add(dome);

  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.85, 8), mat.rustSteel);
  vent.position.set(1.2, 3.65, 0.9);
  g.add(vent);

  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.25, 10), mat.gunMetal);
  hatch.position.set(0, 3.74, 0);
  g.add(hatch);

  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.8 + (i / 5) * Math.PI * 0.6;
    const bag = new THREE.Mesh(_sandbagGeo, mat.sandbag);
    bag.position.set(Math.cos(a) * 4.2, 0.35, Math.sin(a) * 4.2);
    bag.rotation.y = -a + Math.PI / 2;
    g.add(bag);
  }

  setShadow(g, true, true);
  return g;
}

/** Timber-and-sandbag hull-down tank revetment. */
export function createTankRevetment(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.1, 6);
  const logGeo = new THREE.CylinderGeometry(0.15, 0.16, 5.2, 6);
  logGeo.rotateZ(Math.PI / 2);

  for (const sx of [-2.4, 0, 2.4]) {
    const post = new THREE.Mesh(postGeo, mat.timberLog);
    post.position.set(sx, 0.9, -1.4);
    g.add(post);
  }
  for (let r = 0; r < 4; r++) {
    const log = new THREE.Mesh(logGeo, mat.wood);
    log.position.set(0, 0.28 + r * 0.36, -1.25);
    g.add(log);
  }
  for (const side of [-1, 1]) {
    for (let t = 0; t < 3; t++) {
      for (let i = 0; i < 3; i++) {
        const bag = new THREE.Mesh(_sandbagGeo, mat.sandbag);
        bag.position.set(side * (2.6 + i * 0.25), 0.2 + t * 0.3, -1.1 + i * 0.95);
        bag.rotation.y = Math.PI / 2 + side * 0.2;
        g.add(bag);
      }
    }
  }
  setShadow(g, true, true);
  return g;
}

export interface BunkerRig {
  group: THREE.Group;
  radar: THREE.Group;
  flag: THREE.Mesh;
}

/** Command bunker with stepped blast baffles, ventilation stacks, armored door, ladder, periscope & camo net. */
export function createCommandBunker(mat: MaterialLibrary): BunkerRig {
  const group = new THREE.Group();
  addContactShadow(group, mat, 16.0, 12.2, 0.08);

  const base = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.0, 8.8), mat.concreteDark);
  base.position.y = 0.5;
  group.add(base);

  const casemateShape = new THREE.Shape();
  casemateShape.moveTo(-5.5, 0);
  casemateShape.lineTo(5.5, 0);
  casemateShape.lineTo(4.8, 3.4);
  casemateShape.lineTo(-4.8, 3.4);
  casemateShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(casemateShape, { depth: 6.6, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2 });
  bodyGeo.translate(0, 0, -3.3);
  const body = new THREE.Mesh(bodyGeo, mat.concrete);
  body.position.y = 1.0;
  group.add(body);

  // Side stepped blast baffles
  for (const sx of [-5.8, 5.8]) {
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 4.4), mat.concreteDark);
    baffle.position.set(sx, 2.1, -0.4);
    group.add(baffle);
  }

  // Rear armored door & access ladder
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.25, 0.24), mat.gunMetal);
  door.position.set(0, 2.1, 3.4);
  group.add(door);
  for (let r = 0; r < 5; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), mat.rustSteel);
    rung.position.set(1.85, 1.5 + r * 0.65, 3.45);
    group.add(rung);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.72, 7.9), mat.concreteDark);
  roof.position.y = 4.6;
  group.add(roof);

  // Concrete ventilation stacks
  for (const vx of [3.8, 4.6]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.4, 8), mat.concrete);
    stack.position.set(vx, 5.45, -1.8);
    group.add(stack);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.24, 8), mat.rustSteel);
    cap.position.set(vx, 6.24, -1.8);
    group.add(cap);
  }

  const slitBack = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.5, 0.25), mat.slitGlow);
  slitBack.position.set(0, 3.2, -3.32);
  group.add(slitBack);
  for (let i = -2; i <= 2; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.38), mat.gunMetal);
    mullion.position.set(i * 1.45, 3.2, -3.36);
    group.add(mullion);
  }
  const brow = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.34, 1.15), mat.oliveDark);
  brow.position.set(0, 3.68, -3.55);
  group.add(brow);

  // Sandbag parapet & camo netting frame on roof
  for (let i = -4; i <= 4; i++) {
    const bag = new THREE.Mesh(_sandbagGeo, mat.sandbag);
    bag.position.set(i * 1.05, 5.1, -3.25);
    group.add(bag);
  }
  const roofTarp = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.8, 3, 2), mat.camoNetMat);
  roofTarp.rotation.set(-Math.PI / 2 + 0.08, 0.04, 0);
  roofTarp.position.set(-1.5, 5.06, -1.0);
  group.add(roofTarp);

  // Armored cupola + periscope
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.42, 0.92, 12), mat.oliveSteel);
  cupola.position.set(-2.35, 5.42, 0.4);
  group.add(cupola);
  const peri = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 8), mat.gunMetal);
  peri.position.set(-2.35, 6.25, 0.15);
  group.add(peri);
  const periHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), mat.gunMetal);
  periHead.position.set(-2.35, 6.8, 0.12);
  group.add(periHead);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 4.4, 8), mat.gunMetal);
  mast.position.set(2.45, 7.05, 0.55);
  group.add(mast);
  const radar = new THREE.Group();
  radar.position.set(2.45, 9.25, 0.55);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.16, 16, 1, false, -0.7, 1.4), mat.oliveSteel);
  dish.rotation.z = Math.PI / 2;
  dish.scale.set(0.45, 1, 1.15);
  radar.add(dish);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), mat.brass);
  feed.rotation.x = Math.PI / 2;
  feed.position.z = -0.65;
  radar.add(feed);
  group.add(radar);

  const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 5.6, 6), mat.gunMetal);
  whip.position.set(-2.35, 8.45, 0.4);
  group.add(whip);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 8), mat.gunMetal);
  pole.position.set(-4.35, 7.45, 2.0);
  group.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.25, 8, 2), mat.flag);
  flag.position.set(-3.12, 9.35, 2.0);
  group.add(flag);

  // Front sandbag apron + coiled barbed wire
  for (let t = 0; t < 2; t++) {
    for (let i = -3; i <= 3; i++) {
      const b = new THREE.Mesh(_sandbagGeo, mat.sandbag);
      b.position.set(i * 1.15 + (t ? 0.25 : 0), 0.22 + t * 0.3, -4.45);
      group.add(b);
    }
  }
  const coilGeo = new THREE.TorusGeometry(0.48, 0.03, 5, 12);
  for (let i = -2; i <= 2; i++) {
    const c = new THREE.Mesh(coilGeo, mat.gunMetal);
    c.position.set(i * 1.8, 0.48, -5.6);
    c.rotation.y = 0.4;
    group.add(c);
  }

  setShadow(group, true, true);
  return { group, radar, flag };
}

export interface MGNestRig {
  group: THREE.Group;
  gunPivot: THREE.Group;
  muzzle: THREE.Object3D;
}

export function createMGNest(mat: MaterialLibrary): MGNestRig {
  const group = new THREE.Group();
  addContactShadow(group, mat, 4.8, 4.8, 0.06);

  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7;
      const bag = new THREE.Mesh(_sandbagGeo, mat.sandbag);
      bag.position.set(Math.cos(a) * 1.85, 0.2 + t * 0.3, Math.sin(a) * 1.85);
      bag.rotation.y = -a + Math.PI / 2;
      group.add(bag);
    }
  }

  const gunner = createInfantryModel(mat, true);
  gunner.position.set(0, 0, 0.35);
  gunner.rotation.y = Math.PI;
  gunner.scale.setScalar(0.88);
  group.add(gunner);

  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 1.02, -0.45);
  group.add(gunPivot);
  gunPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.76), mat.gunMetal));
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.08), mat.oliveSteel);
  shield.position.set(0, 0.14, -0.35);
  gunPivot.add(shield);
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.08, 10), mat.gunMetal);
  jacket.rotation.x = Math.PI / 2;
  jacket.position.set(0, 0.02, -0.84);
  gunPivot.add(jacket);
  const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.36), mat.oliveDark);
  ammoBox.position.set(-0.28, -0.02, -0.05);
  gunPivot.add(ammoBox);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.02, -1.4);
  gunPivot.add(muzzle);

  setShadow(group, true, true);
  return { group, gunPivot, muzzle };
}

export interface SectorFlagRig {
  group: THREE.Group;
  cloth: THREE.Mesh;
  clothMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

export function createSectorFlagRig(mat: MaterialLibrary, isPrimary = false): SectorFlagRig {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(isPrimary ? 1.15 : 0.85, isPrimary ? 1.4 : 1.1, 0.48, 12), mat.concreteDark);
  plinth.position.y = 0.24;
  group.add(plinth);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, isPrimary ? 11.2 : 8.6, 8), mat.gunMetal);
  pole.position.y = isPrimary ? 5.8 : 4.5;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(isPrimary ? 0.28 : 0.2, 8, 6), mat.brass);
  finial.position.y = isPrimary ? 11.55 : 8.95;
  group.add(finial);

  const clothMat = new THREE.MeshStandardMaterial({
    color: 0xd9d4c7,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(isPrimary ? 4.2 : 3.2, isPrimary ? 2.2 : 1.75, 8, 2), clothMat);
  cloth.position.set(isPrimary ? 2.15 : 1.65, isPrimary ? 10.0 : 7.6, 0);
  group.add(cloth);

  const innerR = isPrimary ? 11.0 : 8.2;
  const ringGeo = new THREE.RingGeometry(innerR, innerR + 0.65, 42);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe6e0d2,
    transparent: true,
    opacity: isPrimary ? 0.76 : 0.5,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.24;
  group.add(ring);

  setShadow(group, true, true);
  return { group, cloth, clothMat, ringMat };
}

/** Weathered wooden sawmill / farmhouse shed with framing beams, shingled roof, barrel & stacked logs. */
export function createTimberShed(mat: MaterialLibrary, w: number, d: number, h: number): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, w + 4.8, d + 4.8, 0.06);

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.75, d + 0.4), mat.stoneWarm);
  base.position.y = 0.37;
  g.add(base);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat.wood);
  walls.position.y = 0.75 + h / 2;
  g.add(walls);

  // Corner timber framing posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, h + 0.1, 0.28), mat.timberLog);
      post.position.set(sx * (w / 2 - 0.06), 0.75 + h / 2, sz * (d / 2 - 0.06));
      g.add(post);
    }
  }

  const rShape = new THREE.Shape();
  const rw = w / 2 + 0.85;
  const rh = h * 0.7;
  rShape.moveTo(-rw, 0);
  rShape.lineTo(rw, 0);
  rShape.lineTo(0, rh);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: d + 1.25, bevelEnabled: false });
  rGeo.translate(0, 0, -(d + 1.25) / 2);
  const roof = new THREE.Mesh(rGeo, mat.shingleRoof);
  roof.position.y = 0.75 + h - 0.1;
  g.add(roof);

  // Ridge vent cupola
  const vent = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.92, 1.9), mat.timberLog);
  vent.position.set(0, 0.75 + h + rh * 0.74, 0);
  g.add(vent);

  // Double barn doors & windows with shutters
  const barnDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.55, 0.16), mat.timberLog);
  barnDoor.position.set(0, 2.0, d / 2 + 0.05);
  g.add(barnDoor);

  const winGeo = new THREE.BoxGeometry(0.9, 1.1, 0.14);
  for (const sz of [-1, 1]) {
    for (const wx of [-w * 0.3, w * 0.3]) {
      const win = new THREE.Mesh(winGeo, mat.enemyDark);
      win.position.set(wx, 0.75 + h * 0.58, sz * (d / 2 + 0.04));
      g.add(win);
    }
  }

  // Water barrel beside shed
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.05, 10), mat.timberLog);
  barrel.position.set(-w / 2 - 0.75, 0.52, d / 2 - 0.6);
  g.add(barrel);

  // Stacked timber log pile
  const logGeo = new THREE.CylinderGeometry(0.24, 0.26, 4.8, 7);
  logGeo.rotateZ(Math.PI / 2);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4 - row; i++) {
      const log = new THREE.Mesh(logGeo, mat.timberLog);
      log.position.set(w * 0.14, 0.26 + row * 0.44, d / 2 + 1.45 + i * 0.52 + row * 0.24);
      g.add(log);
    }
  }

  setShadow(g, true, true);
  return g;
}

/** Authentic European half-timbered cottage with stone base, shutters, front porch & fenced yard. */
export function createVillageCottage(mat: MaterialLibrary, w: number, d: number, h: number): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, w + 3.6, d + 3.6, 0.06);

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 1.15, d + 0.34), mat.stoneWarm);
  base.position.y = 0.57;
  g.add(base);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat.plaster);
  walls.position.y = 1.15 + h / 2;
  g.add(walls);

  // Half-timbered horizontal & vertical beams
  const beamH = new THREE.BoxGeometry(w + 0.08, 0.22, d + 0.08);
  for (const by of [1.18, 1.15 + h * 0.5, 1.15 + h - 0.12]) {
    const bh = new THREE.Mesh(beamH, mat.timberLog);
    bh.position.y = by;
    g.add(bh);
  }
  for (const bx of [-w / 2, 0, w / 2]) {
    for (const sz of [-1, 1]) {
      const bv = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, 0.16), mat.timberLog);
      bv.position.set(bx, 1.15 + h / 2, sz * (d / 2 + 0.03));
      g.add(bv);
    }
  }

  const rShape = new THREE.Shape();
  const rw = w / 2 + 0.58;
  const rh = h * 0.68;
  rShape.moveTo(-rw, 0);
  rShape.lineTo(rw, 0);
  rShape.lineTo(0, rh);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: d + 0.85, bevelEnabled: false });
  rGeo.translate(0, 0, -(d + 0.85) / 2);
  const roof = new THREE.Mesh(rGeo, mat.terracotta);
  roof.position.y = 1.15 + h - 0.1;
  g.add(roof);

  // Chimney with cap
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), mat.stoneWarm);
  chim.position.set(w * 0.24, 1.15 + h + rh * 0.66, -d * 0.18);
  g.add(chim);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), mat.concreteDark);
  chimCap.position.set(w * 0.24, 1.15 + h + rh * 0.66 + 1.25, -d * 0.18);
  g.add(chimCap);

  // Front timber porch awning & steps
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.35), mat.shingleRoof);
  porchRoof.position.set(0, 2.95, d / 2 + 0.68);
  porchRoof.rotation.x = 0.22;
  g.add(porchRoof);
  for (const sx of [-0.95, 0.95]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), mat.timberLog);
    p.position.set(sx, 2.0, d / 2 + 1.18);
    g.add(p);
  }
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 1.05), mat.stoneWarm);
  step.position.set(0, 0.25, d / 2 + 0.68);
  g.add(step);

  // Recessed windows with shutters
  const winGeo = new THREE.BoxGeometry(0.92, 1.22, 0.14);
  const shutGeo = new THREE.BoxGeometry(0.32, 1.24, 0.08);
  for (const zSide of [-1, 1]) {
    const winCount = w > 7 ? 3 : 2;
    for (let i = 0; i < winCount; i++) {
      const wx = ((i / (winCount - 1)) - 0.5) * (w - 2.6);
      const win = new THREE.Mesh(winGeo, mat.enemyDark);
      win.position.set(wx, 1.15 + h * 0.56, zSide * (d / 2 + 0.04));
      g.add(win);
      for (const sSide of [-0.66, 0.66]) {
        const sh = new THREE.Mesh(shutGeo, mat.oliveDark);
        sh.position.set(wx + sSide, 1.15 + h * 0.56, zSide * (d / 2 + 0.06));
        g.add(sh);
      }
    }
  }

  setShadow(g, true, true);
  return g;
}

/** Iconic Gothic stone cathedral with flying buttresses, glowing stained-glass lancets, transept & churchyard wall. */
export function createVillageChurch(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 25, 18, 0.08);

  const nave = new THREE.Mesh(new THREE.BoxGeometry(14.0, 7.9, 9.0), mat.gothicStone);
  nave.position.y = 3.95;
  g.add(nave);

  // Cross transept wings
  const transept = new THREE.Mesh(new THREE.BoxGeometry(4.8, 7.4, 13.8), mat.gothicStone);
  transept.position.set(2.2, 3.7, 0);
  g.add(transept);
  const tRoofShape = new THREE.Shape();
  tRoofShape.moveTo(-2.7, 0);
  tRoofShape.lineTo(2.7, 0);
  tRoofShape.lineTo(0, 3.6);
  tRoofShape.closePath();
  const tRoofGeo = new THREE.ExtrudeGeometry(tRoofShape, { depth: 14.3, bevelEnabled: false });
  tRoofGeo.translate(0, 0, -7.15);
  const tRoof = new THREE.Mesh(tRoofGeo, mat.shingleRoof);
  tRoof.position.set(2.2, 7.3, 0);
  g.add(tRoof);

  const nShape = new THREE.Shape();
  nShape.moveTo(-4.95, 0);
  nShape.lineTo(4.95, 0);
  nShape.lineTo(0, 4.9);
  nShape.closePath();
  const nRoofGeo = new THREE.ExtrudeGeometry(nShape, { depth: 14.5, bevelEnabled: false });
  nRoofGeo.rotateY(Math.PI / 2);
  nRoofGeo.translate(-7.25, 0, 0);
  const nRoof = new THREE.Mesh(nRoofGeo, mat.shingleRoof);
  nRoof.position.y = 7.8;
  g.add(nRoof);

  // Flying buttresses, pinnacles & glowing stained-glass lancets
  for (let i = -2; i <= 2; i++) {
    const bx = i * 2.85;
    for (const sz of [-1, 1]) {
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.4, 1.3), mat.stoneWarm);
      butt.position.set(bx, 3.2, sz * 4.9);
      g.add(butt);
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.35, 4), mat.stoneWarm);
      pin.rotation.y = Math.PI / 4;
      pin.position.set(bx, 7.55, sz * 5.0);
      g.add(pin);
      if (i < 2) {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 4.8, 0.2), mat.stoneWarm);
        winFrame.position.set(bx + 1.42, 4.2, sz * 4.5);
        g.add(winFrame);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.24), mat.stainedGlassMat);
        glass.position.set(bx + 1.42, 4.2, sz * 4.52);
        g.add(glass);
      }
    }
  }

  // Bell tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 17.5, 5.5), mat.gothicStone);
  tower.position.set(-5.0, 8.75, 0);
  g.add(tower);

  // Belfry louvers & brass clock faces
  for (const [fx, fz, ry] of [[-7.78, 0, Math.PI / 2], [-5.0, 2.78, 0], [-5.0, -2.78, Math.PI]]) {
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.14, 16), mat.brass);
    clock.rotation.x = Math.PI / 2;
    clock.rotation.z = ry;
    clock.position.set(fx, 13.8, fz);
    g.add(clock);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.18, 16), mat.allyStar);
    face.rotation.x = Math.PI / 2;
    face.rotation.z = ry;
    face.position.set(fx, 13.8, fz);
    g.add(face);
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.6, 0.2), mat.enemyDark);
    louver.rotation.y = ry;
    louver.position.set(fx, 16.0, fz);
    g.add(louver);
  }

  // Glowing rose window & oak main portal
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.2, 16), mat.stainedGlassMat);
  rose.rotation.z = Math.PI / 2;
  rose.position.set(-7.78, 10.6, 0);
  g.add(rose);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 2.5), mat.timberLog);
  door.position.set(-7.75, 2.2, 0);
  g.add(door);

  // Tower corner pinnacles + parapet crenellations
  for (const [px, pz] of [[-7.3, -2.35], [-7.3, 2.35], [-2.7, -2.35], [-2.7, 2.35]]) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.58, 3.6, 4), mat.stoneWarm);
    p.rotation.y = Math.PI / 4;
    p.position.set(px, 19.3, pz);
    g.add(p);
  }

  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 11.2, 4), mat.copperRoof);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(-5.0, 23.0, 0);
  g.add(spire);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.22), mat.brass);
  crossV.position.set(-5.0, 29.1, 0);
  g.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.22), mat.brass);
  crossH.position.set(-5.0, 29.55, 0);
  g.add(crossH);

  // Store structural collapse handles for two-stage artillery destruction
  g.userData.spireParts = [spire, crossV, crossH];
  g.userData.roofParts = [nRoof, tRoof];

  // Low churchyard stone wall fragments & rubble
  const wallGeo = new THREE.BoxGeometry(6.8, 1.15, 0.55);
  for (const [wx, wz, ry] of [[-9.8, 6.2, 0.12], [0.5, 7.6, -0.04], [7.8, -6.5, 0.08]]) {
    const w = new THREE.Mesh(wallGeo, mat.stoneWarm);
    w.position.set(wx, 0.55, wz);
    w.rotation.y = ry;
    g.add(w);
  }
  const rubGeo = new THREE.DodecahedronGeometry(0.55, 0);
  for (let r = 0; r < 14; r++) {
    const rb = new THREE.Mesh(rubGeo, mat.stoneWarm);
    rb.position.set(-8 + Math.sin(r * 2.1) * 9.5, 0.28, (r % 2 === 0 ? 5.6 : -5.6) + Math.cos(r * 3.1) * 1.4);
    rb.scale.set(0.8 + (r % 3) * 0.45, 0.65, 0.8 + ((r + 1) % 3) * 0.4);
    g.add(rb);
  }

  setShadow(g, true, true);
  return g;
}

export function createCzechHedgehog(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 2.8, 2.8, 0.05);
  const beamGeo = new THREE.BoxGeometry(0.18, 2.35, 0.18);
  const rots: ReadonlyArray<readonly [number, number, number]> = [
    [0.78, 0.0, 0.65],
    [-0.78, 0.0, 0.65],
    [0.0, 0.78, -0.78],
  ];
  for (const [rx, ry, rz] of rots) {
    const beam = new THREE.Mesh(beamGeo, mat.rustSteel);
    beam.position.y = 0.78;
    beam.rotation.set(rx, ry, rz);
    g.add(beam);
  }
  setShadow(g, true, true);
  return g;
}

/** Masonry arched stone bridge with triangular cutwater piers, parapets & warm corner lanterns. */
export function createRiverBridge(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const rx = roadCenterAt(-18);
  const rz = riverCenterZ(rx);
  g.position.set(rx, 0.0, rz);

  // Twin masonry arch deck extruded across the river
  const archShape = new THREE.Shape();
  archShape.moveTo(-8.4, -1.8);
  archShape.lineTo(-8.4, 2.05);
  archShape.lineTo(8.4, 2.05);
  archShape.lineTo(8.4, -1.8);
  archShape.lineTo(6.4, -1.8);
  archShape.absarc(3.6, -1.8, 2.8, 0, Math.PI, false);
  archShape.lineTo(0.8, -1.8);
  archShape.lineTo(-0.8, -1.8);
  archShape.absarc(-3.6, -1.8, 2.8, 0, Math.PI, false);
  archShape.lineTo(-6.4, -1.8);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 10.6, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 });
  archGeo.rotateY(Math.PI / 2);
  archGeo.translate(-5.3, 0, 0);
  const span = new THREE.Mesh(archGeo, mat.gothicStone);
  g.add(span);

  // Triangular stone cutwater piers pointing upstream/downstream
  for (const sx of [-5.5, 5.5]) {
    const cut = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 3.2, 3), mat.stoneWarm);
    cut.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    cut.position.set(sx, 0.1, 0);
    g.add(cut);
  }

  // Plank wear strips across road deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.2, 16.4), mat.wood);
  deck.position.set(0, 2.05, 0);
  g.add(deck);

  // Stone parapets with capstones & iron lantern posts
  for (const sx of [-5.0, 5.0]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.02, 16.0), mat.stoneWarm);
    rail.position.set(sx, 2.62, 0);
    g.add(rail);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 16.2), mat.concreteDark);
    cap.position.set(sx, 3.2, 0);
    g.add(cap);
    for (const pz of [-7.4, -3.7, 0, 3.7, 7.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.9), mat.concreteDark);
      post.position.set(sx, 2.86, pz);
      g.add(post);
      if (Math.abs(pz) === 7.4) {
        const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), mat.gunMetal);
        lampPost.position.set(sx, 4.2, pz);
        g.add(lampPost);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), mat.lampGlow);
        lamp.position.set(sx, 4.95, pz);
        g.add(lamp);
      }
    }
  }
  setShadow(g, true, true);
  return g;
}

/** Detailed armored Half-Track (Sd.Kfz. 251 style) with open troop compartment, benches, visor slits & gun shield. */
export function createHalfTrackModel(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 4.4, 6.4, 0.06);

  // Lower sloped chassis tub
  const prof = new THREE.Shape();
  prof.moveTo(-2.45, 0.72);
  prof.lineTo(2.45, 0.72);
  prof.lineTo(2.38, 1.5);
  prof.lineTo(0.85, 1.66);
  prof.lineTo(0.62, 2.26);
  prof.lineTo(-2.35, 2.15);
  prof.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(prof, { depth: 2.08, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  hullGeo.rotateY(Math.PI / 2);
  hullGeo.translate(-1.04, 0, 0);
  g.add(new THREE.Mesh(hullGeo, mat.enemyHull));

  // Open troop compartment recess & wooden benches
  const interior = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 2.65), mat.enemyDark);
  interior.position.set(0, 2.02, -0.88);
  g.add(interior);
  for (const sx of [-0.66, 0.66]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 2.25), mat.wood);
    bench.position.set(sx, 2.25, -0.88);
    g.add(bench);
  }

  // Front armored bumper, tow hooks & louvered grille
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 0.26), mat.enemyDark);
  bumper.position.set(0, 0.92, 2.54);
  g.add(bumper);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.5, 0.14), mat.enemyDark);
  grille.position.set(0, 1.24, 2.48);
  g.add(grille);

  // Armored driver visor slits
  for (const sx of [-0.46, 0.46]) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.12), mat.gunMetal);
    visor.position.set(sx, 1.98, 0.8);
    g.add(visor);
  }

  // Tactical stripe & side jerrycans
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.2, 0.65), mat.enemyAccent);
  stripe.position.set(0, 1.28, -0.35);
  g.add(stripe);
  for (const sx of [-1.18, 1.18]) {
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.34), mat.rustSteel);
    can.position.set(sx, 1.48, -1.65);
    g.add(can);
  }

  // Spoked front tires + rear overlapping roadwheel tracks
  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat.headlight);
    hl.position.set(sx, 1.38, 2.48);
    g.add(hl);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.38, 14), mat.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(sx * 1.62, 0.58, 1.62);
    g.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 10), mat.enemyHull);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx * 1.62, 0.58, 1.62);
    g.add(hub);
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.9, 2.6), mat.rubber);
    track.position.set(sx * 1.54, 0.52, -0.95);
    g.add(track);
    for (let w = 0; w < 5; w++) {
      const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.64, 10), mat.enemyDark);
      bw.rotation.z = Math.PI / 2;
      bw.position.set(sx * 1.54, 0.36, -1.95 + w * 0.52);
      g.add(bw);
    }
  }

  // Pintle MG with armored gun shield
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 6), mat.gunMetal);
  mount.position.set(0, 2.42, 0.05);
  g.add(mount);
  const gShield = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.08), mat.enemyHull);
  gShield.position.set(0, 2.68, 0.32);
  gShield.rotation.x = -0.18;
  g.add(gShield);
  const mg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 8), mat.gunMetal);
  mg.rotation.x = Math.PI / 2;
  mg.position.set(0, 2.68, 0.42);
  g.add(mg);

  setShadow(g, true, true);
  return g;
}

export interface TankVisual {
  group: THREE.Group;
  turret: THREE.Group;
  muzzle: THREE.Object3D;
}

/** Distinct Allied T-34/85 vs Enemy Panzer-IV/Tiger tank with Schürzen, fuel drums, unditching log & Balkenkreuz. */
export function createTankModel(mat: MaterialLibrary, isAlly = false): TankVisual {
  const group = new THREE.Group();
  addContactShadow(group, mat, 5.6, 8.0, 0.06);

  const bodyMat = isAlly ? mat.oliveSteel : mat.enemyHull;
  const trimMat = isAlly ? mat.oliveDark : mat.enemyDark;

  const hullShape = new THREE.Shape();
  if (isAlly) {
    // Classic sloped Soviet T-34 silhouette
    hullShape.moveTo(-2.72, 0.72);
    hullShape.lineTo(2.58, 0.72);
    hullShape.lineTo(3.12, 1.24);
    hullShape.lineTo(1.75, 1.82);
    hullShape.lineTo(-2.55, 1.82);
    hullShape.lineTo(-2.9, 1.18);
  } else {
    // Stepped angular German Panzer silhouette
    hullShape.moveTo(-2.75, 0.72);
    hullShape.lineTo(2.72, 0.72);
    hullShape.lineTo(2.85, 1.24);
    hullShape.lineTo(1.95, 1.38);
    hullShape.lineTo(1.75, 1.86);
    hullShape.lineTo(-2.65, 1.86);
    hullShape.lineTo(-2.82, 1.28);
  }
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 2.6, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  hullGeo.rotateY(Math.PI / 2);
  hullGeo.translate(-1.3, 0, 0);
  group.add(new THREE.Mesh(hullGeo, bodyMat));

  // Engine deck cooling grilles
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 1.42), trimMat);
  grille.position.set(0, 1.88, -1.68);
  group.add(grille);

  // Coaxial hull MG bulge
  const mgBall = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat.gunMetal);
  mgBall.position.set(0.68, 1.56, 2.2);
  group.add(mgBall);
  const hMg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.56, 6), mat.gunMetal);
  hMg.rotation.x = Math.PI / 2;
  hMg.position.set(0.68, 1.56, 2.52);
  group.add(hMg);

  // Tracks, beveled roadwheels, front drive sprocket & rear idler
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.8, 12);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.86, 8);
  for (const sx of [-1.54, 1.54]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.98, 5.85), mat.rubber);
    track.position.set(sx, 0.52, -0.05);
    group.add(track);
    for (let w = 0; w < 6; w++) {
      const wz = -2.28 + w * 0.9;
      const rw = new THREE.Mesh(wheelGeo, trimMat);
      rw.rotation.z = Math.PI / 2;
      rw.position.set(sx, 0.44, wz);
      group.add(rw);
      const hub = new THREE.Mesh(rimGeo, bodyMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(sx, 0.44, wz);
      group.add(hub);
    }
    // Front & rear sprockets
    for (const sz of [-2.82, 2.74]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.82, 10), mat.gunMetal);
      sp.rotation.z = Math.PI / 2;
      sp.position.set(sx, 0.82, sz);
      group.add(sp);
    }

    if (isAlly) {
      // Narrow fenders + external mudguards
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 5.9), bodyMat);
      fender.position.set(sx, 1.12, -0.05);
      group.add(fender);
    } else {
      // Heavy spaced Schürzen armor skirts
      const schurzen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 5.55), bodyMat);
      schurzen.position.set(sx * 1.24, 1.12, -0.08);
      group.add(schurzen);
      // Side balkenkreuz emblem
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.14), mat.allyStar);
      crossV.position.set(sx * 1.245, 1.14, -0.1);
      group.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.58), mat.allyStar);
      crossH.position.set(sx * 1.245, 1.14, -0.1);
      group.add(crossH);
    }

    // Dual shrouded exhaust pipes
    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.88, 8), mat.rustSteel);
    exh.rotation.x = Math.PI / 2 - 0.2;
    exh.position.set(sx * 0.54, 1.48, -2.8);
    group.add(exh);
  }

  // Headlight + guard
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat.headlight);
  hl.position.set(-0.98, 1.5, 2.58);
  group.add(hl);

  if (isAlly) {
    // External rear cylindrical fuel drums & unditching log
    for (const sx of [-0.98, 0.98]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.98, 12), trimMat);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(sx, 1.72, -2.68);
      group.add(drum);
    }
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.95, 8), mat.timberLog);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 1.22, -2.88);
    group.add(log);
  } else {
    // Spare track links bolted to front glacis plate
    for (let t = -2; t <= 2; t++) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.22), mat.rustSteel);
      link.position.set(t * 0.44, 1.32, 2.66);
      link.rotation.x = 0.25;
      group.add(link);
    }
  }

  const band = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.22, 0.82), isAlly ? mat.allyStar : mat.enemyAccent);
  band.position.set(0, 1.56, -1.68);
  group.add(band);

  // Turret assembly
  const turret = new THREE.Group();
  turret.position.set(0, 1.88, 0.15);
  group.add(turret);

  if (isAlly) {
    // Smooth rounded cast T-34/85 turret
    const tPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(1.24, 0.02),
      new THREE.Vector2(1.36, 0.38),
      new THREE.Vector2(1.12, 0.88),
      new THREE.Vector2(0.76, 1.04),
      new THREE.Vector2(0.01, 1.04),
    ];
    const tGeo = new THREE.LatheGeometry(tPts, 16);
    tGeo.scale(1.02, 1.0, 1.3);
    turret.add(new THREE.Mesh(tGeo, bodyMat));

    const star = new THREE.Mesh(new THREE.CircleGeometry(0.5, 5), mat.allyStar);
    star.rotation.x = -Math.PI / 2;
    star.position.set(0, 1.06, -0.15);
    turret.add(star);
  } else {
    // Angular Panzer turret + rear bustle stowage bin
    const tShape = new THREE.Shape();
    tShape.moveTo(-1.12, -1.22);
    tShape.lineTo(1.12, -1.22);
    tShape.lineTo(1.28, 0.48);
    tShape.lineTo(0.86, 1.15);
    tShape.lineTo(-0.86, 1.15);
    tShape.lineTo(-1.28, 0.48);
    tShape.closePath();
    const tGeo = new THREE.ExtrudeGeometry(tShape, { depth: 0.94, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 });
    tGeo.rotateX(Math.PI / 2);
    tGeo.translate(0, 0.94, 0);
    turret.add(new THREE.Mesh(tGeo, bodyMat));

    const bustle = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.58, 0.82), trimMat);
    bustle.position.set(0, 0.58, -1.55);
    turret.add(bustle);
  }

  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.34, 12), mat.gunMetal);
  cupola.position.set(-0.36, 1.14, -0.35);
  turret.add(cupola);

  const mantlet = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.28, 10), mat.gunMetal);
  mantlet.rotation.z = Math.PI / 2;
  mantlet.position.set(0, 0.48, 1.44);
  turret.add(mantlet);

  const bGeo = createLathedBarrel(4.8, 0.19, 0.13, !isAlly);
  bGeo.rotateY(Math.PI);
  const barrel = new THREE.Mesh(bGeo, mat.gunMetal);
  barrel.position.set(0, 0.48, 1.28);
  turret.add(barrel);

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.036, 2.85, 5), mat.gunMetal);
  ant.position.set(0.68, 2.25, -0.88);
  turret.add(ant);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.48, 6.1);
  turret.add(muzzle);

  setShadow(group, true, true);
  return { group, turret, muzzle };
}

/** Detailed BM-13 Katyusha MLRS truck with truss frame, spare tire, toolboxes & 16 finned rockets. */
export function createRocketTruckModel(mat: MaterialLibrary, isAlly = false): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 4.6, 7.6, 0.06);

  const cabMat = isAlly ? mat.oliveSteel : mat.enemyHull;
  const trimMat = isAlly ? mat.oliveDark : mat.enemyDark;
  const rackMat = isAlly ? mat.rustSteel : mat.enemyAccent;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.54, 6.4), trimMat);
  chassis.position.set(0, 0.88, 0);
  g.add(chassis);

  // Front bumper, spare wheel slung underneath & side toolboxes
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.24, 0.24), mat.gunMetal);
  bumper.position.set(0, 0.86, 3.22);
  g.add(bumper);
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.36, 12), mat.rubber);
  spare.position.set(0, 0.62, -0.15);
  g.add(spare);
  for (const sx of [-1.25, 1.25]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 1.15), trimMat);
    box.position.set(sx, 1.25, -0.1);
    g.add(box);
  }

  const wGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.44, 14);
  for (const wz of [1.95, -0.82, -2.2]) {
    for (const sx of [-1.28, 1.28]) {
      const w = new THREE.Mesh(wGeo, mat.rubber);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.62, wz);
      g.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 10), cabMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(sx, 0.62, wz);
      g.add(hub);
    }
  }

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.94, 1.5), cabMat);
  hood.position.set(0, 1.56, 2.38);
  g.add(hood);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.58, 1.58), cabMat);
  cab.position.set(0, 1.9, 1.15);
  g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.14), mat.canopyGlassMat);
  glass.position.set(0, 2.2, 1.95);
  g.add(glass);

  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 6), mat.headlight);
    hl.position.set(sx, 1.38, 3.16);
    g.add(hl);
  }

  // Hydraulic elevation truss struts
  for (const sx of [-0.78, 0.78]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.85, 6), mat.gunMetal);
    strut.position.set(sx, 1.85, -0.45);
    strut.rotation.x = -0.35;
    g.add(strut);
  }

  const rack = new THREE.Group();
  rack.position.set(0, 2.18, -1.2);
  rack.rotation.x = -0.5;
  g.add(rack);
  // Twin I-beam launch guide rails
  for (let col = 0; col < 8; col++) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 3.8), rackMat);
    rail.position.set(-1.12 + col * 0.32, 0.02, 0);
    rack.add(rail);
  }
  const crossRear = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 0.32), trimMat);
  crossRear.position.set(0, -0.1, -1.55);
  rack.add(crossRear);
  const crossFront = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 0.32), trimMat);
  crossFront.position.set(0, -0.1, 1.25);
  rack.add(crossFront);

  // 16 finned rockets with painted warheads
  const bodyGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.1, 8);
  bodyGeo.rotateX(Math.PI / 2);
  const tipGeo = new THREE.ConeGeometry(0.125, 0.56, 8);
  tipGeo.rotateX(Math.PI / 2);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      const rx = -1.12 + col * 0.32;
      const ry = -0.22 + row * 0.4;
      const rBody = new THREE.Mesh(bodyGeo, mat.warhead);
      rBody.position.set(rx, ry, 0.92);
      rack.add(rBody);
      const rTip = new THREE.Mesh(tipGeo, isAlly ? mat.enemyAccent : mat.wingYellow);
      rTip.position.set(rx, ry, 2.22);
      rack.add(rTip);
    }
  }

  setShadow(g, true, true);
  return g;
}

/** Tapered wing fighter-bomber (P-47 / IL-2 style) with bubble canopy, bombs, cannons & spinning prop disc. */
export function createAttackPlaneModel(mat: MaterialLibrary): { group: THREE.Group; props: THREE.Mesh[] } {
  const group = new THREE.Group();

  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.92, 8.4, 12), mat.oliveSteel);
  fuse.rotation.x = Math.PI / 2;
  group.add(fuse);

  const cowling = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.94, 1.45, 12), mat.wingYellow);
  cowling.rotation.x = Math.PI / 2;
  cowling.position.z = 4.3;
  group.add(cowling);

  // Exhaust stubs along nose flanks
  for (const sx of [-0.78, 0.78]) {
    const ex = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.25), mat.rustSteel);
    ex.position.set(sx, -0.1, 3.0);
    group.add(ex);
  }

  // Translucent bubble canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.66, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), mat.canopyGlassMat);
  canopy.scale.set(0.82, 1.0, 2.1);
  canopy.position.set(0, 0.68, 0.72);
  group.add(canopy);

  // Extruded tapered wings
  const wShape = new THREE.Shape();
  wShape.moveTo(-6.8, -0.6);
  wShape.lineTo(-1.1, -1.2);
  wShape.lineTo(1.1, -1.2);
  wShape.lineTo(6.8, -0.6);
  wShape.lineTo(6.8, 0.8);
  wShape.lineTo(1.1, 1.4);
  wShape.lineTo(-1.1, 1.4);
  wShape.lineTo(-6.8, 0.8);
  wShape.closePath();
  const wGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.24, bevelEnabled: false });
  wGeo.rotateX(Math.PI / 2);
  const wing = new THREE.Mesh(wGeo, mat.oliveSteel);
  wing.position.set(0, 0.08, 0.55);
  group.add(wing);

  // Invasion stripes, bomb pylons, drop bombs & cannon barrels
  for (const sx of [-3.4, 3.4]) {
    const sW = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 2.15), mat.allyStar);
    sW.position.set(sx, -0.05, 0.55);
    group.add(sW);
    for (const off of [-0.45, 0.45]) {
      const sB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 2.18), mat.stripeBlack);
      sB.position.set(sx + off, -0.05, 0.55);
      group.add(sB);
    }
    const bomb = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.85, 4, 8), mat.oliveDark);
    bomb.rotation.x = Math.PI / 2;
    bomb.position.set(sx * 0.72, -0.45, 0.65);
    group.add(bomb);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), mat.gunMetal);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(sx * 0.9, -0.08, 2.0);
    group.add(cannon);
  }

  for (const sx of [-6.45, 6.45]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.28, 1.55), mat.wingYellow);
    tip.position.set(sx, -0.05, 0.6);
    group.add(tip);
  }

  const tailH = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 1.3), mat.oliveSteel);
  tailH.position.set(0, 0.24, -3.55);
  group.add(tailH);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.1, 1.6), mat.oliveDark);
  fin.position.set(0, 1.1, -3.55);
  group.add(fin);
  const finFlash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.65), mat.enemyAccent);
  finFlash.position.set(0, 1.55, -3.7);
  group.add(finFlash);

  const prop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.08), mat.brass);
  prop.position.set(0, 0, 5.15);
  group.add(prop);
  const propDisc = new THREE.Mesh(new THREE.CircleGeometry(1.72, 18), mat.propDiscMat);
  propDisc.position.set(0, 0, 5.18);
  group.add(propDisc);

  setShadow(group, true, false);
  return { group, props: [prop] };
}

/** 4-Engine Heavy Bomber (B-17 style) with tapered wings, glass nose, dorsal turret & blurred prop discs. */
export function createHeavyBomberModel(mat: MaterialLibrary): { group: THREE.Group; props: THREE.Mesh[] } {
  const group = new THREE.Group();
  const props: THREE.Mesh[] = [];

  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.4, 15.6, 14), mat.oliveSteel);
  fuse.rotation.x = Math.PI / 2;
  group.add(fuse);

  // Translucent glazed nose dome & dorsal turret
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.22, 12, 8), mat.canopyGlassMat);
  nose.scale.set(1, 0.9, 1.55);
  nose.position.z = 7.6;
  group.add(nose);
  const dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 6), mat.canopyGlassMat);
  dorsal.position.set(0, 1.38, 2.2);
  group.add(dorsal);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.14, 4.0, 10), mat.oliveDark);
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -9.6;
  group.add(tail);

  const wShape = new THREE.Shape();
  wShape.moveTo(-14.2, -0.7);
  wShape.lineTo(-1.8, -1.9);
  wShape.lineTo(1.8, -1.9);
  wShape.lineTo(14.2, -0.7);
  wShape.lineTo(14.2, 0.9);
  wShape.lineTo(1.8, 1.9);
  wShape.lineTo(-1.8, 1.9);
  wShape.lineTo(-14.2, 0.9);
  wShape.closePath();
  const wGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.4, bevelEnabled: false });
  wGeo.rotateX(Math.PI / 2);
  const wing = new THREE.Mesh(wGeo, mat.oliveSteel);
  wing.position.set(0, 0.28, 0.9);
  group.add(wing);

  for (const sx of [-13.4, 13.4]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.44, 1.8), mat.wingYellow);
    tip.position.set(sx, 0.1, 0.8);
    group.add(tip);
  }
  for (const sx of [-6.0, 6.0]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.46, 3.0), mat.allyStar);
    stripe.position.set(sx, 0.1, 0.85);
    group.add(stripe);
  }

  for (const ex of [-8.4, -4.2, 4.2, 8.4]) {
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 3.2, 10), mat.oliveDark);
    nac.rotation.x = Math.PI / 2;
    nac.position.set(ex, -0.05, 2.3);
    group.add(nac);
    const pr = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 0.08), mat.brass);
    pr.position.set(ex, -0.05, 3.98);
    group.add(pr);
    props.push(pr);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.38, 14), mat.propDiscMat);
    disc.position.set(ex, -0.05, 4.02);
    group.add(disc);
  }

  const tailH = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.26, 2.15), mat.wingYellow);
  tailH.position.set(0, 0.4, -8.0);
  group.add(tailH);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.3, 3.2), mat.wingYellow);
  fin.position.set(0, 2.25, -7.8);
  group.add(fin);

  setShadow(group, true, false);
  return { group, props };
}

export type DestructibleKind =
  | 'church'
  | 'shed'
  | 'cottage'
  | 'revetment'
  | 'wall'
  | 'hay'
  | 'pole'
  | 'hedgehog'
  | 'sandbag';

export interface DestructibleStructure {
  kind: DestructibleKind;
  obj: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  radius: number;
  w: number;
  d: number;
  hp: number;
  maxHp: number;
  stage: 'intact' | 'spireLost' | 'collapsing' | 'destroyed';
  collapseT: number;
  shakeTimer: number;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  tiltDirX: number;
  tiltDirZ: number;
  ruinGroup?: THREE.Group;
}

export interface InstancedForest {
  points: Array<{ x: number; z: number; scale: number; tint: THREE.Color }>;
  trunks: THREE.InstancedMesh;
  crowns: THREE.InstancedMesh[];
  alive: Uint8Array;
}

export interface EnvironmentPropsResult {
  objects: THREE.Object3D[];
  structures: DestructibleStructure[];
  pineForest: InstancedForest;
  leafForest: InstancedForest;
}

const _rubbleStoneGeo = new THREE.DodecahedronGeometry(0.65, 0);
const _rubbleBeamGeo = new THREE.BoxGeometry(0.32, 0.24, 3.8);
const _rubbleTileGeo = new THREE.BoxGeometry(0.85, 0.14, 0.65);

/** Create a tailored charred rubble ruin pile matching the destroyed structure type. */
export function createStructureRubble(mat: MaterialLibrary, kind: DestructibleKind, w: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const isBig = kind === 'church' || kind === 'shed' || kind === 'cottage';

  if (kind === 'hay') {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(_rubbleStoneGeo, mat.hayGold);
      const ang = (i / 6) * Math.PI * 2;
      m.position.set(Math.cos(ang) * 0.7, 0.16, Math.sin(ang) * 0.7);
      m.scale.set(0.85, 0.28, 0.75);
      g.add(m);
    }
    const ash = new THREE.Mesh(_rubbleStoneGeo, mat.burntHull);
    ash.scale.set(1.6, 0.16, 1.6);
    ash.position.y = 0.08;
    g.add(ash);
    setShadow(g, false, true);
    return g;
  }

  if (kind === 'pole') {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.2, 6), mat.wood);
    stump.position.y = 0.55;
    stump.rotation.z = 0.16;
    g.add(stump);
    const fallen = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 6), mat.wood);
    fallen.rotation.z = Math.PI / 2 - 0.08;
    fallen.position.set(2.4, 0.22, 0.6);
    fallen.rotation.y = 0.35;
    g.add(fallen);
    setShadow(g, true, true);
    return g;
  }

  if (kind === 'sandbag') {
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(_sandbagGeo, mat.sandbag);
      m.position.set((i - 1.5) * 0.45, 0.12, ((i % 2) - 0.5) * 0.45);
      m.rotation.set(0.1, i * 1.1, 0.12);
      m.scale.set(0.95, 0.52, 0.85);
      g.add(m);
    }
    setShadow(g, false, true);
    return g;
  }

  if (kind === 'hedgehog') {
    const iron = new THREE.Mesh(_rubbleBeamGeo, mat.burntHull);
    iron.position.set(0, 0.22, 0);
    iron.rotation.set(0.08, 0.8, 0.04);
    iron.scale.set(0.7, 0.7, 0.62);
    g.add(iron);
    setShadow(g, true, true);
    return g;
  }

  // Masonry / building / wall / revetment rubble mound
  const chunks = kind === 'church' ? 22 : isBig ? 14 : 7;
  const spanX = Math.max(1.8, w * 0.55);
  const spanZ = Math.max(1.2, d * 0.55);
  for (let i = 0; i < chunks; i++) {
    const a = (i * 2.3999) % (Math.PI * 2);
    const dist = Math.sqrt((i + 0.5) / chunks);
    const m = new THREE.Mesh(
      _rubbleStoneGeo,
      i % 4 === 0 ? mat.burntHull : kind === 'church' ? mat.gothicStone : mat.stoneWarm
    );
    m.position.set(Math.cos(a) * spanX * dist, 0.22 + (1 - dist) * (isBig ? 1.15 : 0.42), Math.sin(a) * spanZ * dist);
    m.rotation.set(i * 0.7, i * 1.3, i * 0.5);
    const sc = isBig ? 0.75 + (i % 4) * 0.36 : 0.52 + (i % 3) * 0.25;
    m.scale.set(sc * 1.15, sc * 0.68, sc);
    g.add(m);
  }

  if (isBig) {
    const roofMat = kind === 'cottage' ? mat.terracotta : mat.shingleRoof;
    const beamCount = kind === 'church' ? 8 : 5;
    for (let i = 0; i < beamCount; i++) {
      const beam = new THREE.Mesh(_rubbleBeamGeo, mat.burntHull);
      const a = (i / beamCount) * Math.PI * 2;
      beam.position.set(Math.cos(a) * spanX * 0.55, 0.72 + (i % 2) * 0.35, Math.sin(a) * spanZ * 0.55);
      beam.rotation.set(0.32 + (i % 3) * 0.14, a + 0.4, 0.2);
      beam.scale.setScalar(kind === 'church' ? 1.35 : 0.95);
      g.add(beam);
    }
    for (let i = 0; i < 6; i++) {
      const tile = new THREE.Mesh(_rubbleTileGeo, roofMat);
      tile.position.set(((i % 3) - 1) * spanX * 0.45, 0.35 + (i % 2) * 0.3, (i < 3 ? -1 : 1) * spanZ * 0.45);
      tile.rotation.set(0.28, i * 0.9, -0.2);
      g.add(tile);
    }
  }

  setShadow(g, true, true);
  return g;
}

/** Populate Gothic church, cottages, sawmill sheds, pillboxes, alpha-cutout forests, lush blade grass, wheat & wildflowers. */
export function populateEnvironmentProps(scene: THREE.Scene, mat: MaterialLibrary): EnvironmentPropsResult {
  const created: THREE.Object3D[] = [];
  const structures: DestructibleStructure[] = [];
  let seed = 88421;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const registerStruct = (
    kind: DestructibleKind,
    obj: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    w: number,
    d: number,
    hp: number
  ) => {
    structures.push({
      kind,
      obj,
      x,
      y,
      z,
      radius,
      w,
      d,
      hp,
      maxHp: hp,
      stage: 'intact',
      collapseT: 0,
      shakeTimer: 0,
      baseRotX: obj.rotation.x,
      baseRotY: obj.rotation.y,
      baseRotZ: obj.rotation.z,
      tiltDirX: rand() > 0.5 ? 1 : -1,
      tiltDirZ: rand() > 0.5 ? 1 : -1,
    });
  };

  // 1. Gothic Stone Cathedral landmark (two-stage destructible: spire collapses first, then nave roofs!)
  const church = createVillageChurch(mat);
  const cx = -23;
  const cz = 4.5;
  const cy = groundHeightAt(cx, cz);
  church.position.set(cx, cy, cz);
  church.rotation.y = 0.2;
  scene.add(church);
  created.push(church);
  registerStruct('church', church, cx, cy, cz, 9.5, 14.5, 13.8, 520);

  // 2. Weathered sawmill timber sheds
  const shedSpecs: Array<[number, number, number, number, number, number]> = [
    [16.5, -1.5, 8.6, 5.8, 4.0, -0.26],
    [34.5, -2.5, 9.6, 6.4, 4.4, -0.1],
    [-35, -8.5, 7.6, 5.2, 3.6, 0.35],
  ];
  for (const [bx, bz, w, d, h, ry] of shedSpecs) {
    const shed = createTimberShed(mat, w, d, h);
    const by = groundHeightAt(bx, bz);
    shed.position.set(bx, by, bz);
    shed.rotation.y = ry;
    scene.add(shed);
    created.push(shed);
    registerStruct('shed', shed, bx, by, bz, Math.max(w, d) * 0.58, w, d, 210);
  }

  // European half-timbered cottages
  const villageSpecs: Array<[number, number, number, number, number, number]> = [
    [-15.5, -7.2, 7.4, 5.0, 3.8, 0.14],
    [22.5, -10.5, 6.8, 5.0, 3.4, 0.28],
  ];
  for (const [bx, bz, w, d, h, ry] of villageSpecs) {
    const house = createVillageCottage(mat, w, d, h);
    const by = groundHeightAt(bx, bz);
    house.position.set(bx, by, bz);
    house.rotation.y = ry;
    scene.add(house);
    created.push(house);
    registerStruct('cottage', house, bx, by, bz, Math.max(w, d) * 0.58, w, d, 260);
  }

  // 3. Flanking concrete pillboxes (heavily reinforced cover)
  for (const [px, pz, ry] of PILLBOX_SLOTS) {
    const pb = createConcretePillbox(mat);
    pb.position.set(px, groundHeightAt(px, pz) - 0.15, pz);
    pb.rotation.y = ry;
    scene.add(pb);
    created.push(pb);
  }

  // 4. Timber-and-sandbag tank hull-down revetments
  for (const [rx, rz, ry] of [
    [-14, 18.2, 0.14],
    [13.5, 18.8, -0.16],
    [-6, -0.8, 0.06],
    [7.5, -1.2, -0.08],
  ]) {
    const rev = createTankRevetment(mat);
    const ryG = groundHeightAt(rx, rz) - 0.1;
    rev.position.set(rx, ryG, rz);
    rev.rotation.y = ry;
    scene.add(rev);
    created.push(rev);
    registerStruct('revetment', rev, rx, ryG, rz, 3.4, 5.8, 3.0, 175);
  }

  // Hay bales in golden wheat pastures
  const baleGeo = new THREE.CylinderGeometry(0.92, 0.92, 1.35, 10);
  baleGeo.rotateZ(Math.PI / 2);
  for (const [hx, hz] of [
    [26, 6], [28.5, 7.2], [38, 9], [-28, -36], [-32, -39], [-42, -34],
  ]) {
    const bale = new THREE.Mesh(baleGeo, mat.hayGold);
    const hy = groundHeightAt(hx, hz) + 0.72;
    bale.position.set(hx, hy, hz);
    bale.rotation.y = rand() * Math.PI;
    bale.castShadow = true;
    bale.receiveShadow = true;
    scene.add(bale);
    created.push(bale);
    registerStruct('hay', bale, hx, hy - 0.72, hz, 1.5, 2.0, 2.0, 55);
  }

  // Low stone bocage field walls
  const wallGeo = new THREE.BoxGeometry(8.5, 1.15, 0.72);
  for (const [wx, wz, ry] of [
    [-19, 13.5, 0.08], [-32, 8.5, 0.05], [20, 12.5, -0.06], [33, 4.0, 0.0],
  ]) {
    const wall = new THREE.Mesh(wallGeo, mat.stoneWarm);
    const wy = groundHeightAt(wx, wz) + 0.45;
    wall.position.set(wx, wy, wz);
    wall.rotation.y = ry;
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    created.push(wall);
    registerStruct('wall', wall, wx, wy - 0.45, wz, 4.2, 8.5, 1.2, 140);
  }

  // 5. Telegraph poles & sagging wires
  const poleCoords: THREE.Vector3[] = [];
  for (let z = -66; z <= 28; z += 18) {
    const px = roadCenterAt(z) + roadHalfWidthAt(z) + 2.8;
    const py = groundHeightAt(px, z);
    const pole = new THREE.Group();
    pole.position.set(px, py, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.4, 6), mat.wood);
    post.position.y = 3.2;
    pole.add(post);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), mat.wood);
    bar.position.y = 5.8;
    pole.add(bar);
    setShadow(pole, true, false);
    scene.add(pole);
    created.push(pole);
    poleCoords.push(new THREE.Vector3(px, py + 5.8, z));
    registerStruct('pole', pole, px, py, z, 1.4, 1.6, 1.6, 65);
  }
  for (let i = 0; i < poleCoords.length - 1; i++) {
    const a = poleCoords[i];
    const b = poleCoords[i + 1];
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.y -= Math.sin(t * Math.PI) * 0.85;
      pts.push(p);
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat.wireMat);
    scene.add(line);
    created.push(line);
  }

  // 6. Rich Alpha-Cutout Mixed Conifer & Broadleaf Forests (all trees destructible!)
  const pinePts: Array<{ x: number; z: number; scale: number; tint: THREE.Color }> = [];
  const leafPts: Array<{ x: number; z: number; scale: number; tint: THREE.Color }> = [];
  for (let i = 0; i < 1100 && (pinePts.length < 230 || leafPts.length < 115); i++) {
    const x = (rand() - 0.5) * 290;
    const z = (rand() - 0.5) * 260 - 14;
    if (Math.abs(x) < 44 && z > -16 && z < 16) continue;
    if (Math.abs(x) < 28 && z > -58 && z < 50) continue;
    if (Math.abs(x - roadCenterAt(z)) < roadHalfWidthAt(z) + 6.8) continue;
    if (Math.abs(z - riverCenterZ(x)) < 8.0) continue;
    if (Math.abs(z - TRENCH_Z) < 6.5 && Math.abs(x) < 38) continue;
    if (z > 28 && z < 56 && Math.abs(x) < 38) continue;
    if (x < -12 && x > -56 && z > -58 && z < -28) continue;
    if (x > 12 && x < 54 && z > -14 && z < 16) continue;

    const shade = 0.72 + rand() * 0.42;
    if (rand() < 0.66 && pinePts.length < 230) {
      pinePts.push({
        x, z,
        scale: 0.9 + rand() * 0.85,
        tint: new THREE.Color().setRGB(0.75 * shade, 0.92 * shade, 0.72 * shade),
      });
    } else if (leafPts.length < 115) {
      const autumn = rand();
      leafPts.push({
        x, z,
        scale: 0.9 + rand() * 0.72,
        tint: new THREE.Color().setRGB((0.86 + autumn * 0.25) * shade, (0.94 + autumn * 0.04) * shade, 0.72 * shade),
      });
    }
  }

  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 4.4, 7);
  const tier1Geo = buildPineBoughTierGeo(2.85, 3.1);
  const tier2Geo = buildPineBoughTierGeo(2.25, 2.8);
  const tier3Geo = buildPineBoughTierGeo(1.55, 2.4);
  const pCount = pinePts.length;
  const pTrunks = new THREE.InstancedMesh(trunkGeo, mat.trunk, pCount);
  const tier1 = new THREE.InstancedMesh(tier1Geo, mat.pineCardMat, pCount);
  const tier2 = new THREE.InstancedMesh(tier2Geo, mat.pineCardMat, pCount);
  const tier3 = new THREE.InstancedMesh(tier3Geo, mat.pineCardMat, pCount);
  [pTrunks, tier1, tier2, tier3].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = m !== pTrunks;
  });
  for (let i = 0; i < pCount; i++) {
    const p = pinePts[i];
    const y = groundHeightAt(p.x, p.z);
    const ry = rand() * Math.PI * 2;
    const s = p.scale;
    dummy.position.set(p.x, y + 2.0 * s, p.z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(i, dummy.matrix);
    for (const [mesh, hOff, aOff] of [[tier1, 3.3, 0], [tier2, 5.4, 0.7], [tier3, 7.3, 1.4]] as Array<[THREE.InstancedMesh, number, number]>) {
      dummy.position.set(p.x, y + hOff * s, p.z);
      dummy.rotation.set((rand() - 0.5) * 0.08, ry + aOff, (rand() - 0.5) * 0.08);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, p.tint);
    }
  }
  [pTrunks, tier1, tier2, tier3].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    scene.add(m);
    created.push(m);
  });

  const lCount = leafPts.length;
  const lTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.38, 4.2, 7), mat.trunk, lCount);
  const canopyGeo = buildLeafCanopyGeo(2.85);
  const crowns = new THREE.InstancedMesh(canopyGeo, mat.leafCardMat, lCount);
  lTrunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;
  for (let i = 0; i < lCount; i++) {
    const p = leafPts[i];
    const y = groundHeightAt(p.x, p.z);
    const s = p.scale;
    dummy.position.set(p.x, y + 1.9 * s, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    lTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, y + 5.1 * s, p.z);
    dummy.scale.set(s * (0.95 + rand() * 0.32), s * (0.85 + rand() * 0.25), s * (0.95 + rand() * 0.32));
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, p.tint);
  }
  [lTrunks, crowns].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    scene.add(m);
    created.push(m);
  });

  // Fallen mossy logs near forest margins
  const fallenLogGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.4, 7);
  fallenLogGeo.rotateZ(Math.PI / 2);
  for (const [lx, lz, ry] of [[-46, 18, 0.4], [44, 15, -0.6], [-52, -16, 1.1], [48, -22, 0.2], [32, 26, -0.35]]) {
    const fl = new THREE.Mesh(fallenLogGeo, mat.timberLog);
    fl.position.set(lx, groundHeightAt(lx, lz) + 0.18, lz);
    fl.rotation.y = ry;
    fl.castShadow = true;
    fl.receiveShadow = true;
    scene.add(fl);
    created.push(fl);
  }

  // 7. Dense Alpha-Cutout Meadow Grass Blades (~3,200 multi-plane clumps)
  const grassCardGeo = buildCrossedCardGeo(1.75, 1.15, 3);
  const maxGrass = 3200;
  const grassMesh = new THREE.InstancedMesh(grassCardGeo, mat.grassCardMat, maxGrass);
  grassMesh.receiveShadow = true;
  let gPlaced = 0;
  const gCol = new THREE.Color();
  for (let i = 0; i < 6500 && gPlaced < maxGrass; i++) {
    const x = (rand() - 0.5) * 185;
    const z = (rand() - 0.5) * 165 - 6;
    if (Math.abs(x - roadCenterAt(z)) < roadHalfWidthAt(z) + 1.8) continue;
    if (Math.abs(z - riverCenterZ(x)) < 5.6) continue;
    if (z > 31 && z < 50 && Math.abs(x) < 28) continue;
    if (Math.abs(x - roadCenterAt(z)) < 11.5 && z > -8 && z < 6) continue;
    const gy = groundHeightAt(x, z);
    if (gy < 0.28 || gy > 18.5) continue;

    // Golden dry wheat patches in western & eastern fields
    const isWheat = (x < -14 && x > -56 && z > -54 && z < -30) || (x > 16 && x < 54 && z > -10 && z < 14);
    const s = isWheat ? 0.95 + rand() * 0.55 : 0.65 + rand() * 0.85;
    const dry = rand();
    if (isWheat) {
      gCol.setRGB(0.95 + dry * 0.08, 0.82 + dry * 0.08, 0.42 + dry * 0.08);
    } else {
      gCol.setRGB(0.68 + dry * 0.28, 0.78 + dry * 0.2, 0.52 + dry * 0.16);
    }
    dummy.position.set(x, gy - 0.06, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s * (isWheat ? 1.1 : 1.0), s * (isWheat ? 1.25 : 0.92), s * (isWheat ? 1.1 : 1.0));
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gPlaced, dummy.matrix);
    grassMesh.setColorAt(gPlaced, gCol);
    gPlaced++;
  }
  grassMesh.count = gPlaced;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  scene.add(grassMesh);
  created.push(grassMesh);

  // Tall riverbank reeds lining both sides of the river
  const reedGeo = buildCrossedCardGeo(1.4, 2.25, 2);
  const maxReeds = 220;
  const reeds = new THREE.InstancedMesh(reedGeo, mat.reedMat, maxReeds);
  let reedPlaced = 0;
  for (let i = 0; i < 600 && reedPlaced < maxReeds; i++) {
    const x = (rand() - 0.5) * 180;
    if (Math.abs(x - roadCenterAt(-18)) < 7.8) continue;
    const side = rand() > 0.5 ? 1 : -1;
    const z = riverCenterZ(x) + side * (5.6 + rand() * 2.2);
    const s = 0.8 + rand() * 0.55;
    dummy.position.set(x, groundHeightAt(x, z) - 0.12, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    reeds.setMatrixAt(reedPlaced++, dummy.matrix);
  }
  reeds.count = reedPlaced;
  reeds.instanceMatrix.needsUpdate = true;
  reeds.computeBoundingSphere();
  scene.add(reeds);
  created.push(reeds);

  // Wildflowers (white chamomile, red poppy, gold buttercup)
  const flGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const flowerSpecs: Array<[THREE.MeshStandardMaterial, number]> = [
    [mat.flowerWhite, 85],
    [mat.flowerRed, 48],
    [mat.flowerGold, 55],
  ];
  for (const [fMat, count] of flowerSpecs) {
    const flowers = new THREE.InstancedMesh(flGeo, fMat, count);
    let fIdx = 0;
    for (let i = 0; i < count * 3 && fIdx < count; i++) {
      const x = (rand() - 0.5) * 118;
      const z = (rand() - 0.5) * 96 + 6;
      if (Math.abs(x - roadCenterAt(z)) < roadHalfWidthAt(z) + 2.4) continue;
      if (Math.abs(z - riverCenterZ(x)) < 6.0) continue;
      dummy.position.set(x, groundHeightAt(x, z) + 0.34, z);
      dummy.scale.setScalar(0.7 + rand() * 0.72);
      dummy.updateMatrix();
      flowers.setMatrixAt(fIdx++, dummy.matrix);
    }
    flowers.count = fIdx;
    flowers.instanceMatrix.needsUpdate = true;
    flowers.computeBoundingSphere();
    scene.add(flowers);
    created.push(flowers);
  }

  // 8. Mossy limestone boulders
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rocks = new THREE.InstancedMesh(rockGeo, mat.rock, 108);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  let rPlaced = 0;
  for (let i = 0; i < 240 && rPlaced < 108; i++) {
    const x = (rand() - 0.5) * 215;
    const z = (rand() - 0.5) * 185 - 8;
    if (Math.abs(x - roadCenterAt(z)) < roadHalfWidthAt(z) + 4.4) continue;
    if (z > 30 && z < 50 && Math.abs(x) < 30) continue;
    const sx = 0.9 + rand() * 1.8;
    const sy = 0.52 + rand() * 1.15;
    const sz = 0.9 + rand() * 1.8;
    dummy.position.set(x, groundHeightAt(x, z) + sy * 0.2, z);
    dummy.rotation.set(rand() * 0.7, rand() * Math.PI * 2, rand() * 0.7);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rocks.setMatrixAt(rPlaced++, dummy.matrix);
  }
  rocks.count = rPlaced;
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);
  created.push(rocks);

  // 9. Timber-braced trench sandbag breastwork (grouped in destructible segments) & Czech hedgehogs
  for (let x = -28; x <= 28; x += 2.5) {
    if (Math.abs(x) < 4.5) continue;
    const seg = new THREE.Group();
    const sy = groundHeightAt(x, TRENCH_Z - 1.2);
    seg.position.set(x, sy, TRENCH_Z - 1.2);
    for (const dx of [-0.62, 0.62]) {
      for (let t = 0; t < 3; t++) {
        const b = new THREE.Mesh(_sandbagGeo, mat.sandbag);
        b.position.set(dx + (t === 1 ? 0.35 : 0), 0.16 + t * 0.28, 0);
        b.castShadow = true;
        b.receiveShadow = true;
        seg.add(b);
      }
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 6), mat.timberLog);
    post.position.set(0, 0.55, 0.65);
    post.castShadow = true;
    seg.add(post);
    scene.add(seg);
    created.push(seg);
    registerStruct('sandbag', seg, x, sy, TRENCH_Z - 1.2, 2.0, 2.6, 1.2, 110);
  }
  for (const hx of [-24, -16, -9.5, 9.5, 16, 24]) {
    const hh = createCzechHedgehog(mat);
    const hz = TRENCH_Z - 6.8;
    const hy = groundHeightAt(hx, hz);
    hh.position.set(hx, hy, hz);
    hh.rotation.y = hx * 0.35;
    scene.add(hh);
    created.push(hh);
    registerStruct('hedgehog', hh, hx, hy, hz, 1.8, 2.2, 2.2, 240);
  }

  return {
    objects: created,
    structures,
    pineForest: {
      points: pinePts,
      trunks: pTrunks,
      crowns: [tier1, tier2, tier3],
      alive: new Uint8Array(pCount).fill(1),
    },
    leafForest: {
      points: leafPts,
      trunks: lTrunks,
      crowns: [crowns],
      alive: new Uint8Array(lCount).fill(1),
    },
  };
}
