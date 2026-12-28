import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import {
  BUNKER_POS,
  buildTerrainGeometry,
  groundHeightAt,
  groundNormalAt,
  HOWITZER_SLOTS,
  MG_NEST_SLOTS,
  riverCenterZ,
  roadCenterAt,
  SECTOR_DEFS,
  TRENCH_Z,
} from './terrain';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  type BunkerRig,
  createAttackPlaneModel,
  createCommandBunker,
  createHalfTrackModel,
  createHeavyBomberModel,
  createHowitzerEmplacement,
  createInfantryModel,
  createMaterialLibrary,
  createMGNest,
  createRiverBridge,
  createRocketTruckModel,
  createSectorFlagRig,
  createStructureRubble,
  createTankModel,
  type DestructibleStructure,
  type HowitzerRig,
  type InstancedForest,
  type MaterialLibrary,
  type MGNestRig,
  populateEnvironmentProps,
  type SectorFlagRig,
} from './models';
import {
  applyGrassShader,
  applyTerrainEnhancement,
  applyWindSway,
  ColorGradingShader,
  createGodRays,
  createOutdoorEnvironment,
  createRiverWater,
  createSkyDome,
  type GodRaysRig,
  type RiverWaterRig,
  type SkyDomeRig,
  SUN_DIR,
} from './shaders';
import { SoundEngine } from './audio';
import {
  AIRSTRIKE_POINTS_NEEDED,
  type BattleStats,
  type CameraMode,
  type EnemyType,
  type FloatingCallout,
  type GamePhase,
  getWaveDef,
  HOLD_DURATION_SECONDS,
  type HoldState,
  type HudSnapshot,
  type MinimapBlip,
  type SectorState,
  SHELL_DEFS,
  type ShellId,
  SUPPORT_DEFS,
  type SupportId,
  type WaveSpawnGroup,
} from './types';

// Pre-allocated scratch math helpers (zero GC churn)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _proj = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _yawQuat = new THREE.Quaternion();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

const STORAGE_KEY = 'iron_ridge_bk3_v2';
const FOG_COLOR_HEX = 0xcfc7b4;
const FOG_DENSITY = 0.0033;

interface SavedRecord {
  bestScore: number;
  bestWave: number;
}

function loadRecord(): SavedRecord {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestScore: 0, bestWave: 0 };
    const parsed = JSON.parse(raw) as Partial<SavedRecord>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 0,
    };
  } catch {
    return { bestScore: 0, bestWave: 0 };
  }
}

function saveRecord(rec: SavedRecord): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
  } catch {
    // ignore
  }
}

interface CombatUnit {
  id: number;
  side: 'enemy' | 'ally';
  type: EnemyType | 'allyInfantry' | 'allyTank' | 'allyKatyusha';
  mesh: THREE.Group;
  turret?: THREE.Group;
  muzzle?: THREE.Object3D;
  hpBarBg?: THREE.Mesh;
  hpBarFill?: THREE.Mesh;
  hp: number;
  maxHp: number;
  speed: number;
  armor: number;
  reward: number;
  scoreValue: number;
  pos: THREE.Vector3;
  goalX: number;
  goalZ: number;
  attackRange: number;
  fireCooldown: number;
  fireInterval: number;
  damage: number;
  walkPhase: number;
  hitFlash: number;
  radius: number;
  yaw: number;
}

interface WreckEntity {
  mesh: THREE.Group;
  age: number;
  life: number;
  smokeTimer: number;
}

interface AirstrikePlane {
  group: THREE.Group;
  props: THREE.Mesh[];
  start: THREE.Vector3;
  end: THREE.Vector3;
  target: THREE.Vector3;
  elapsed: number;
  duration: number;
  bombsDropped: number;
  totalBombs: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  glowSprite?: THREE.Sprite;
  shellId: ShellId;
  start: THREE.Vector3;
  end: THREE.Vector3;
  arcHeight: number;
  elapsed: number;
  duration: number;
  side: 'ally' | 'enemy';
  directDamage: number;
  trailTimer: number;
  splitDone: boolean;
  isSubmunition: boolean;
  isBomb: boolean;
  parentShotTracked?: number;
}

interface SpriteParticle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  rotSpeed: number;
  gravity: number;
  baseOpacity: number;
  drag: number;
  startColor?: THREE.Color;
  endColor?: THREE.Color;
}

interface DebrisEntity {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  life: number;
}

interface ShockwaveEntity {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
  maxRadius: number;
}

interface TracerEntity {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  age: number;
  life: number;
}

interface WorldCallout {
  id: number;
  text: string;
  color: string;
  pos: THREE.Vector3;
  age: number;
  life: number;
}

interface ActiveSpawnQueue {
  type: EnemyType;
  remaining: number;
  timer: number;
  interval: number;
  laneSpread: number;
}

export class ArtilleryEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private colorGradePass: ShaderPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private materials!: MaterialLibrary;
  private envTex!: THREE.Texture;
  private skyDome!: SkyDomeRig;
  private waterRig!: RiverWaterRig;
  private godRays!: GodRaysRig;
  private sunLight!: THREE.DirectionalLight;
  private motePoints!: THREE.Points;
  private moteBasePositions!: Float32Array;
  private riverMistPoints!: THREE.Points;
  private riverMistBase!: Float32Array;
  private ashPoints!: THREE.Points;
  private ashBase!: Float32Array;
  private unitDustTimer = 0;
  private windTime = { value: 0 };
  private sound = new SoundEngine();

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsedClock = 0;
  private hudEmitTimer = 0;
  private contextLost = false;

  // World references
  private terrainMesh!: THREE.Mesh;
  private baseTerrainY!: Float32Array;
  private howitzers: HowitzerRig[] = [];
  private bunker!: BunkerRig;
  private mgNests: Array<{ rig: MGNestRig; cooldown: number; active: boolean }> = [];
  private sectorRigs: SectorFlagRig[] = [];
  private sectors: SectorState[] = [];
  private propObjects: THREE.Object3D[] = [];
  private envObjects: THREE.Object3D[] = [];
  private rubbleObjects: THREE.Object3D[] = [];
  private structures: DestructibleStructure[] = [];
  private pineForest: InstancedForest | null = null;
  private leafForest: InstancedForest | null = null;
  private blastDistortStrength = 0;
  private lastDestructCallout = 0;
  private _treeMat4 = new THREE.Matrix4();
  private _treePos = new THREE.Vector3();
  private _treeQuat = new THREE.Quaternion();
  private _treeScale = new THREE.Vector3();
  private _debrisGeo = new THREE.BoxGeometry(0.45, 0.22, 0.9);
  private craters: THREE.Mesh[] = [];
  private blastLight!: THREE.PointLight;
  private blastLightAge = 1;

  // Targeting visuals
  private reticleGroup!: THREE.Group;
  private reticleMat!: THREE.MeshBasicMaterial;
  private arcLine!: THREE.Line;
  private arcMat!: THREE.LineBasicMaterial;
  private arcPositions!: Float32Array;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(0, 0);
  private aimWorld = new THREE.Vector3(0, groundHeightAt(0, -6), -6);
  private aimValid = false;

  // RTS Camera state
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'front';
  private camYaw = 0;
  private camZoom = 1.0;
  private camPanX = 0;
  private camPanZ = 0;
  private keysHeld = new Set<string>();
  private isOrbitDragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private freeCamDragActive = false;
  private freeCamPos = new THREE.Vector3(24, 24, 48);
  private freeCamYaw = 0;
  private freeCamPitch = -0.35;
  private camShake = 0;
  private camCurrentPos = new THREE.Vector3(24, 34, 58);
  private camCurrentLook = new THREE.Vector3(0, 2, -6);

  // Gameplay state
  private selectedShell: ShellId = 'he';
  private airstrikeTargeting = false;
  private airstrikePoints = 0;
  private funds = 360;
  private bunkerHp = 1200;
  private maxBunkerHp = 1200;
  private wave = 1;
  private waveActive = false;
  private intermissionTimer = 0;
  private reloadTimer = 0;
  private supportTimers: Record<SupportId, number> = { squad: 0, allyTank: 0, allyKatyusha: 0 };
  private holdRemainingSec = HOLD_DURATION_SECONDS;
  private holdState: HoldState = 'holding';
  private reliefArrived = false;
  private reliefFinishTimer = 0;
  private gunLevel = 1;
  private gunRotationIndex = 0;
  private paused = false;
  private speedMultiplier: 1 | 2 = 1;
  private endlessMode = false;
  private incomeTimer = 0;
  private titleSkirmishTimer = 0;
  private nextEntityId = 1;
  private nextCalloutId = 1;
  private hitTracker = new Map<number, boolean>();
  private nextShotTrackId = 1;

  private stats: BattleStats;
  private spawnQueues: ActiveSpawnQueue[] = [];
  private units: CombatUnit[] = [];
  private wrecks: WreckEntity[] = [];
  private planes: AirstrikePlane[] = [];
  private projectiles: ProjectileEntity[] = [];
  private sprites: SpriteParticle[] = [];
  private debris: DebrisEntity[] = [];
  private shockwaves: ShockwaveEntity[] = [];
  private tracers: TracerEntity[] = [];
  private callouts: WorldCallout[] = [];
  private barrageQueue: Array<{ delay: number; target: THREE.Vector3; shellId: ShellId; trackId: number }> = [];

  // Shared geometries
  private shellGeo = new THREE.SphereGeometry(0.28, 8, 6);
  private subGeo = new THREE.SphereGeometry(0.2, 6, 5);
  private bombGeo = new THREE.CapsuleGeometry(0.22, 0.72, 4, 8);
  private casingGeo = new THREE.CylinderGeometry(0.08, 0.085, 0.56, 8);
  private clodGeo = new THREE.DodecahedronGeometry(0.25, 0);
  private ringGeo = new THREE.RingGeometry(0.78, 1.0, 36);
  private craterGeo = new THREE.PlaneGeometry(1, 1);
  private barBgGeo = new THREE.PlaneGeometry(3.0, 0.34);
  private barFillGeo = new THREE.PlaneGeometry(2.86, 0.22);

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    const saved = loadRecord();
    this.stats = {
      kills: 0,
      armorHits: 0,
      shotsFired: 0,
      shotsHit: 0,
      fundsEarned: 0,
      waveReached: 1,
      bestWave: saved.bestWave,
      bestScore: saved.bestScore,
      score: 0,
      alliesDeployed: 0,
      airstrikesCalled: 0,
    };

    this.ringGeo.rotateX(-Math.PI / 2);
    this.craterGeo.rotateX(-Math.PI / 2);
    this.bombGeo.rotateX(Math.PI / 2);

    this.detectSoftwareGl();
    this.initRendererAndScene();
    this.buildWorld();
    this.seedTitleSkirmish();
    this.bindEvents();
    this.emitHud();

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private detectSoftwareGl(): void {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) {
      this.isSoftwareGl = true;
      return;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initRendererAndScene(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.scene = new THREE.Scene();
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.materials = createMaterialLibrary(this.textures);

    applyWindSway(this.materials.foliage, 0.24, 1.35, this.windTime);
    applyWindSway(this.materials.pineCardMat, 0.22, 1.25, this.windTime);
    applyWindSway(this.materials.leafCardMat, 0.28, 1.55, this.windTime);
    applyWindSway(this.materials.grassTuft, 0.18, 2.25, this.windTime);
    applyGrassShader(this.materials.grassCardMat, this.windTime, 0.28);
    applyGrassShader(this.materials.reedMat, this.windTime, 0.42);

    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome.mesh);
    this.scene.fog = new THREE.FogExp2(FOG_COLOR_HEX, FOG_DENSITY);

    this.envTex = createOutdoorEnvironment(this.renderer);
    this.scene.environment = this.envTex;

    this.camera = new THREE.PerspectiveCamera(47, w / h, 0.5, 480);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    // Golden-hour daylight rig (warm key sun + sky/earth hemisphere + subtle cool rim)
    const hemi = new THREE.HemisphereLight(0xbfd5e8, 0x564b34, 0.92);
    hemi.position.set(0, 90, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffecd0, 3.35);
    sun.position.copy(SUN_DIR).multiplyScalar(138);
    sun.target.position.set(0, 2, -6);
    this.scene.add(sun.target);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.width = 4096;
    sun.shadow.mapSize.height = 4096;
    sun.shadow.camera.near = 14;
    sun.shadow.camera.far = 280;
    const d = 82;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.00024;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3.2;
    this.sunLight = sun;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x9fbcd8, 0.68);
    rim.position.set(-64, 38, 56);
    this.scene.add(rim);

    // Volumetric golden-hour crepuscular light rays
    this.godRays = createGodRays();
    this.scene.add(this.godRays.group);

    // Sunlit atmospheric pollen & dust motes drifting across the valley
    const moteCount = this.isSoftwareGl ? 60 : 220;
    const motePositions = new Float32Array(moteCount * 3);
    this.moteBasePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const mx = (Math.random() - 0.5) * 140;
      const my = 2.2 + Math.random() * 26;
      const mz = (Math.random() - 0.5) * 120 - 8;
      motePositions[i * 3] = mx;
      motePositions[i * 3 + 1] = my;
      motePositions[i * 3 + 2] = mz;
      this.moteBasePositions[i * 3] = mx;
      this.moteBasePositions[i * 3 + 1] = my;
      this.moteBasePositions[i * 3 + 2] = mz;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      map: this.textures.moteMap,
      color: 0xffe8b8,
      size: 0.95,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.motePoints = new THREE.Points(moteGeo, moteMat);
    this.motePoints.frustumCulled = false;
    this.scene.add(this.motePoints);

    // Drifting low river valley mist wisps (volumetric atmosphere over the water)
    const mistCount = this.isSoftwareGl ? 24 : 90;
    const mistPositions = new Float32Array(mistCount * 3);
    this.riverMistBase = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const mx = (Math.random() - 0.5) * 230;
      const mz = riverCenterZ(mx) + (Math.random() - 0.5) * 18;
      const my = 0.6 + Math.random() * 2.2;
      mistPositions[i * 3] = mx;
      mistPositions[i * 3 + 1] = my;
      mistPositions[i * 3 + 2] = mz;
      this.riverMistBase[i * 3] = mx;
      this.riverMistBase[i * 3 + 1] = my;
      this.riverMistBase[i * 3 + 2] = mz;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    const mistMat = new THREE.PointsMaterial({
      map: this.textures.mistMap,
      color: 0xeef2ee,
      size: 12.0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.riverMistPoints = new THREE.Points(mistGeo, mistMat);
    this.riverMistPoints.frustumCulled = false;
    this.scene.add(this.riverMistPoints);

    // Rising battlefield embers & warm drifting ash sparks
    const ashCount = this.isSoftwareGl ? 30 : 120;
    const ashPositions = new Float32Array(ashCount * 3);
    this.ashBase = new Float32Array(ashCount * 3);
    for (let i = 0; i < ashCount; i++) {
      const ax = (Math.random() - 0.5) * 130;
      const ay = 2 + Math.random() * 26;
      const az = (Math.random() - 0.5) * 110 - 10;
      ashPositions[i * 3] = ax;
      ashPositions[i * 3 + 1] = ay;
      ashPositions[i * 3 + 2] = az;
      this.ashBase[i * 3] = ax;
      this.ashBase[i * 3 + 1] = ay;
      this.ashBase[i * 3 + 2] = az;
    }
    const ashGeo = new THREE.BufferGeometry();
    ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPositions, 3));
    const ashMat = new THREE.PointsMaterial({
      map: this.textures.sparkSprite,
      color: 0xffa858,
      size: 0.62,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.ashPoints = new THREE.Points(ashGeo, ashMat);
    this.ashPoints.frustumCulled = false;
    this.scene.add(this.ashPoints);

    this.blastLight = new THREE.PointLight(0xffa94d, 0, 56, 1.45);
    this.blastLight.position.set(0, 6, 0);
    this.scene.add(this.blastLight);

    if (!this.isSoftwareGl) {
      const dpr = Math.min(window.devicePixelRatio, 2);
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.24, 0.42, 0.92));
      this.colorGradePass = new ShaderPass(ColorGradingShader);
      this.colorGradePass.uniforms.uResolution.value.set(w * dpr, h * dpr);
      this.composer.addPass(this.colorGradePass);
      this.composer.addPass(new OutputPass());
      this.fxaaPass = new ShaderPass(FXAAShader);
      this.fxaaPass.uniforms.resolution.value.set(1 / Math.max(1, w * dpr), 1 / Math.max(1, h * dpr));
      this.composer.addPass(this.fxaaPass);
    }
  }

  private buildWorld(): void {
    const terrainGeo = buildTerrainGeometry();
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    this.baseTerrainY = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) this.baseTerrainY[i] = posAttr.getY(i);
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.terrainDetail,
      normalMap: this.textures.terrainNormal,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: this.textures.terrainRoughness,
      roughness: 1.0,
      metalness: 0.02,
    });
    applyTerrainEnhancement(terrainMat, this.windTime, this.textures.terrainAo);
    this.terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = false;
    this.scene.add(this.terrainMesh);

    this.waterRig = createRiverWater(FOG_COLOR_HEX, FOG_DENSITY, this.isSoftwareGl);
    this.scene.add(this.waterRig.mesh);

    const bridge = createRiverBridge(this.materials);
    this.scene.add(bridge);
    this.propObjects.push(bridge);

    this.bunker = createCommandBunker(this.materials);
    BUNKER_POS.y = groundHeightAt(BUNKER_POS.x, BUNKER_POS.z);
    this.bunker.group.position.copy(BUNKER_POS);
    this.scene.add(this.bunker.group);

    this.howitzers = HOWITZER_SLOTS.map(([x, z]) => {
      const rig = createHowitzerEmplacement(this.materials);
      rig.group.position.set(x, groundHeightAt(x, z), z);
      this.scene.add(rig.group);
      return rig;
    });

    this.mgNests = MG_NEST_SLOTS.map(([x, z], idx) => {
      const rig = createMGNest(this.materials);
      rig.group.position.set(x, groundHeightAt(x, z), z);
      rig.group.visible = true;
      this.scene.add(rig.group);
      return { rig, cooldown: 0.25 + idx * 0.12, active: true };
    });

    // 3 Strategic Capture Sector Flags (center 'Переправа' is the primary Hold-the-Point objective)
    this.sectors = SECTOR_DEFS.map((s) => ({
      id: s.id,
      name: s.name,
      x: s.x,
      z: s.z,
      owner: s.isPrimary ? 'ally' : 'neutral',
      capture: s.isPrimary ? 1.0 : 0.0,
      isPrimary: s.isPrimary,
    }));
    this.sectorRigs = SECTOR_DEFS.map((s) => {
      const rig = createSectorFlagRig(this.materials, s.isPrimary);
      rig.group.position.set(s.x, groundHeightAt(s.x, s.z), s.z);
      this.scene.add(rig.group);
      return rig;
    });

    this.resetEnvironment();

    // Reticle & trajectory arc
    this.reticleGroup = new THREE.Group();
    const reticleGeo = new THREE.PlaneGeometry(2, 2);
    reticleGeo.rotateX(-Math.PI / 2);
    this.reticleMat = new THREE.MeshBasicMaterial({
      map: this.textures.reticleMap,
      color: 0x6cff98,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const rMesh = new THREE.Mesh(reticleGeo, this.reticleMat);
    rMesh.position.y = 0.25;
    this.reticleGroup.add(rMesh);
    this.reticleGroup.visible = false;
    this.scene.add(this.reticleGroup);

    const segs = 36;
    this.arcPositions = new Float32Array((segs + 1) * 3);
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(this.arcPositions, 3));
    this.arcMat = new THREE.LineBasicMaterial({ color: 0x6cff98, transparent: true, opacity: 0.78 });
    this.arcLine = new THREE.Line(arcGeo, this.arcMat);
    this.arcLine.frustumCulled = false;
    this.arcLine.visible = false;
    this.scene.add(this.arcLine);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  /** Populate an active living battle across the village bridge right on the Title Screen. */
  private seedTitleSkirmish(): void {
    this.clearDynamicEntities();
    this.spawnAlly('allyTank', -6, 6);
    this.spawnAlly('allyTank', 12, 10);
    this.spawnAlly('allyKatyusha', -15, 19);
    for (let i = 0; i < 6; i++) this.spawnAlly('allyInfantry', (i - 2.5) * 6, 8 + (i % 2) * 3);
    this.spawnEnemy('tank', -12, -32);
    this.spawnEnemy('tank', 14, -36);
    this.spawnEnemy('halftrack', 2, -26);
    this.spawnEnemy('rocket', 22, -42);
    for (let i = 0; i < 6; i++) this.spawnEnemy('infantry', (i - 2.5) * 9, -28);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleContextMenu = (e: MouseEvent): void => e.preventDefault();
  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.emitHud();
  };
  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.emitHud();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dpr);
    if (this.composer) this.composer.setSize(w, h);
    if (this.colorGradePass) this.colorGradePass.uniforms.uResolution.value.set(w * dpr, h * dpr);
    if (this.fxaaPass) this.fxaaPass.uniforms.resolution.value.set(1 / Math.max(1, w * dpr), 1 / Math.max(1, h * dpr));
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.cameraMode === 'free' && this.freeCamDragActive) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.freeCamYaw -= dx * 0.0048;
      this.freeCamPitch = THREE.MathUtils.clamp(this.freeCamPitch - dy * 0.0042, -1.42, 1.32);
    } else if (this.isOrbitDragging) {
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.camYaw = THREE.MathUtils.clamp(this.camYaw - dx * 0.0055, -0.88, 0.88);
    }

    if (this.phase === 'playing') this.updateAimRaycast();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing') return;

    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;

    if (this.cameraMode === 'free' && (e.button === 0 || e.button === 1 || e.button === 2)) {
      this.freeCamDragActive = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      return;
    }

    if (e.button === 2 || e.button === 1) {
      this.isOrbitDragging = true;
      this.lastDragX = e.clientX;
      return;
    }

    if (e.button === 0 && !this.paused) {
      this.updateAimRaycast();
      if (this.aimValid) {
        if (this.airstrikeTargeting) {
          this.launchAirstrikeAt(this.aimWorld);
        } else {
          this.tryFireAt(this.aimWorld);
        }
      }
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.cameraMode === 'free' && this.freeCamDragActive && e.button === 0 && !this.paused) {
      const moveDist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      if (moveDist < 6 && this.phase === 'playing') {
        this.updateAimRaycast();
        if (this.aimValid) {
          if (this.airstrikeTargeting) {
            this.launchAirstrikeAt(this.aimWorld);
          } else {
            this.tryFireAt(this.aimWorld);
          }
        }
      }
    }
    this.freeCamDragActive = false;
    this.isOrbitDragging = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    if (this.cameraMode === 'free') {
      _euler.set(this.freeCamPitch, this.freeCamYaw, 0, 'YXZ');
      _camForward.set(0, 0, -1).applyEuler(_euler).normalize();
      this.freeCamPos.addScaledVector(_camForward, -e.deltaY * 0.045);
      this.clampFreeCamPos();
      return;
    }
    this.camZoom = THREE.MathUtils.clamp(this.camZoom + e.deltaY * 0.0006, 0.62, 1.45);
  };

  private clampFreeCamPos(): void {
    this.freeCamPos.x = THREE.MathUtils.clamp(this.freeCamPos.x, -145, 145);
    this.freeCamPos.z = THREE.MathUtils.clamp(this.freeCamPos.z, -145, 145);
    const minY = groundHeightAt(this.freeCamPos.x, this.freeCamPos.z) + 1.4;
    this.freeCamPos.y = THREE.MathUtils.clamp(this.freeCamPos.y, minY, 145);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    this.keysHeld.add(k);
    if (e.repeat) return;

    if (this.phase !== 'playing') {
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        this.startNewGame();
      }
      return;
    }

    if (k === '1') this.selectShell('he');
    else if (k === '2') this.selectShell('ap');
    else if (k === '3') this.selectShell('airburst');
    else if (k === '4') this.selectShell('barrage');
    else if (k === 'q') this.callSupport('squad');
    else if (k === 'e') this.callSupport('allyTank');
    else if (k === 'f') this.callSupport('allyKatyusha');
    else if (k === 'r') this.callAirstrike();
    else if (k === 'escape') {
      this.airstrikeTargeting = false;
      this.emitHud();
    } else if (k === ' ') {
      e.preventDefault();
      this.cycleCameraMode();
    } else if (k === 'p') this.togglePause();
    else if (k === 'm') this.toggleMute();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.key.toLowerCase());
  };

  private updateAimRaycast(): void {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.terrainMesh, false);
    if (hits.length > 0) {
      const p = hits[0].point;
      const valid = p.z < 28 && p.z > -82 && Math.abs(p.x) < 62;
      this.aimValid = valid;
      if (valid) this.aimWorld.copy(p);
    } else {
      this.aimValid = false;
    }
  }

  // --- Public UI API ---

  public startNewGame(): void {
    this.sound.unlock();
    this.sound.playWaveHorn();
    this.clearDynamicEntities();
    this.resetEnvironment();

    this.phase = 'playing';
    this.cameraMode = 'front';
    this.selectedShell = 'he';
    this.airstrikeTargeting = false;
    this.airstrikePoints = 160;
    this.funds = 380;
    this.bunkerHp = 1200;
    this.maxBunkerHp = 1200;
    this.wave = 1;
    this.waveActive = false;
    this.intermissionTimer = 0;
    this.reloadTimer = 0;
    this.supportTimers = { squad: 0, allyTank: 0, allyKatyusha: 0 };
    this.holdRemainingSec = HOLD_DURATION_SECONDS;
    this.holdState = 'holding';
    this.reliefArrived = false;
    this.reliefFinishTimer = 0;
    this.gunLevel = 1;
    this.paused = false;
    this.speedMultiplier = 1;
    this.endlessMode = false;
    this.camYaw = 0;
    this.camZoom = 1.0;
    this.camPanX = 0;
    this.camPanZ = 0;

    this.sectors.forEach((s) => {
      s.owner = s.isPrimary ? 'ally' : 'neutral';
      s.capture = s.isPrimary ? 1.0 : 0.0;
    });

    const saved = loadRecord();
    this.stats = {
      kills: 0,
      armorHits: 0,
      shotsFired: 0,
      shotsHit: 0,
      fundsEarned: 0,
      waveReached: 1,
      bestWave: saved.bestWave,
      bestScore: saved.bestScore,
      score: 0,
      alliesDeployed: 0,
      airstrikesCalled: 0,
    };

    // Deploy an initial combined-arms vanguard holding the crossing
    this.spawnAlly('allyTank', -3, 12, 0, -4);
    this.spawnAlly('allyKatyusha', -12, 20, -9, 13);
    for (let i = 0; i < 4; i++) {
      this.spawnAlly('allyInfantry', -10 + i * 6.5, 13, -4 + i * 3, -3);
    }

    this.beginWave(1);
    this.emitHud();
  }

  public continueEndless(): void {
    if (this.phase !== 'victory') return;
    this.sound.unlock();
    this.sound.playWaveHorn();
    this.endlessMode = true;
    this.phase = 'playing';
    this.funds += 300;
    this.bunkerHp = Math.min(this.maxBunkerHp, this.bunkerHp + 450);
    this.beginWave(this.wave + 1);
    this.emitHud();
  }

  public selectShell(id: ShellId): void {
    this.sound.unlock();
    this.airstrikeTargeting = false;
    this.selectedShell = id;
    this.sound.playClick(id === 'ap' ? 660 : id === 'barrage' ? 420 : 520);
    this.emitHud();
  }

  public callSupport(id: SupportId): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    const def = SUPPORT_DEFS[id];
    if (this.supportTimers[id] > 0 || this.funds < def.cost) {
      this.sound.playClick(190);
      return;
    }

    this.funds -= def.cost;
    this.supportTimers[id] = def.cooldown;
    this.stats.alliesDeployed += id === 'squad' ? 4 : 1;
    this.sound.playClick(680);

    const targetSector = this.pickAlliedGoalSector();
    if (id === 'squad') {
      for (let i = 0; i < 4; i++) {
        this.spawnAlly('allyInfantry', (i - 1.5) * 3.8 + (Math.random() - 0.5) * 2, 30 + (i % 2) * 2, targetSector.x, targetSector.z);
      }
      this.pushCallout('ВЗВОД В НАСТУПЛЕНИИ', '#6cff98', BUNKER_POS.clone().add(new THREE.Vector3(0, 7.5, -6)));
    } else if (id === 'allyTank') {
      this.spawnAlly('allyTank', (Math.random() - 0.5) * 6, 32, targetSector.x, targetSector.z);
      this.pushCallout('ТАНК Т-34 ВЫДВИНУЛСЯ', '#8ad8ff', BUNKER_POS.clone().add(new THREE.Vector3(0, 8, -4)));
    } else {
      this.spawnAlly('allyKatyusha', (Math.random() - 0.5) * 18, 30, (Math.random() - 0.5) * 16, 15);
      this.pushCallout('КАТЮША БМ-13 НА ПОЗИЦИИ', '#ffd068', BUNKER_POS.clone().add(new THREE.Vector3(0, 8.5, -4)));
    }
    this.emitHud();
  }

  /** Trigger points-charged airplane airstrike targeting mode (or cancel if already targeting). */
  public callAirstrike(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (!this.airstrikeTargeting && this.airstrikePoints < AIRSTRIKE_POINTS_NEEDED) {
      this.sound.playClick(190);
      this.pushCallout(`НУЖНО ${AIRSTRIKE_POINTS_NEEDED} ОЧКОВ`, '#ff9e52', BUNKER_POS.clone().add(new THREE.Vector3(0, 8.5, -4)));
      return;
    }
    this.airstrikeTargeting = !this.airstrikeTargeting;
    this.sound.playClick(this.airstrikeTargeting ? 740 : 420);
    this.emitHud();
  }

  /** Launch the twin-plane air raid: invasion-striped fighter-bomber + 4-engine heavy bomber. */
  private launchAirstrikeAt(target: THREE.Vector3, freeFlyover = false): void {
    if (!freeFlyover && this.airstrikePoints < AIRSTRIKE_POINTS_NEEDED) {
      this.airstrikeTargeting = false;
      return;
    }
    if (!freeFlyover) {
      this.airstrikePoints = 0;
      this.airstrikeTargeting = false;
      this.stats.airstrikesCalled += 1;
      this.sound.playWaveHorn();
      this.pushCallout('АВИАУДАР В ВОЗДУХЕ!', '#ffae60', target.clone().add(new THREE.Vector3(0, 9.5, 0)));
    }

    const fighter = createAttackPlaneModel(this.materials);
    const fStart = new THREE.Vector3(-120, 21, target.z + 9);
    const fEnd = new THREE.Vector3(120, 21, target.z - 9);
    fighter.group.position.copy(fStart);
    fighter.group.lookAt(fEnd);
    this.scene.add(fighter.group);
    this.planes.push({
      group: fighter.group,
      props: fighter.props,
      start: fStart,
      end: fEnd,
      target: target.clone(),
      elapsed: 0,
      duration: 2.9,
      bombsDropped: 0,
      totalBombs: freeFlyover ? 0 : 4,
    });

    const bomber = createHeavyBomberModel(this.materials);
    const bStart = new THREE.Vector3(-135, 30, target.z - 7);
    const bEnd = new THREE.Vector3(125, 30, target.z + 5);
    bomber.group.position.copy(bStart);
    bomber.group.lookAt(bEnd);
    this.scene.add(bomber.group);
    this.planes.push({
      group: bomber.group,
      props: bomber.props,
      start: bStart,
      end: bEnd,
      target: target.clone(),
      elapsed: 0,
      duration: 3.7,
      bombsDropped: 0,
      totalBombs: freeFlyover ? 0 : 6,
    });

    if (!freeFlyover) this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.sound.unlock();
    if (mode === 'free' && this.cameraMode !== 'free') {
      // Seed free camera seamlessly from the current camera transform
      this.freeCamPos.copy(this.camCurrentPos);
      _camForward.subVectors(this.camCurrentLook, this.camCurrentPos).normalize();
      this.freeCamYaw = Math.atan2(-_camForward.x, -_camForward.z);
      this.freeCamPitch = Math.asin(THREE.MathUtils.clamp(_camForward.y, -0.96, 0.96));
      this.clampFreeCamPos();
    }
    this.cameraMode = mode;
    this.sound.playClick(480);
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const order: CameraMode[] = ['front', 'battery', 'command', 'free'];
    this.setCameraMode(order[(order.indexOf(this.cameraMode) + 1) % order.length]);
  }

  public togglePause(): void {
    if (this.phase !== 'playing') return;
    this.paused = !this.paused;
    this.sound.playClick(380);
    this.emitHud();
  }

  public toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.sound.playClick(this.speedMultiplier === 2 ? 680 : 480);
    this.emitHud();
  }

  public toggleMute(): void {
    this.sound.unlock();
    this.sound.setMuted(!this.sound.muted);
    this.emitHud();
  }

  public callNextWaveEarly(): void {
    if (this.phase !== 'playing' || this.waveActive) return;
    this.sound.unlock();
    const bonus = Math.round(this.intermissionTimer * 9) + 30;
    this.funds += bonus;
    this.stats.fundsEarned += bonus;
    this.pushCallout(`РАННИЙ ВЫЗОВ +$${bonus}`, '#6cff98', BUNKER_POS.clone().add(new THREE.Vector3(0, 7, -4)));
    this.sound.playWaveHorn();
    this.beginWave(this.wave + 1);
    this.emitHud();
  }

  public repairBunker(): void {
    const cost = this.getRepairCost();
    if (this.phase !== 'playing' || this.funds < cost || this.bunkerHp >= this.maxBunkerHp) return;
    this.sound.unlock();
    this.funds -= cost;
    this.bunkerHp = Math.min(this.maxBunkerHp, this.bunkerHp + 400);
    this.sound.playClick(720);
    this.pushCallout('ШТАБ +400', '#6cff98', BUNKER_POS.clone().add(new THREE.Vector3(0, 8, 0)));
    this.emitHud();
  }

  public upgradeGuns(): void {
    const cost = this.getGunUpgradeCost();
    if (this.phase !== 'playing' || this.gunLevel >= 4 || this.funds < cost) return;
    this.sound.unlock();
    this.funds -= cost;
    this.gunLevel += 1;
    this.sound.playClick(820);
    this.pushCallout(this.gunLevel === 2 ? 'ДВОЙНОЙ ЗАЛП' : `БАТАРЕЯ УР.${this.gunLevel}`, '#f6c960', this.howitzers[0].group.position.clone().add(new THREE.Vector3(13, 7, 0)));
    this.emitHud();
  }

  private getRepairCost(): number {
    return 90;
  }

  private getGunUpgradeCost(): number {
    return 155 + (this.gunLevel - 1) * 115;
  }

  private pickAlliedGoalSector(): SectorState {
    const nonAlly = this.sectors.filter((s) => s.owner !== 'ally');
    if (nonAlly.length > 0) return nonAlly[Math.floor(Math.random() * nonAlly.length)];
    return this.sectors[Math.floor(Math.random() * this.sectors.length)];
  }

  private clearDynamicEntities(): void {
    for (const u of this.units) this.scene.remove(u.mesh);
    this.units = [];
    for (const w of this.wrecks) this.scene.remove(w.mesh);
    this.wrecks = [];
    for (const pl of this.planes) this.scene.remove(pl.group);
    this.planes = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      if (p.glowSprite) {
        this.scene.remove(p.glowSprite);
        (p.glowSprite.material as THREE.Material).dispose();
      }
    }
    this.projectiles = [];
    for (const sp of this.sprites) {
      this.scene.remove(sp.sprite);
      sp.mat.dispose();
    }
    this.sprites = [];
    for (const d of this.debris) {
      this.scene.remove(d.mesh);
      d.mat.dispose();
    }
    this.debris = [];
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      sw.mat.dispose();
    }
    this.shockwaves = [];
    for (const tr of this.tracers) {
      this.scene.remove(tr.line);
      tr.line.geometry.dispose();
      tr.mat.dispose();
    }
    this.tracers = [];
    for (const c of this.craters) {
      this.scene.remove(c);
      (c.material as THREE.Material).dispose();
    }
    this.craters = [];
    this.spawnQueues = [];
    this.barrageQueue = [];
    this.callouts = [];
    this.hitTracker.clear();
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    if (waveNum > this.stats.waveReached) this.stats.waveReached = waveNum;
    const def = getWaveDef(waveNum);
    this.waveActive = true;
    this.intermissionTimer = 0;
    this.spawnQueues = def.groups.map((g: WaveSpawnGroup) => ({
      type: g.type,
      remaining: g.count,
      timer: g.delay,
      interval: g.interval,
      laneSpread: g.laneSpread,
    }));
  }

  private spawnSprite(opts: {
    map: THREE.Texture;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    startScale: number;
    endScale: number;
    baseOpacity: number;
    gravity?: number;
    drag?: number;
    additive?: boolean;
    startColor?: number;
    endColor?: number;
    rotSpeed?: number;
  }): void {
    const startCol = new THREE.Color(opts.startColor ?? 0xffffff);
    const mat = new THREE.SpriteMaterial({
      map: opts.map,
      color: startCol,
      transparent: true,
      opacity: opts.baseOpacity,
      depthWrite: false,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(opts.pos);
    sprite.scale.setScalar(opts.startScale);
    this.scene.add(sprite);
    this.sprites.push({
      sprite,
      mat,
      vel: opts.vel.clone(),
      age: 0,
      life: opts.life,
      startScale: opts.startScale,
      endScale: opts.endScale,
      rotSpeed: opts.rotSpeed ?? (Math.random() - 0.5) * 1.4,
      gravity: opts.gravity ?? 0,
      baseOpacity: opts.baseOpacity,
      drag: opts.drag ?? 0.6,
      startColor: opts.endColor !== undefined ? startCol.clone() : undefined,
      endColor: opts.endColor !== undefined ? new THREE.Color(opts.endColor) : undefined,
    });
  }

  private tryFireAt(target: THREE.Vector3): void {
    const def = SHELL_DEFS[this.selectedShell];
    if (this.reloadTimer > 0) return;
    if (this.funds < def.cost) {
      this.sound.playClick(190);
      this.pushCallout('МАЛО СРЕДСТВ', '#ff685e', target.clone().add(new THREE.Vector3(0, 2.8, 0)));
      return;
    }

    this.funds -= def.cost;
    const reloadFactor = Math.max(0.52, 1 - (this.gunLevel - 1) * 0.14);
    this.reloadTimer = def.reload * reloadFactor;

    const trackId = this.nextShotTrackId++;
    this.hitTracker.set(trackId, false);
    this.stats.shotsFired += 1;

    if (def.id === 'barrage') {
      for (let i = 0; i < def.salvoCount; i++) {
        const spreadX = (i - 2.5) * 5.2 + (Math.random() - 0.5) * 2.4;
        const spreadZ = (Math.random() - 0.5) * 5.2;
        const pt = new THREE.Vector3(THREE.MathUtils.clamp(target.x + spreadX, -56, 56), 0, THREE.MathUtils.clamp(target.z + spreadZ, -78, 25));
        pt.y = groundHeightAt(pt.x, pt.z);
        this.barrageQueue.push({ delay: i * 0.18, target: pt, shellId: 'barrage', trackId });
      }
    } else {
      this.launchShellFromBattery(target, def.id, trackId, 0);
      if (this.gunLevel >= 2 && (def.id === 'he' || def.id === 'ap')) {
        const off = target.clone();
        off.x += (Math.random() - 0.5) * 4.0;
        off.z += (Math.random() - 0.5) * 3.4;
        off.y = groundHeightAt(off.x, off.z);
        this.launchShellFromBattery(off, def.id, trackId, 0.08);
      }
    }
    this.emitHud();
  }

  private launchShellFromBattery(target: THREE.Vector3, shellId: ShellId, trackId: number, extraJitter: number): void {
    const def = SHELL_DEFS[shellId];
    const rig = this.howitzers[this.gunRotationIndex % this.howitzers.length];
    this.gunRotationIndex++;

    const dx = target.x - rig.group.position.x;
    const dz = target.z - rig.group.position.z;
    rig.yawPivot.rotation.y = Math.atan2(-dx, -dz);
    const dist = Math.hypot(dx, dz);
    rig.pitchPivot.rotation.x = shellId === 'ap' ? 0.16 : THREE.MathUtils.clamp(0.28 + dist * 0.004, 0.28, 0.68);
    rig.recoil = 1.0;

    rig.muzzle.updateWorldMatrix(true, false);
    const muzzlePos = rig.muzzle.getWorldPosition(new THREE.Vector3());

    rig.ejectPoint.updateWorldMatrix(true, false);
    const ejectPos = rig.ejectPoint.getWorldPosition(new THREE.Vector3());
    const casingMat = new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.25, metalness: 0.9 });
    const casing = new THREE.Mesh(this.casingGeo, casingMat);
    casing.position.copy(ejectPos);
    this.scene.add(casing);
    this.debris.push({
      mesh: casing,
      mat: casingMat,
      vel: new THREE.Vector3(2.8 + Math.random() * 1.4, 4.4 + Math.random() * 1.6, 2.2 + Math.random() * 1.4),
      rotVel: new THREE.Vector3(8, 5, 11),
      age: 0,
      life: 1.4,
    });

    this.spawnMuzzleBlast(muzzlePos, target);
    this.sound.playCannon(shellId === 'barrage' || shellId === 'ap');
    this.camShake = Math.max(this.camShake, shellId === 'barrage' ? 0.42 : 0.28);

    const end = target.clone();
    end.x += (Math.random() - 0.5) * (0.4 + extraJitter * 8);
    end.y = groundHeightAt(end.x, end.z);

    const duration = Math.max(0.42, muzzlePos.distanceTo(end) / def.flightSpeed);
    if (shellId !== 'ap') this.sound.playWhistle(duration * 0.85);

    const mesh = new THREE.Mesh(this.shellGeo, new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    mesh.position.copy(muzzlePos);
    this.scene.add(mesh);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.glowSprite,
        color: def.hex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glowSprite.scale.setScalar(2.4);
    glowSprite.position.copy(muzzlePos);
    this.scene.add(glowSprite);

    this.projectiles.push({
      mesh,
      glowSprite,
      shellId,
      start: muzzlePos,
      end,
      arcHeight: def.arcHeight + Math.min(10, dist * 0.08),
      elapsed: 0,
      duration,
      side: 'ally',
      directDamage: 0,
      trailTimer: 0,
      splitDone: false,
      isSubmunition: false,
      isBomb: false,
      parentShotTracked: trackId,
    });
  }

  private spawnMuzzleBlast(origin: THREE.Vector3, toward: THREE.Vector3): void {
    const dir = _v1.subVectors(toward, origin).normalize();
    this.spawnSprite({
      map: this.textures.fireSprite,
      pos: origin,
      vel: dir.clone().multiplyScalar(5.5),
      life: 0.16,
      startScale: 2.2,
      endScale: 5.5,
      baseOpacity: 1.0,
      additive: true,
    });
    for (let i = 0; i < 6; i++) {
      this.spawnSprite({
        map: this.textures.smokeSprite,
        pos: origin.clone().addScaledVector(dir, 0.6 + i * 0.4),
        vel: dir.clone().multiplyScalar(3.2 + Math.random() * 6.5).add(new THREE.Vector3((Math.random() - 0.5) * 3.5, 1.4 + Math.random() * 2.2, (Math.random() - 0.5) * 3.5)),
        life: 0.85 + Math.random() * 0.55,
        startScale: 1.2,
        endScale: 5.4 + Math.random() * 1.8,
        baseOpacity: 0.56,
        gravity: -1.3,
        drag: 1.4,
        startColor: 0xf4eee0,
        endColor: 0x7c7972,
      });
    }
    this.blastLight.color.setHex(0xffc970);
    this.blastLight.position.copy(origin);
    this.blastLight.intensity = 28;
    this.blastLightAge = 0;
  }

  private spawnAlly(type: 'allyInfantry' | 'allyTank' | 'allyKatyusha', x: number, z: number, goalX?: number, goalZ?: number): void {
    let mesh: THREE.Group;
    let turret: THREE.Group | undefined;
    let muzzle: THREE.Object3D | undefined;
    let hp = 90;
    let speed = 5.6;
    let attackRange = 24;
    let fireInterval = 1.4;
    let damage = 14;
    let radius = 1.0;
    let armor = 0.85;
    let barY = 4.2;

    if (type === 'allyTank') {
      const rig = createTankModel(this.materials, true);
      mesh = rig.group;
      turret = rig.turret;
      muzzle = rig.muzzle;
      hp = 440;
      speed = 5.1;
      attackRange = 46;
      fireInterval = 2.5;
      damage = 98;
      radius = 3.0;
      armor = 1.8;
    } else if (type === 'allyKatyusha') {
      mesh = createRocketTruckModel(this.materials, true);
      hp = 230;
      speed = 5.4;
      attackRange = 72;
      fireInterval = 5.2;
      damage = 88;
      radius = 2.9;
      armor = 1.15;
      barY = 4.5;
    } else {
      mesh = createInfantryModel(this.materials, true);
    }

    const y = groundHeightAt(x, z);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    let hpBarBg: THREE.Mesh | undefined;
    let hpBarFill: THREE.Mesh | undefined;
    if (type !== 'allyInfantry') {
      hpBarBg = new THREE.Mesh(this.barBgGeo, new THREE.MeshBasicMaterial({ color: 0x0e1310, transparent: true, opacity: 0.82 }));
      hpBarBg.position.set(0, barY, 0);
      hpBarBg.visible = false;
      mesh.add(hpBarBg);
      hpBarFill = new THREE.Mesh(this.barFillGeo, new THREE.MeshBasicMaterial({ color: 0x5ef090 }));
      hpBarFill.position.set(0, 0, 0.02);
      hpBarBg.add(hpBarFill);
    }

    const sec = this.sectors[1];
    this.units.push({
      id: this.nextEntityId++,
      side: 'ally',
      type,
      mesh,
      turret,
      muzzle,
      hpBarBg,
      hpBarFill,
      hp,
      maxHp: hp,
      speed,
      armor,
      reward: 0,
      scoreValue: 0,
      pos: new THREE.Vector3(x, y, z),
      goalX: goalX ?? sec.x + (Math.random() - 0.5) * 14,
      goalZ: goalZ ?? sec.z + (Math.random() - 0.5) * 8,
      attackRange,
      fireCooldown: 0.6 + Math.random() * 0.8,
      fireInterval,
      damage,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      radius,
      yaw: Math.PI,
    });
  }

  private spawnEnemy(type: EnemyType, laneSpreadOrX: number, fixedZ?: number): void {
    const startZ = fixedZ ?? -72 - Math.random() * 14;
    const baseRoadX = roadCenterAt(startZ);
    const startX = fixedZ !== undefined ? laneSpreadOrX : THREE.MathUtils.clamp(baseRoadX + (Math.random() - 0.5) * laneSpreadOrX, -48, 48);
    const startY = groundHeightAt(startX, startZ);

    let mesh: THREE.Group;
    let turret: THREE.Group | undefined;
    let muzzle: THREE.Object3D | undefined;
    let hp = 48;
    let speed = 5.4;
    let armor = 1.0;
    let reward = 18;
    let scoreValue = 55;
    let attackRange = 22;
    let fireInterval = 1.9;
    let damage = 11;
    let radius = 1.0;
    let barY = 3.5;

    if (type === 'infantry') {
      mesh = createInfantryModel(this.materials, false);
      hp = 46 + this.wave * 4;
      speed = 5.2 + Math.random() * 1.1;
      armor = 0.8;
      reward = 18;
      scoreValue = 60;
      attackRange = 20;
      fireInterval = 1.9;
      damage = 10;
    } else if (type === 'halftrack') {
      mesh = createHalfTrackModel(this.materials);
      hp = 175 + this.wave * 18;
      speed = 6.2 + Math.random() * 0.6;
      armor = 1.3;
      reward = 48;
      scoreValue = 165;
      attackRange = 28;
      fireInterval = 2.4;
      damage = 22;
      radius = 2.6;
      barY = 3.8;
    } else if (type === 'tank') {
      const rig = createTankModel(this.materials, false);
      mesh = rig.group;
      turret = rig.turret;
      muzzle = rig.muzzle;
      hp = 350 + this.wave * 35;
      speed = 4.0 + Math.random() * 0.4;
      armor = 2.1;
      reward = 95;
      scoreValue = 340;
      attackRange = 46;
      fireInterval = 3.6;
      damage = 48;
      radius = 3.1;
      barY = 4.3;
    } else {
      mesh = createRocketTruckModel(this.materials);
      hp = 210 + this.wave * 22;
      speed = 4.5;
      armor = 1.25;
      reward = 110;
      scoreValue = 390;
      attackRange = 64;
      fireInterval = 5.4;
      damage = 55;
      radius = 2.9;
      barY = 4.4;
    }

    mesh.position.set(startX, startY, startZ);
    this.scene.add(mesh);

    let hpBarBg: THREE.Mesh | undefined;
    let hpBarFill: THREE.Mesh | undefined;
    if (type !== 'infantry') {
      hpBarBg = new THREE.Mesh(this.barBgGeo, new THREE.MeshBasicMaterial({ color: 0x0e1310, transparent: true, opacity: 0.85 }));
      hpBarBg.position.set(0, barY, 0);
      hpBarBg.visible = false;
      mesh.add(hpBarBg);
      hpBarFill = new THREE.Mesh(this.barFillGeo, new THREE.MeshBasicMaterial({ color: 0xff685e }));
      hpBarFill.position.set(0, 0, 0.02);
      hpBarBg.add(hpBarFill);
    }

    const pickSec = this.sectors[Math.floor(Math.random() * this.sectors.length)];
    this.units.push({
      id: this.nextEntityId++,
      side: 'enemy',
      type,
      mesh,
      turret,
      muzzle,
      hpBarBg,
      hpBarFill,
      hp,
      maxHp: hp,
      speed,
      armor,
      reward,
      scoreValue,
      pos: new THREE.Vector3(startX, startY, startZ),
      goalX: pickSec.x + (Math.random() - 0.5) * 14,
      goalZ: TRENCH_Z - 3,
      attackRange,
      fireCooldown: 1.2 + Math.random() * 1.8,
      fireInterval,
      damage,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      radius,
      yaw: 0,
    });
  }

  private createBurningWreck(u: CombatUnit): void {
    const wreck = u.mesh;
    wreck.traverse((ch) => {
      if ((ch as THREE.Mesh).isMesh) {
        const m = ch as THREE.Mesh;
        if (m === u.hpBarBg || m === u.hpBarFill) {
          m.visible = false;
          return;
        }
        if (!(m.material instanceof THREE.MeshBasicMaterial)) {
          m.material = this.materials.burntHull;
        }
      }
    });
    wreck.rotation.z += (Math.random() - 0.5) * 0.14;
    this.wrecks.push({ mesh: wreck, age: 0, life: 16.0, smokeTimer: 0.05 });
    if (this.wrecks.length > 10) {
      const old = this.wrecks.shift()!;
      this.scene.remove(old.mesh);
    }
  }

  private destroyUnit(u: CombatUnit): void {
    const idx = this.units.indexOf(u);
    if (idx < 0) return;
    this.units.splice(idx, 1);

    const isVehicle = u.type !== 'infantry' && u.type !== 'allyInfantry';
    this.spawnExplosionVfx(u.pos, isVehicle ? 5.6 : 2.1, 0xff9438);

    if (isVehicle) {
      this.createBurningWreck(u);
    } else {
      this.scene.remove(u.mesh);
    }

    if (u.side === 'enemy' && this.phase === 'playing') {
      this.funds += u.reward;
      this.stats.fundsEarned += u.reward;
      this.stats.kills += 1;
      this.stats.score += u.scoreValue;
      this.airstrikePoints = Math.min(AIRSTRIKE_POINTS_NEEDED, this.airstrikePoints + Math.round(u.scoreValue * 0.42));
    }
  }

  private detonateProjectile(p: ProjectileEntity): void {
    const def = SHELL_DEFS[p.shellId];
    const pos = p.end.clone();
    pos.y = groundHeightAt(pos.x, pos.z);

    if (p.side === 'enemy') {
      let hitAlly = false;
      for (let i = this.units.length - 1; i >= 0; i--) {
        const u = this.units[i];
        if (u.side !== 'ally') continue;
        if (Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z) < 5.5 + u.radius) {
          u.hp -= p.directDamage;
          u.hitFlash = 0.15;
          hitAlly = true;
          if (u.hp <= 0) this.destroyUnit(u);
        }
      }
      if (!hitAlly && Math.hypot(pos.x - BUNKER_POS.x, pos.z - BUNKER_POS.z) < 12) {
        this.bunkerHp = Math.max(0, this.bunkerHp - p.directDamage);
        this.pushCallout(`-${p.directDamage}`, '#ff685e', BUNKER_POS.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 6.2, -2)));
        if (this.bunkerHp <= 0 && this.phase === 'playing') this.finishBattle('defeat');
      }
      this.camShake = Math.max(this.camShake, 0.36);
      this.spawnExplosionVfx(pos, 4.4, 0xff7040);
      this.sound.playExplosion(0.75);
      return;
    }

    const isDirectTankRound = p.directDamage > 0 && !p.isBomb;
    const blastR = p.isBomb ? 10.5 : isDirectTankRound ? 3.8 : p.isSubmunition ? 5.8 : def.blastRadius;
    const baseDmg = p.isBomb ? 195 : isDirectTankRound ? p.directDamage : p.isSubmunition ? 64 : def.damage;

    this.spawnExplosionVfx(pos, blastR, p.isBomb ? 0xff8a32 : def.hex);
    if (!isDirectTankRound) this.spawnCrater(pos, blastR * 0.5);
    this.sound.playExplosion(p.isBomb ? 1.25 : p.shellId === 'ap' ? 0.65 : p.shellId === 'barrage' ? 1.2 : 0.9);
    this.camShake = Math.max(this.camShake, p.isBomb ? 0.55 : isDirectTankRound ? 0.12 : 0.38);

    let hits = 0;
    let kills = 0;
    let earned = 0;

    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.side !== 'enemy') continue;
      const dist = Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z);
      if (dist <= blastR + u.radius) {
        const falloff = THREE.MathUtils.clamp(1 - dist / (blastR + u.radius + 0.5), 0.34, 1.0);
        let dmg = baseDmg * falloff;
        if (u.armor > 1.1 && !isDirectTankRound) {
          dmg *= (p.isBomb ? 1.35 : def.armorBonus) / u.armor;
          if (p.shellId === 'ap' && dist < 4.6) {
            dmg *= 1.5;
            this.stats.armorHits += 1;
            this.sound.playArmorPing();
            this.pushCallout('ПРОБИТИЕ', '#6ce2ff', u.pos.clone().add(new THREE.Vector3(0, 4.6, 0)));
          }
        }
        u.hp -= dmg;
        u.hitFlash = 0.16;
        hits++;
        if (u.hp <= 0) {
          kills++;
          earned += u.reward;
          this.destroyUnit(u);
        }
      }
    }

    if (hits > 0 && p.parentShotTracked !== undefined && !this.hitTracker.get(p.parentShotTracked)) {
      this.hitTracker.set(p.parentShotTracked, true);
      this.stats.shotsHit += 1;
    }
    if (kills > 0 && this.phase === 'playing') {
      this.pushCallout(kills >= 3 ? `×${kills} +$${earned}` : `+$${earned}`, '#f6c960', pos.clone().add(new THREE.Vector3(0, 4.4, 0)));
    }
  }

  private spawnAirburstCluster(apex: THREE.Vector3, trackId: number): void {
    this.spawnExplosionVfx(apex, 5.8, 0xffa660);
    this.sound.playExplosion(0.75);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const rad = 2.8 + Math.random() * 8.6;
      const end = new THREE.Vector3(apex.x + Math.cos(ang) * rad, 0, apex.z + Math.sin(ang) * rad);
      end.y = groundHeightAt(end.x, end.z);
      const mesh = new THREE.Mesh(this.subGeo, new THREE.MeshBasicMaterial({ color: 0xff9258 }));
      mesh.position.copy(apex);
      this.scene.add(mesh);
      this.projectiles.push({
        mesh,
        shellId: 'airburst',
        start: apex.clone(),
        end,
        arcHeight: 1.4,
        elapsed: 0,
        duration: 0.28 + Math.random() * 0.14,
        side: 'ally',
        directDamage: 0,
        trailTimer: 0,
        splitDone: true,
        isSubmunition: true,
        isBomb: false,
        parentShotTracked: trackId,
      });
    }
  }

  private resetEnvironment(): void {
    // Restore pristine terrain heights (undo battle crater deformations)
    if (this.terrainMesh && this.baseTerrainY) {
      const posAttr = this.terrainMesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setY(i, this.baseTerrainY[i]);
      }
      posAttr.needsUpdate = true;
      this.terrainMesh.geometry.computeVertexNormals();
    }
    for (const o of this.envObjects) this.scene.remove(o);
    this.envObjects = [];
    for (const r of this.rubbleObjects) this.scene.remove(r);
    this.rubbleObjects = [];
    this.structures = [];
    this.pineForest = null;
    this.leafForest = null;

    const env = populateEnvironmentProps(this.scene, this.materials);
    this.envObjects = env.objects;
    this.structures = env.structures;
    this.pineForest = env.pineForest;
    this.leafForest = env.leafForest;
    this.blastDistortStrength = 0;
  }

  private deformTerrainCrater(pos: THREE.Vector3, radius: number): void {
    // Skip bridge deck & river floor so crossing stays navigable and clean
    if (Math.abs(pos.z - riverCenterZ(pos.x)) < 7.2) return;
    const posAttr = this.terrainMesh.geometry.attributes.position as THREE.BufferAttribute;
    const r = Math.min(8.5, Math.max(2.6, radius * 0.72));
    const rSq = r * r;
    const maxDepth = Math.min(0.68, 0.24 + radius * 0.045);
    let touched = false;

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const dx = vx - pos.x;
      const dz = vz - pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > rSq) continue;
      const t = Math.sqrt(dSq) / r;
      const base = this.baseTerrainY[i];
      // Bowl indent inside crater + subtle raised soil lip around rim
      const delta = t < 0.72 ? -maxDepth * Math.cos((t / 0.72) * Math.PI * 0.5) : maxDepth * 0.24 * Math.sin(((t - 0.72) / 0.28) * Math.PI);
      const nextY = THREE.MathUtils.clamp(posAttr.getY(i) + delta, base - 0.95, base + 0.35);
      posAttr.setY(i, nextY);
      touched = true;
    }

    if (touched) {
      posAttr.needsUpdate = true;
      this.terrainMesh.geometry.computeVertexNormals();
    }
  }

  private damageForest(forest: InstancedForest | null, pos: THREE.Vector3, blastR: number, isConifer: boolean): number {
    if (!forest) return 0;
    let felled = 0;
    const rSq = (blastR * 1.18) ** 2;
    for (let i = 0; i < forest.points.length; i++) {
      if (!forest.alive[i]) continue;
      const p = forest.points[i];
      const dx = p.x - pos.x;
      const dz = p.z - pos.z;
      if (dx * dx + dz * dz > rSq) continue;

      forest.alive[i] = 0;
      felled++;

      // Hide foliage crowns completely
      for (const cm of forest.crowns) {
        cm.getMatrixAt(i, this._treeMat4);
        this._treeMat4.decompose(this._treePos, this._treeQuat, this._treeScale);
        this._treeScale.set(0, 0, 0);
        this._treeMat4.compose(this._treePos, this._treeQuat, this._treeScale);
        cm.setMatrixAt(i, this._treeMat4);
        cm.instanceMatrix.needsUpdate = true;
      }

      // Snap trunk down into a splintered tree stump
      const gy = groundHeightAt(p.x, p.z);
      forest.trunks.getMatrixAt(i, this._treeMat4);
      this._treeMat4.decompose(this._treePos, this._treeQuat, this._treeScale);
      this._treeScale.y = p.scale * 0.26;
      this._treePos.y = gy + 0.45 * p.scale;
      this._treeMat4.compose(this._treePos, this._treeQuat, this._treeScale);
      forest.trunks.setMatrixAt(i, this._treeMat4);
      forest.trunks.instanceMatrix.needsUpdate = true;

      // Launch flying timber splinter + green foliage cloud
      const logMat = new THREE.MeshStandardMaterial({ color: 0x5c422a, roughness: 0.92 });
      const logMesh = new THREE.Mesh(this._debrisGeo, logMat);
      logMesh.position.set(p.x, gy + 2.4, p.z);
      logMesh.scale.set(0.65, 0.75, 2.4);
      this.scene.add(logMesh);
      const ang = Math.atan2(dz, dx);
      this.debris.push({
        mesh: logMesh,
        mat: logMat,
        vel: new THREE.Vector3(Math.cos(ang) * 7.5 + (Math.random() - 0.5) * 4, 8.5 + Math.random() * 5, Math.sin(ang) * 7.5 + (Math.random() - 0.5) * 4),
        rotVel: new THREE.Vector3(Math.random() * 7, Math.random() * 5, Math.random() * 7),
        age: 0,
        life: 1.45,
      });

      this.spawnSprite({
        map: this.textures.smokeSprite,
        pos: _v2.set(p.x, gy + 3.2, p.z),
        vel: _v3.set(Math.cos(ang) * 2.2, 2.5 + Math.random() * 1.5, Math.sin(ang) * 2.2),
        life: 1.15,
        startScale: 2.2,
        endScale: 5.8,
        baseOpacity: 0.64,
        drag: 1.3,
        startColor: isConifer ? 0x3b6136 : 0x6f8c44,
        endColor: 0x455337,
      });
    }
    return felled;
  }

  private spawnMaterialDebris(x: number, y: number, z: number, colorHex: number, count: number, power = 1.0): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
      const mesh = new THREE.Mesh(this._debrisGeo, m);
      mesh.position.set(x + (Math.random() - 0.5) * 2.2, y + 1.2 + Math.random() * 1.8, z + (Math.random() - 0.5) * 2.2);
      mesh.scale.setScalar(0.65 + Math.random() * 0.9);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = (5 + Math.random() * 11) * power;
      this.debris.push({
        mesh,
        mat: m,
        vel: new THREE.Vector3(Math.cos(ang) * spd, (7 + Math.random() * 10) * power, Math.sin(ang) * spd),
        rotVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        age: 0,
        life: 1.25 + Math.random() * 0.45,
      });
    }
  }

  private applyBlastDestruction(pos: THREE.Vector3, radius: number): void {
    // 1. Trigger post-processing blast heat distortion wave for heavy shells/bombs
    if (radius >= 4.2 && this.colorGradePass) {
      _proj.copy(pos).project(this.camera);
      if (_proj.z >= -1 && _proj.z <= 1) {
        this.colorGradePass.uniforms.uBlastCenter.value.set(_proj.x * 0.5 + 0.5, _proj.y * 0.5 + 0.5);
        this.blastDistortStrength = Math.max(this.blastDistortStrength, Math.min(1.0, radius / 9.5));
      }
      this.deformTerrainCrater(pos, radius);
    }

    // 2. Destructible forests (pines & broadleaf)
    const felled =
      this.damageForest(this.pineForest, pos, radius, true) +
      this.damageForest(this.leafForest, pos, radius, false);
    if (felled > 0 && this.phase === 'playing' && this.elapsedClock - this.lastDestructCallout > 1.2) {
      this.lastDestructCallout = this.elapsedClock;
      this.pushCallout(felled > 1 ? `ЛЕСОПОВАЛ ×${felled}` : 'ДЕРЕВО СБИТО', '#d9d0a0', pos.clone().add(new THREE.Vector3(0, 5.2, 0)));
    }

    // 3. Destructible buildings, church (2-stage), sheds, walls, hay, poles, sandbags, revetments, hedgehogs
    const blastDmg = radius * 28;
    for (const s of this.structures) {
      if (s.stage === 'collapsing' || s.stage === 'destroyed') continue;
      const d = Math.hypot(s.x - pos.x, s.z - pos.z);
      if (d > radius + s.radius) continue;

      const falloff = THREE.MathUtils.clamp(1 - d / (radius + s.radius + 0.5), 0.35, 1.0);
      s.hp -= blastDmg * falloff;
      s.shakeTimer = 0.28;

      const debrisColor =
        s.kind === 'cottage'
          ? 0x8f4936
          : s.kind === 'church' || s.kind === 'wall'
          ? 0xaba290
          : s.kind === 'hay'
          ? 0xc4a44f
          : s.kind === 'sandbag'
          ? 0xc4b289
          : s.kind === 'hedgehog'
          ? 0x3b3d40
          : 0x6b4f34;

      this.spawnMaterialDebris(s.x, s.y, s.z, debrisColor, this.isSoftwareGl ? 2 : 5, 0.9);

      // Church Stage 1: bell tower spire & cross snap off before full collapse
      if (s.kind === 'church' && s.stage === 'intact' && s.hp <= s.maxHp * 0.55 && s.hp > 0) {
        s.stage = 'spireLost';
        const spireParts = s.obj.userData.spireParts as THREE.Object3D[] | undefined;
        if (spireParts) {
          for (const part of spireParts) part.visible = false;
        }
        this.spawnMaterialDebris(s.x - 5, s.y + 18, s.z, 0x4c6f62, this.isSoftwareGl ? 4 : 9, 1.35);
        this.pushCallout('ШПИЛЬ ОБРУШЕН!', '#f6c960', new THREE.Vector3(s.x - 4, s.y + 16, s.z));
        this.stats.score += 75;
      }

      // Full structural collapse!
      if (s.hp <= 0) {
        s.stage = 'collapsing';
        s.collapseT = 0;
        const isBig = s.kind === 'church' || s.kind === 'shed' || s.kind === 'cottage';
        this.spawnMaterialDebris(s.x, s.y + 1.5, s.z, debrisColor, this.isSoftwareGl ? 5 : isBig ? 12 : 6, isBig ? 1.25 : 0.95);
        if (this.phase === 'playing') {
          this.stats.score += isBig ? 150 : 35;
          if (isBig) {
            this.pushCallout('РАЗРУШЕНО!', '#ffae60', new THREE.Vector3(s.x, s.y + 7.5, s.z));
          }
        }
        if (s.kind === 'church') {
          const roofParts = s.obj.userData.roofParts as THREE.Object3D[] | undefined;
          if (roofParts) for (const rp of roofParts) rp.visible = false;
        }
      }
    }
  }

  private updateDestructibles(dt: number): void {
    for (const s of this.structures) {
      if (s.stage === 'destroyed') continue;

      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        const amp = s.shakeTimer * 0.16;
        s.obj.rotation.x = s.baseRotX + Math.sin(this.elapsedClock * 42) * amp;
        s.obj.rotation.z = s.baseRotZ + Math.cos(this.elapsedClock * 38) * amp;
      } else if (s.stage === 'intact' || s.stage === 'spireLost') {
        s.obj.rotation.x = s.baseRotX;
        s.obj.rotation.z = s.baseRotZ;
      }

      if (s.stage === 'collapsing') {
        const isBig = s.kind === 'church' || s.kind === 'shed' || s.kind === 'cottage';
        s.collapseT = Math.min(1, s.collapseT + dt * (isBig ? 1.15 : 2.1));
        const ease = s.collapseT * s.collapseT;
        s.obj.position.y = s.y - ease * (s.kind === 'church' ? 11.5 : isBig ? 5.6 : 1.6);
        s.obj.rotation.x = s.baseRotX + ease * s.tiltDirX * (s.kind === 'pole' ? 1.38 : 0.36);
        s.obj.rotation.z = s.baseRotZ + ease * s.tiltDirZ * (s.kind === 'pole' ? 0.55 : 0.32);

        if (isBig && Math.random() < (this.isSoftwareGl ? 0.2 : 0.55)) {
          this.spawnSprite({
            map: this.textures.smokeSprite,
            pos: _v2.set(s.x + (Math.random() - 0.5) * s.w * 0.6, s.y + 1.8, s.z + (Math.random() - 0.5) * s.d * 0.6),
            vel: _v3.set((Math.random() - 0.5) * 2.2, 2.8 + Math.random() * 1.8, (Math.random() - 0.5) * 2.2),
            life: 1.5,
            startScale: 2.2,
            endScale: 6.4,
            baseOpacity: 0.62,
            startColor: 0x9b8e78,
            endColor: 0x5c5750,
          });
        }

        if (s.collapseT >= 1) {
          s.stage = 'destroyed';
          s.obj.visible = false;
          const ruin = createStructureRubble(this.materials, s.kind, s.w, s.d);
          ruin.position.set(s.x, s.y, s.z);
          ruin.rotation.y = s.baseRotY;
          this.scene.add(ruin);
          this.rubbleObjects.push(ruin);
          s.ruinGroup = ruin;

          if (isBig) {
            // Persistent smoldering ruin smoke & occasional embers
            this.wrecks.push({
              mesh: ruin,
              age: 0,
              life: 9999,
              smokeTimer: 0.15,
            });
          }
        }
      }
    }
  }

  private spawnExplosionVfx(pos: THREE.Vector3, radius: number, accentHex: number): void {
    this.blastLight.color.setHex(accentHex);
    this.blastLight.position.set(pos.x, pos.y + 3.6, pos.z);
    this.blastLight.intensity = Math.min(72, radius * 10.5);
    this.blastLightAge = 0;

    this.applyBlastDestruction(pos, radius);

    const swMat = new THREE.MeshBasicMaterial({
      map: this.textures.dustRingMap,
      color: 0xe6d4b2,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const swMesh = new THREE.Mesh(this.craterGeo, swMat);
    swMesh.position.set(pos.x, pos.y + 0.2, pos.z);
    this.scene.add(swMesh);
    this.shockwaves.push({ mesh: swMesh, mat: swMat, age: 0, life: 0.72, maxRadius: radius * 3.1 });

    const plumeCount = this.isSoftwareGl ? 2 : 3;
    for (let p = 0; p < plumeCount; p++) {
      this.spawnSprite({
        map: this.textures.dirtPlumeSprite,
        pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * radius * 0.28, radius * 0.42, (Math.random() - 0.5) * radius * 0.28)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 3.8 + Math.random() * 2.5, (Math.random() - 0.5) * 1.4),
        life: 0.62 + Math.random() * 0.26,
        startScale: radius * 0.9,
        endScale: radius * (2.35 + Math.random() * 0.45),
        baseOpacity: 0.95,
        rotSpeed: (Math.random() - 0.5) * 0.16,
        drag: 1.5,
      });
    }

    this.spawnSprite({
      map: this.textures.glowSprite,
      pos: pos.clone().add(new THREE.Vector3(0, 1.4, 0)),
      vel: new THREE.Vector3(0, 2.0, 0),
      life: 0.28,
      startScale: radius * 0.95,
      endScale: radius * 2.6,
      baseOpacity: 0.95,
      additive: true,
      startColor: 0xffe49e,
    });
    for (let i = 0; i < 4; i++) {
      this.spawnSprite({
        map: this.textures.fireSprite,
        pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * radius * 0.35, 1.0 + Math.random() * 1.6, (Math.random() - 0.5) * radius * 0.35)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, 4.5 + Math.random() * 6.0, (Math.random() - 0.5) * 4.5),
        life: 0.36 + Math.random() * 0.22,
        startScale: radius * 0.55,
        endScale: radius * 1.6,
        baseOpacity: 0.98,
        additive: true,
        drag: 1.8,
        startColor: 0xfff5cf,
        endColor: 0xff5a18,
      });
    }

    const smokeCount = this.isSoftwareGl ? 5 : 10;
    for (let i = 0; i < smokeCount; i++) {
      const isDust = i < 4;
      this.spawnSprite({
        map: this.textures.smokeSprite,
        pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * radius * 0.65, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * radius * 0.65)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 5.2, (isDust ? 2.2 : 5.5) + Math.random() * 5.8, (Math.random() - 0.5) * 5.2),
        life: 1.45 + Math.random() * 1.2,
        startScale: radius * 0.55,
        endScale: radius * (1.95 + Math.random() * 0.7),
        baseOpacity: isDust ? 0.68 : 0.74,
        gravity: -0.9,
        drag: 1.2,
        startColor: isDust ? 0xaa926d : 0x564e46,
        endColor: isDust ? 0x827866 : 0x242220,
      });
    }

    const sparkCount = this.isSoftwareGl ? 4 : 8;
    for (let i = 0; i < sparkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 16;
      this.spawnSprite({
        map: this.textures.sparkSprite,
        pos: pos.clone().add(new THREE.Vector3(0, 1.0, 0)),
        vel: new THREE.Vector3(Math.cos(ang) * spd, 9 + Math.random() * 15, Math.sin(ang) * spd),
        life: 0.45 + Math.random() * 0.4,
        startScale: 1.15,
        endScale: 0.25,
        baseOpacity: 1.0,
        gravity: 26,
        drag: 0.4,
        additive: true,
        startColor: 0xffe69c,
        endColor: 0xff6218,
      });
    }

    const clodCount = this.isSoftwareGl ? 3 : 5;
    for (let i = 0; i < clodCount; i++) {
      const m = new THREE.MeshStandardMaterial({ color: 0x45382a, roughness: 0.96 });
      const mesh = new THREE.Mesh(this.clodGeo, m);
      mesh.position.set(pos.x, pos.y + 0.9, pos.z);
      mesh.scale.setScalar(0.8 + Math.random() * 1.1);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 12;
      this.debris.push({
        mesh,
        mat: m,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 10 + Math.random() * 12, Math.sin(ang) * spd),
        rotVel: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
        age: 0,
        life: 1.05,
      });
    }
  }

  private spawnCrater(pos: THREE.Vector3, size: number): void {
    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.craterMap,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(this.craterGeo, mat);
    mesh.position.set(pos.x, pos.y + 0.08, pos.z);
    const n = groundNormalAt(pos.x, pos.z, _v1);
    _quat.setFromUnitVectors(_up, n);
    mesh.quaternion.copy(_quat);
    mesh.rotateY(Math.random() * Math.PI * 2);
    mesh.scale.set(size * 2.1, 1, size * 2.1);
    this.scene.add(mesh);
    this.craters.push(mesh);
    if (this.craters.length > 64) {
      const old = this.craters.shift()!;
      this.scene.remove(old);
      (old.material as THREE.Material).dispose();
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, colorHex: number): void {
    const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.96 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, mat, age: 0, life: 0.12 });
  }

  private pushCallout(text: string, color: string, pos: THREE.Vector3): void {
    this.callouts.push({ id: this.nextCalloutId++, text, color, pos, age: 0, life: 1.35 });
  }

  private finishBattle(outcome: 'victory' | 'defeat'): void {
    this.phase = outcome;
    if (this.stats.score > this.stats.bestScore) this.stats.bestScore = this.stats.score;
    if (this.stats.waveReached > this.stats.bestWave) this.stats.bestWave = this.stats.waveReached;
    saveRecord({ bestScore: this.stats.bestScore, bestWave: this.stats.bestWave });
    this.emitHud();
  }

  private getCurrentIncomePerSec(): number {
    const held = this.sectors.filter((s) => s.owner === 'ally').length;
    return 3 + held * 3;
  }

  private stepSimulation(dt: number): void {
    this.elapsedClock += dt;
    this.windTime.value = this.elapsedClock;
    this.skyDome.uniforms.uTime.value = this.elapsedClock;
    this.waterRig.uniforms.uTime.value = this.elapsedClock;
    this.godRays.uniforms.uTime.value = this.elapsedClock;
    if (this.colorGradePass) {
      this.colorGradePass.uniforms.uTime.value = this.elapsedClock;
      this.blastDistortStrength *= Math.exp(-dt * 5.2);
      if (this.blastDistortStrength < 0.004) this.blastDistortStrength = 0;
      this.colorGradePass.uniforms.uBlastStrength.value = this.blastDistortStrength;
    }
    this.updateDestructibles(dt);

    // Gentle sunlit pollen & dust mote drift
    const mp = this.motePoints.geometry.attributes.position as THREE.BufferAttribute;
    const mArr = mp.array as Float32Array;
    for (let i = 0; i < mp.count; i++) {
      const i3 = i * 3;
      const bx = this.moteBasePositions[i3];
      const by = this.moteBasePositions[i3 + 1];
      const bz = this.moteBasePositions[i3 + 2];
      mArr[i3] = bx + Math.sin(this.elapsedClock * 0.25 + i * 1.1) * 2.8;
      mArr[i3 + 1] = by + Math.sin(this.elapsedClock * 0.35 + i * 0.7) * 1.4;
      mArr[i3 + 2] = bz + Math.cos(this.elapsedClock * 0.22 + i * 1.5) * 2.8;
    }
    mp.needsUpdate = true;

    // Slow downstream valley river mist drift with soft vertical bobbing
    const rm = this.riverMistPoints.geometry.attributes.position as THREE.BufferAttribute;
    const rmArr = rm.array as Float32Array;
    for (let i = 0; i < rm.count; i++) {
      const i3 = i * 3;
      const speed = 1.6 + (i % 5) * 0.25;
      let mx = this.riverMistBase[i3] + this.elapsedClock * speed;
      mx = ((((mx + 115) % 230) + 230) % 230) - 115;
      rmArr[i3] = mx;
      rmArr[i3 + 1] = this.riverMistBase[i3 + 1] + Math.sin(this.elapsedClock * 0.42 + i * 0.9) * 0.45;
      rmArr[i3 + 2] = riverCenterZ(mx) + (this.riverMistBase[i3 + 2] - riverCenterZ(this.riverMistBase[i3]));
    }
    rm.needsUpdate = true;

    // Rising battlefield embers & ash drifting upward on warm thermals
    const ap = this.ashPoints.geometry.attributes.position as THREE.BufferAttribute;
    const aArr = ap.array as Float32Array;
    for (let i = 0; i < ap.count; i++) {
      const i3 = i * 3;
      const rise = 0.75 + (i % 7) * 0.14;
      let ay = this.ashBase[i3 + 1] + this.elapsedClock * rise;
      ay = 2 + (((ay - 2) % 26) + 26) % 26;
      aArr[i3] = this.ashBase[i3] + Math.sin(this.elapsedClock * 0.55 + i * 1.3) * 3.2;
      aArr[i3 + 1] = ay;
      aArr[i3 + 2] = this.ashBase[i3 + 2] + Math.cos(this.elapsedClock * 0.48 + i * 0.8) * 2.4;
    }
    ap.needsUpdate = true;

    this.bunker.radar.rotation.y += dt * 0.9;
    const fPos = this.bunker.flag.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fPos.count; i++) {
      fPos.setZ(i, Math.sin(this.elapsedClock * 4.8 - fPos.getX(i) * 2.2) * 0.2 * (fPos.getX(i) + 1.2));
    }
    fPos.needsUpdate = true;

    for (let s = 0; s < this.sectors.length; s++) {
      const sec = this.sectors[s];
      const rig = this.sectorRigs[s];
      const col = sec.owner === 'ally' ? 0x5ef090 : sec.owner === 'enemy' ? 0xff5a4f : 0xe6e0d2;
      rig.clothMat.color.setHex(col);
      rig.ringMat.color.setHex(col);
      const cp = rig.cloth.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) {
        cp.setZ(i, Math.sin(this.elapsedClock * 4.2 + s - cp.getX(i) * 1.9) * 0.22 * (cp.getX(i) + 1.6) * 0.45);
      }
      cp.needsUpdate = true;
    }

    for (const rig of this.howitzers) {
      rig.recoil = THREE.MathUtils.damp(rig.recoil, 0, 7.5, dt);
      rig.barrelSlide.position.z = rig.recoil * 1.25;
    }
    if (this.blastLightAge < 0.4) {
      this.blastLightAge += dt;
      this.blastLight.intensity = Math.max(0, this.blastLight.intensity * Math.exp(-dt * 12));
    }

    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i];
      w.age += dt;
      w.smokeTimer -= dt;
      if (w.smokeTimer <= 0) {
        w.smokeTimer = this.isSoftwareGl ? 0.55 : 0.24;
        const p = w.mesh.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.8, (Math.random() - 0.5) * 1.2));
        this.spawnSprite({
          map: this.textures.smokeSprite,
          pos: p,
          vel: new THREE.Vector3(0.8 + Math.random() * 0.8, 3.6 + Math.random() * 1.8, (Math.random() - 0.5) * 0.8),
          life: 2.4,
          startScale: 2.0,
          endScale: 6.4,
          baseOpacity: 0.68,
          drag: 0.35,
          startColor: 0x2e2a26,
          endColor: 0x454340,
        });
        if (Math.random() < 0.45) {
          this.spawnSprite({
            map: this.textures.fireSprite,
            pos: p,
            vel: new THREE.Vector3(0, 1.5, 0),
            life: 0.35,
            startScale: 1.5,
            endScale: 2.6,
            baseOpacity: 0.85,
            additive: true,
          });
        }
      }
      if (w.age >= w.life) {
        this.scene.remove(w.mesh);
        this.wrecks.splice(i, 1);
      }
    }

    this.updateSprites(dt);
    this.updateDebris(dt);
    this.updateShockwaves(dt);
    this.updateTracers(dt);
    this.updateCallouts(dt);

    if (this.phase === 'title') {
      this.titleSkirmishTimer -= dt;
      if (this.titleSkirmishTimer <= 0) {
        this.titleSkirmishTimer = 3.2;
        const enemyCount = this.units.filter((u) => u.side === 'enemy').length;
        const allyCount = this.units.filter((u) => u.side === 'ally').length;
        if (enemyCount < 6) this.spawnEnemy(Math.random() < 0.4 ? 'tank' : 'infantry', (Math.random() - 0.5) * 34, -36);
        if (allyCount < 5) this.spawnAlly(Math.random() < 0.35 ? 'allyTank' : 'allyInfantry', (Math.random() - 0.5) * 26, 14);
        const tx = (Math.random() - 0.5) * 32;
        const tz = -18 + (Math.random() - 0.5) * 16;
        this.launchShellFromBattery(new THREE.Vector3(tx, groundHeightAt(tx, tz), tz), 'he', 0, 0.2);
        if (this.planes.length === 0 && Math.random() < 0.35) {
          this.launchAirstrikeAt(new THREE.Vector3(0, 0, -4), true);
        }
      }
      for (let i = this.planes.length - 1; i >= 0; i--) {
        const pl = this.planes[i];
        pl.elapsed += dt;
        const t = Math.min(1, pl.elapsed / pl.duration);
        pl.group.position.lerpVectors(pl.start, pl.end, t);
        pl.group.position.y += Math.sin(t * Math.PI) * -4.2;
        for (const pr of pl.props) pr.rotation.z += dt * 44;
        if (t >= 1) {
          this.scene.remove(pl.group);
          this.planes.splice(i, 1);
        }
      }
      this.updateProjectiles(dt);
      this.updateUnits(dt);
      this.updateMGNests(dt);
      return;
    }

    if (this.phase !== 'playing' || this.paused) return;

    const simDt = dt * this.speedMultiplier;

    if (this.cameraMode !== 'free') {
      const panSpeed = 38 * dt;
      if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) this.camPanZ = Math.max(-36, this.camPanZ - panSpeed);
      if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) this.camPanZ = Math.min(18, this.camPanZ + panSpeed);
      if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) this.camPanX = Math.max(-38, this.camPanX - panSpeed);
      if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) this.camPanX = Math.min(38, this.camPanX + panSpeed);
    }

    if (this.reloadTimer > 0) this.reloadTimer = Math.max(0, this.reloadTimer - simDt);
    (['squad', 'allyTank', 'allyKatyusha'] as SupportId[]).forEach((k) => {
      if (this.supportTimers[k] > 0) this.supportTimers[k] = Math.max(0, this.supportTimers[k] - simDt);
    });

    for (const sec of this.sectors) {
      let allyPower = 0;
      let enemyPower = 0;
      for (const u of this.units) {
        if (Math.hypot(u.pos.x - sec.x, u.pos.z - sec.z) < (sec.isPrimary ? 13.5 : 11.5)) {
          const w = u.type.toLowerCase().includes('tank') ? 2 : 1;
          if (u.side === 'ally') allyPower += w;
          else enemyPower += w;
        }
      }
      if (allyPower !== enemyPower) {
        sec.capture = THREE.MathUtils.clamp(sec.capture + Math.sign(allyPower - enemyPower) * simDt * 0.24, -1, 1);
        if (sec.capture >= 0.85) sec.owner = 'ally';
        else if (sec.capture <= -0.85) sec.owner = 'enemy';
        else sec.owner = 'neutral';
      }
    }

    const primary = this.sectors.find((s) => s.isPrimary) ?? this.sectors[1];
    if (!this.endlessMode) {
      if (this.reliefArrived) {
        this.holdState = 'arrived';
        this.reliefFinishTimer -= simDt;
        if (this.reliefFinishTimer <= 0) {
          this.finishBattle('victory');
          return;
        }
      } else if (primary.owner === 'ally') {
        this.holdState = 'holding';
        this.holdRemainingSec = Math.max(0, this.holdRemainingSec - simDt);
        if (this.holdRemainingSec <= 0) {
          this.reliefArrived = true;
          this.reliefFinishTimer = 6.5;
          this.sound.playWaveHorn();
          this.pushCallout('СОЮЗНАЯ КОЛОННА ПРИБЫЛА!', '#6cff98', BUNKER_POS.clone().add(new THREE.Vector3(0, 10, -8)));
          for (let i = 0; i < 3; i++) this.spawnAlly('allyTank', -12 + i * 12, 34, 0, -18);
          for (let i = 0; i < 2; i++) this.spawnAlly('allyKatyusha', -16 + i * 32, 36, -8 + i * 16, 16);
          for (let i = 0; i < 8; i++) this.spawnAlly('allyInfantry', (i - 3.5) * 4.5, 31, (i - 3.5) * 5, -14);
          this.launchAirstrikeAt(new THREE.Vector3(0, 0, -16), false);
          this.emitHud();
        }
      } else if (primary.owner === 'enemy') {
        this.holdState = 'lost';
      } else {
        this.holdState = 'contested';
      }
    }

    this.incomeTimer += simDt;
    if (this.incomeTimer >= 1.0) {
      this.incomeTimer -= 1.0;
      const gain = this.getCurrentIncomePerSec();
      this.funds += gain;
      this.stats.fundsEarned += gain;
      if (primary.owner === 'ally') {
        this.airstrikePoints = Math.min(AIRSTRIKE_POINTS_NEEDED, this.airstrikePoints + 10);
      }
    }

    for (let i = this.barrageQueue.length - 1; i >= 0; i--) {
      const b = this.barrageQueue[i];
      b.delay -= simDt;
      if (b.delay <= 0) {
        this.launchShellFromBattery(b.target, b.shellId, b.trackId, 0.08);
        this.barrageQueue.splice(i, 1);
      }
    }

    for (let i = this.planes.length - 1; i >= 0; i--) {
      const pl = this.planes[i];
      pl.elapsed += simDt;
      const t = Math.min(1, pl.elapsed / pl.duration);
      pl.group.position.lerpVectors(pl.start, pl.end, t);
      pl.group.position.y += Math.sin(t * Math.PI) * -4.8;
      for (const pr of pl.props) pr.rotation.z += simDt * 44;

      const dropStart = 0.34;
      const dropEnd = 0.68;
      if (pl.totalBombs > 0 && t >= dropStart && t <= dropEnd) {
        const expected = Math.floor(((t - dropStart) / (dropEnd - dropStart)) * pl.totalBombs) + 1;
        while (pl.bombsDropped < Math.min(pl.totalBombs, expected)) {
          pl.bombsDropped++;
          const dropX = pl.group.position.x + (Math.random() - 0.5) * 6;
          const dropZ = pl.target.z + (Math.random() - 0.5) * 12;
          const end = new THREE.Vector3(dropX, groundHeightAt(dropX, dropZ), dropZ);
          const mesh = new THREE.Mesh(this.bombGeo, new THREE.MeshBasicMaterial({ color: 0xffd080 }));
          mesh.position.copy(pl.group.position);
          this.scene.add(mesh);
          this.projectiles.push({
            mesh,
            shellId: 'he',
            start: pl.group.position.clone(),
            end,
            arcHeight: 0,
            elapsed: 0,
            duration: 0.44,
            side: 'ally',
            directDamage: 0,
            trailTimer: 0,
            splitDone: true,
            isSubmunition: false,
            isBomb: true,
          });
        }
      }

      if (t >= 1) {
        this.scene.remove(pl.group);
        this.planes.splice(i, 1);
      }
    }

    let pending = 0;
    for (const q of this.spawnQueues) {
      if (q.remaining > 0) {
        pending += q.remaining;
        q.timer -= simDt;
        if (q.timer <= 0) {
          this.spawnEnemy(q.type, q.laneSpread);
          q.remaining--;
          q.timer = q.interval;
        }
      }
    }

    const aliveEnemies = this.units.filter((u) => u.side === 'enemy').length;
    if (this.waveActive && pending === 0 && aliveEnemies === 0) {
      this.waveActive = false;
      const wDef = getWaveDef(this.wave);
      this.funds += wDef.bonus;
      this.stats.fundsEarned += wDef.bonus;
      this.stats.score += wDef.bonus * 3;
      this.pushCallout(`ВОЛНА ${this.wave} ОТБИТА +$${wDef.bonus}`, '#6cff98', BUNKER_POS.clone().add(new THREE.Vector3(0, 9, -6)));
      this.sound.playWaveHorn();
      this.intermissionTimer = 6.5;
      this.emitHud();
    }

    if (!this.waveActive && this.intermissionTimer > 0) {
      this.intermissionTimer -= simDt;
      if (this.intermissionTimer <= 0) {
        this.beginWave(this.wave + 1);
        this.emitHud();
      }
    }

    this.updateProjectiles(simDt);
    this.updateUnits(simDt);
    this.updateMGNests(simDt);
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.elapsed += dt;
      const t = Math.min(1, p.elapsed / p.duration);

      p.mesh.position.lerpVectors(p.start, p.end, t);
      p.mesh.position.y += 4 * p.arcHeight * t * (1 - t);
      if (p.glowSprite) p.glowSprite.position.copy(p.mesh.position);

      p.trailTimer -= dt;
      if (p.trailTimer <= 0 && !p.isSubmunition && !p.isBomb) {
        p.trailTimer = 0.04;
        this.spawnSprite({
          map: this.textures.smokeSprite,
          pos: p.mesh.position.clone(),
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.7, (Math.random() - 0.5) * 0.5),
          life: 0.56,
          startScale: p.side === 'enemy' ? 1.0 : 0.75,
          endScale: p.side === 'enemy' ? 2.8 : 2.2,
          baseOpacity: 0.4,
          startColor: p.side === 'enemy' ? 0xffb078 : 0xf4efe4,
          endColor: 0x76726b,
        });
      }

      if (p.shellId === 'airburst' && !p.splitDone && t >= 0.74) {
        p.splitDone = true;
        this.spawnAirburstCluster(p.mesh.position.clone(), p.parentShotTracked ?? 0);
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        if (p.glowSprite) {
          this.scene.remove(p.glowSprite);
          (p.glowSprite.material as THREE.Material).dispose();
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (t >= 1) {
        this.detonateProjectile(p);
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        if (p.glowSprite) {
          this.scene.remove(p.glowSprite);
          (p.glowSprite.material as THREE.Material).dispose();
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateUnits(dt: number): void {
    this.unitDustTimer -= dt;
    const emitDustNow = this.unitDustTimer <= 0;
    if (emitDustNow) this.unitDustTimer = this.isSoftwareGl ? 0.65 : 0.28;
    let dustEmitted = 0;

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];

      let target: CombatUnit | null = null;
      let bestDist = u.attackRange;
      for (let j = 0; j < this.units.length; j++) {
        const other = this.units[j];
        if (other.side === u.side) continue;
        const d = Math.hypot(other.pos.x - u.pos.x, other.pos.z - u.pos.z);
        if (d < bestDist) {
          bestDist = d;
          target = other;
        }
      }

      const distToBunker = Math.hypot(u.pos.x - BUNKER_POS.x, u.pos.z - BUNKER_POS.z);
      const enemyCanHitBunker = u.side === 'enemy' && distToBunker <= u.attackRange;

      if (target || enemyCanHitBunker) {
        u.fireCooldown -= dt;
        const aimPos = target ? target.pos : BUNKER_POS;
        if (u.turret) {
          const toTargetYaw = Math.atan2(aimPos.x - u.pos.x, aimPos.z - u.pos.z);
          u.turret.rotation.y = toTargetYaw - u.yaw;
        }
        if (u.fireCooldown <= 0) {
          u.fireCooldown = u.fireInterval + Math.random() * 0.55;
          const origin = u.muzzle ? u.muzzle.getWorldPosition(_v1).clone() : u.pos.clone().add(new THREE.Vector3(0, 2.2, 0));
          const isKatyusha = u.type === 'rocket' || u.type === 'allyKatyusha';
          const isCannon = u.type === 'tank' || u.type === 'allyTank' || isKatyusha;

          if (isCannon) {
            const salvo = isKatyusha ? 4 : 1;
            for (let s = 0; s < salvo; s++) {
              const sOrigin = origin.clone().add(new THREE.Vector3((s - 1.5) * 0.45, s * 0.15, 0));
              this.spawnSprite({
                map: this.textures.fireSprite,
                pos: sOrigin,
                vel: new THREE.Vector3(0, 0.8, 0),
                life: 0.18,
                startScale: isKatyusha ? 1.4 : 1.6,
                endScale: isKatyusha ? 3.2 : 3.4,
                baseOpacity: 0.95,
                additive: true,
              });
              const spread = isKatyusha ? 9.5 : 2.2;
              const end = aimPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * spread, 0.8, (Math.random() - 0.5) * spread));
              const mesh = new THREE.Mesh(this.shellGeo, new THREE.MeshBasicMaterial({ color: u.side === 'ally' ? (isKatyusha ? 0xffe07a : 0xc8ffdc) : 0xffbe55 }));
              mesh.position.copy(sOrigin);
              this.scene.add(mesh);
              const dur = Math.max(0.45, sOrigin.distanceTo(end) / (isKatyusha ? 31 : 38)) + s * 0.12;
              this.projectiles.push({
                mesh,
                shellId: 'he',
                start: sOrigin,
                end,
                arcHeight: isKatyusha ? 22 + s * 1.5 : 4.2,
                elapsed: 0,
                duration: dur,
                side: u.side,
                directDamage: isKatyusha ? Math.round(u.damage * 0.65) : u.damage,
                trailTimer: 0,
                splitDone: true,
                isSubmunition: false,
                isBomb: false,
              });
            }
          } else {
            this.spawnTracer(origin, aimPos.clone().add(new THREE.Vector3(0, 1.1, 0)), u.side === 'ally' ? 0xffe498 : 0xff9254);
            if (target) {
              target.hp -= u.damage;
              target.hitFlash = 0.12;
              if (target.hp <= 0) {
                this.destroyUnit(target);
                continue;
              }
            } else if (this.phase === 'playing') {
              this.bunkerHp = Math.max(0, this.bunkerHp - u.damage);
              if (this.bunkerHp <= 0) {
                this.finishBattle('defeat');
                return;
              }
            }
          }
        }
      } else {
        const dx = u.goalX - u.pos.x;
        const dz = u.goalZ - u.pos.z;
        const dGoal = Math.hypot(dx, dz);
        if (dGoal > 3.5) {
          const mx = (dx / dGoal) * u.speed * dt;
          const mz = (dz / dGoal) * u.speed * dt;
          u.pos.x += mx;
          u.pos.z += mz;
          u.pos.y = groundHeightAt(u.pos.x, u.pos.z);
          u.yaw = Math.atan2(dx, dz);
          if (u.type === 'infantry' || u.type === 'allyInfantry') {
            u.walkPhase += dt * 10.5;
            const ll = u.mesh.userData.leftLeg as THREE.Mesh | undefined;
            const rl = u.mesh.userData.rightLeg as THREE.Mesh | undefined;
            if (ll && rl) {
              ll.rotation.x = Math.sin(u.walkPhase) * 0.55;
              rl.rotation.x = -Math.sin(u.walkPhase) * 0.55;
            }
            u.pos.y += Math.abs(Math.sin(u.walkPhase)) * 0.08;
          } else if (emitDustNow && dustEmitted < (this.isSoftwareGl ? 2 : 5)) {
            dustEmitted++;
            _v2.set(
              u.pos.x - Math.sin(u.yaw) * (u.radius * 0.9),
              u.pos.y + 0.55,
              u.pos.z - Math.cos(u.yaw) * (u.radius * 0.9)
            );
            _v3.set((Math.random() - 0.5) * 1.1, 0.9 + Math.random() * 0.6, (Math.random() - 0.5) * 1.1);
            this.spawnSprite({
              map: this.textures.smokeSprite,
              pos: _v2,
              vel: _v3,
              life: 0.95 + Math.random() * 0.35,
              startScale: 1.0,
              endScale: 3.4 + Math.random() * 1.0,
              baseOpacity: 0.28,
              gravity: -0.25,
              drag: 1.1,
              startColor: 0xc5b293,
              endColor: 0x9b8d75,
            });
          }
        }
      }

      u.mesh.position.copy(u.pos);
      if (u.type !== 'infantry' && u.type !== 'allyInfantry') {
        const n = groundNormalAt(u.pos.x, u.pos.z, _v1);
        _quat.setFromUnitVectors(_up, n);
        _yawQuat.setFromAxisAngle(_up, u.yaw);
        u.mesh.quaternion.copy(_quat).multiply(_yawQuat);
      } else {
        u.mesh.rotation.y = u.yaw;
      }

      if (u.hitFlash > 0) {
        u.hitFlash = Math.max(0, u.hitFlash - dt);
        u.mesh.scale.setScalar(1 + u.hitFlash * 0.12);
      } else {
        u.mesh.scale.setScalar(1);
      }

      if (u.hpBarBg && u.hpBarFill) {
        const ratio = THREE.MathUtils.clamp(u.hp / u.maxHp, 0, 1);
        u.hpBarBg.visible = ratio < 0.99;
        if (u.hpBarBg.visible) {
          u.hpBarBg.lookAt(this.camera.position);
          u.hpBarFill.scale.x = Math.max(0.02, ratio);
          u.hpBarFill.position.x = -(1 - ratio) * 1.43;
          const m = u.hpBarFill.material as THREE.MeshBasicMaterial;
          m.color.setHex(u.side === 'ally' ? 0x5ef090 : ratio > 0.5 ? 0xf6c960 : 0xff5a50);
        }
      }
    }
  }

  private updateMGNests(dt: number): void {
    for (const nest of this.mgNests) {
      if (!nest.active) continue;
      nest.cooldown -= dt;
      if (nest.cooldown > 0) continue;

      let best: CombatUnit | null = null;
      let bestScore = Infinity;
      const np = nest.rig.group.position;
      for (const u of this.units) {
        if (u.side !== 'enemy') continue;
        const d = Math.hypot(u.pos.x - np.x, u.pos.z - np.z);
        if (d > 40) continue;
        const score = d + (u.type === 'infantry' ? -8 : 6);
        if (score < bestScore) {
          bestScore = score;
          best = u;
        }
      }
      if (!best) continue;

      nest.cooldown = 0.28 + Math.random() * 0.14;
      nest.rig.gunPivot.rotation.y = Math.atan2(-(best.pos.x - np.x), -(best.pos.z - np.z));
      nest.rig.muzzle.updateWorldMatrix(true, false);
      const from = nest.rig.muzzle.getWorldPosition(_v1).clone();
      this.spawnTracer(from, best.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.0, (Math.random() - 0.5) * 0.6)), 0xffe498);
      if (Math.random() < 0.3) this.sound.playMG();

      best.hp -= best.type === 'infantry' ? 14 : 6;
      if (best.hp <= 0) this.destroyUnit(best);
    }
  }

  private updateSprites(dt: number): void {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const sp = this.sprites[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.scene.remove(sp.sprite);
        sp.mat.dispose();
        this.sprites.splice(i, 1);
        continue;
      }
      const t = sp.age / sp.life;
      sp.vel.y -= sp.gravity * dt;
      sp.vel.multiplyScalar(Math.exp(-sp.drag * dt));
      sp.sprite.position.addScaledVector(sp.vel, dt);
      sp.sprite.scale.setScalar(THREE.MathUtils.lerp(sp.startScale, sp.endScale, 1 - (1 - t) * (1 - t)));
      sp.mat.rotation += sp.rotSpeed * dt;
      sp.mat.opacity = sp.baseOpacity * (1 - t * t);
      if (sp.startColor && sp.endColor) sp.mat.color.copy(sp.startColor).lerp(sp.endColor, t);
    }
  }

  private updateDebris(dt: number): void {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.age += dt;
      if (d.age >= d.life) {
        this.scene.remove(d.mesh);
        d.mat.dispose();
        this.debris.splice(i, 1);
        continue;
      }
      d.vel.y -= 26 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.rotVel.x * dt;
      d.mesh.rotation.y += d.rotVel.y * dt;
      d.mesh.rotation.z += d.rotVel.z * dt;
      const gy = groundHeightAt(d.mesh.position.x, d.mesh.position.z) + 0.14;
      if (d.mesh.position.y < gy) {
        d.mesh.position.y = gy;
        d.vel.y *= -0.35;
        d.vel.x *= 0.6;
        d.vel.z *= 0.6;
      }
    }
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.life) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.age / sw.life;
      sw.mesh.scale.set(THREE.MathUtils.lerp(0.6, sw.maxRadius, 1 - (1 - t) * (1 - t)), 1, THREE.MathUtils.lerp(0.6, sw.maxRadius, 1 - (1 - t) * (1 - t)));
      sw.mat.opacity = 0.76 * (1 - t);
    }
  }

  private updateTracers(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.age += dt;
      if (tr.age >= tr.life) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        tr.mat.dispose();
        this.tracers.splice(i, 1);
        continue;
      }
      tr.mat.opacity = 0.96 * (1 - tr.age / tr.life);
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.age += dt;
      c.pos.y += dt * 3.8;
      if (c.age >= c.life) this.callouts.splice(i, 1);
    }
  }

  private updateTargetingVisuals(): void {
    const show = this.phase === 'playing' && this.aimValid;
    this.reticleGroup.visible = show;
    this.arcLine.visible = show && !this.airstrikeTargeting;
    if (!show) return;

    const def = SHELL_DEFS[this.selectedShell];
    const colorHex = this.airstrikeTargeting ? 0xff9e52 : this.funds >= def.cost ? def.hex : 0xff5248;
    const rad = this.airstrikeTargeting ? 14.5 : def.blastRadius;

    this.reticleMat.color.setHex(colorHex);
    this.arcMat.color.setHex(colorHex);
    this.reticleGroup.position.set(this.aimWorld.x, this.aimWorld.y + 0.28, this.aimWorld.z);
    _quat.setFromUnitVectors(_up, groundNormalAt(this.aimWorld.x, this.aimWorld.z, _v1));
    this.reticleGroup.quaternion.copy(_quat);
    this.reticleGroup.rotateY(this.elapsedClock * 0.28);
    this.reticleGroup.scale.setScalar(rad);

    if (!this.airstrikeTargeting) {
      const rig = this.howitzers[this.gunRotationIndex % this.howitzers.length];
      rig.muzzle.updateWorldMatrix(true, false);
      const start = rig.muzzle.getWorldPosition(_v2);
      const end = this.aimWorld;
      const dist = Math.hypot(end.x - start.x, end.z - start.z);
      const arch = def.arcHeight + Math.min(10, dist * 0.08);
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        _v3.lerpVectors(start, end, t);
        _v3.y += 4 * arch * t * (1 - t);
        this.arcPositions[i * 3] = _v3.x;
        this.arcPositions[i * 3 + 1] = _v3.y;
        this.arcPositions[i * 3 + 2] = _v3.z;
      }
      (this.arcLine.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      rig.yawPivot.rotation.y = THREE.MathUtils.damp(rig.yawPivot.rotation.y, Math.atan2(-(end.x - rig.group.position.x), -(end.z - rig.group.position.z)), 10, 0.016);
      rig.pitchPivot.rotation.x = def.id === 'ap' ? 0.16 : THREE.MathUtils.clamp(0.28 + dist * 0.004, 0.28, 0.68);
    }
  }

  private updateCamera(dt: number): void {
    const targetPos = _v1;
    const targetLook = _v2;

    if (this.phase === 'playing' && this.cameraMode === 'free') {
      _euler.set(this.freeCamPitch, this.freeCamYaw, 0, 'YXZ');
      _camForward.set(0, 0, -1).applyEuler(_euler).normalize();
      _camRight.crossVectors(_camForward, _up).normalize();

      const boost = this.keysHeld.has('shift') ? 2.2 : 1.0;
      const moveSpeed = 36 * boost * dt;
      if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) this.freeCamPos.addScaledVector(_camForward, moveSpeed);
      if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) this.freeCamPos.addScaledVector(_camForward, -moveSpeed);
      if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) this.freeCamPos.addScaledVector(_camRight, moveSpeed);
      if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) this.freeCamPos.addScaledVector(_camRight, -moveSpeed);
      if (this.keysHeld.has('x')) this.freeCamPos.y += moveSpeed * 0.85;
      if (this.keysHeld.has('z')) this.freeCamPos.y -= moveSpeed * 0.85;
      this.clampFreeCamPos();

      this.camCurrentPos.copy(this.freeCamPos);
      this.camCurrentLook.copy(this.freeCamPos).addScaledVector(_camForward, 24);
      this.camShake = THREE.MathUtils.damp(this.camShake, 0, 10, dt);
      this.camera.position.set(
        this.camCurrentPos.x + (Math.random() - 0.5) * this.camShake * 1.1,
        this.camCurrentPos.y + (Math.random() - 0.5) * this.camShake * 1.1,
        this.camCurrentPos.z
      );
      this.camera.lookAt(this.camCurrentLook);
    } else {
      if (this.phase === 'title') {
        const sway = Math.sin(this.elapsedClock * 0.14) * 18;
        targetPos.set(sway, 26 + Math.sin(this.elapsedClock * 0.22) * 2, 46);
        targetLook.set(-sway * 0.25, 4.0, -8);
      } else if (this.cameraMode === 'front') {
        const dist = 62 * this.camZoom;
        targetPos.set(this.camPanX + Math.sin(this.camYaw) * 42, 36 * this.camZoom, this.camPanZ + Math.cos(this.camYaw) * dist - 8);
        targetLook.set(this.camPanX, 2.0, this.camPanZ - 10);
      } else if (this.cameraMode === 'battery') {
        const dist = 54 * this.camZoom;
        targetPos.set(this.camPanX * 0.3 + Math.sin(this.camYaw) * 24, 21.5 * this.camZoom, Math.cos(this.camYaw) * dist);
        targetLook.set(this.camPanX * 0.5, 3.0, -8);
      } else {
        targetPos.set(this.camPanX + Math.sin(this.camYaw) * 16, 82 * this.camZoom, this.camPanZ + 22);
        targetLook.set(this.camPanX, 0, this.camPanZ - 12);
      }

      this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, targetPos.x, 4.6, dt);
      this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, targetPos.y, 4.6, dt);
      this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, targetPos.z, 4.6, dt);
      this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, targetLook.x, 5.4, dt);
      this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, targetLook.y, 5.4, dt);
      this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, targetLook.z, 5.4, dt);

      this.camShake = THREE.MathUtils.damp(this.camShake, 0, 10, dt);
      this.camera.position.set(
        this.camCurrentPos.x + (Math.random() - 0.5) * this.camShake * 1.4,
        this.camCurrentPos.y + (Math.random() - 0.5) * this.camShake * 1.4,
        this.camCurrentPos.z
      );
      this.camera.lookAt(this.camCurrentLook);
    }

    // Subtle texel-snapped shadow target follow to prevent shadow shimmering when flying
    if (this.sunLight && this.sunLight.castShadow) {
      const snap = 2.0;
      const focusX = this.cameraMode === 'free' ? THREE.MathUtils.clamp(this.camCurrentLook.x, -42, 42) : 0;
      const focusZ = this.cameraMode === 'free' ? THREE.MathUtils.clamp(this.camCurrentLook.z, -48, 22) : -6;
      const sx = Math.round(focusX / snap) * snap;
      const sz = Math.round(focusZ / snap) * snap;
      this.sunLight.target.position.set(sx, 2, sz);
      this.sunLight.position.set(sx + SUN_DIR.x * 138, 2 + SUN_DIR.y * 138, sz + SUN_DIR.z * 138);
    }
  }

  private emitHud(): void {
    const def = SHELL_DEFS[this.selectedShell];
    const reloadMax = Math.max(0.52, 1 - (this.gunLevel - 1) * 0.14) * def.reload;
    const reloadProgress = reloadMax > 0 ? THREE.MathUtils.clamp(1 - this.reloadTimer / reloadMax, 0, 1) : 1;

    let enemiesRemaining = 0;
    let alliesCount = 0;
    const blips: MinimapBlip[] = [];
    for (const u of this.units) {
      if (u.side === 'enemy') enemiesRemaining++;
      else alliesCount++;
      blips.push({ x: u.pos.x, z: u.pos.z, kind: u.type });
    }
    for (const q of this.spawnQueues) enemiesRemaining += q.remaining;

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const callouts: FloatingCallout[] = [];
    for (const c of this.callouts) {
      _proj.copy(c.pos).project(this.camera);
      if (_proj.z >= -1 && _proj.z <= 1) {
        callouts.push({
          id: c.id,
          text: c.text,
          color: c.color,
          x: (_proj.x * 0.5 + 0.5) * w,
          y: (-_proj.y * 0.5 + 0.5) * h,
          alpha: Math.max(0, 1 - c.age / c.life),
        });
      }
    }

    let targetDist: number | null = null;
    let targetFlightTime: number | null = null;
    let aimAzimuthDeg: number | null = null;
    let aimNorm: { x: number; z: number; r: number } | null = null;
    if (this.phase === 'playing' && this.aimValid) {
      const dx = this.aimWorld.x;
      const dz = this.aimWorld.z - 43.2;
      const d = Math.hypot(dx, dz);
      targetDist = Math.round(d * 8);
      targetFlightTime = Number(Math.max(0.42, d / def.flightSpeed).toFixed(2));
      aimAzimuthDeg = Math.round(((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360);
      aimNorm = { x: this.aimWorld.x, z: this.aimWorld.z, r: this.airstrikeTargeting ? 14.5 : def.blastRadius };
    }

    this.onHudUpdate({
      phase: this.phase,
      cameraMode: this.cameraMode,
      selectedShell: this.selectedShell,
      airstrikeTargeting: this.airstrikeTargeting,
      airstrikePoints: this.airstrikePoints,
      airstrikePointsNeeded: AIRSTRIKE_POINTS_NEEDED,
      airstrikeReady: this.airstrikePoints >= AIRSTRIKE_POINTS_NEEDED,
      funds: this.funds,
      incomePerSec: this.getCurrentIncomePerSec(),
      bunkerHp: Math.round(this.bunkerHp),
      maxBunkerHp: this.maxBunkerHp,
      wave: this.wave,
      waveTitle: getWaveDef(this.wave).title,
      waveActive: this.waveActive,
      intermissionTimer: Math.max(0, this.intermissionTimer),
      enemiesRemaining,
      alliesCount,
      reloadProgress,
      supportCooldowns: {
        squad: this.supportTimers.squad / SUPPORT_DEFS.squad.cooldown,
        allyTank: this.supportTimers.allyTank / SUPPORT_DEFS.allyTank.cooldown,
        allyKatyusha: this.supportTimers.allyKatyusha / SUPPORT_DEFS.allyKatyusha.cooldown,
      },
      gunLevel: this.gunLevel,
      gunUpgradeCost: this.getGunUpgradeCost(),
      repairCost: this.getRepairCost(),
      paused: this.paused,
      speedMultiplier: this.speedMultiplier,
      muted: this.sound.muted,
      targetDist,
      targetFlightTime,
      aimAzimuthDeg,
      aimNorm,
      sectors: this.sectors.map((s) => ({ ...s })),
      holdRemainingSec: this.holdRemainingSec,
      holdDurationSec: HOLD_DURATION_SECONDS,
      holdState: this.holdState,
      blips,
      endlessMode: this.endlessMode,
      stats: { ...this.stats },
      callouts,
      contextLost: this.contextLost,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.stepSimulation(dt);
    this.updateTargetingVisuals();
    this.updateCamera(dt);

    if (!this.contextLost) {
      if (this.composer && !this.isSoftwareGl) this.composer.render();
      else this.renderer.render(this.scene, this.camera);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearDynamicEntities();
    this.terrainMesh.geometry.dispose();
    (this.terrainMesh.material as THREE.Material).dispose();
    this.skyDome.dispose();
    this.waterRig.dispose();
    this.godRays.dispose();
    this.motePoints.geometry.dispose();
    (this.motePoints.material as THREE.Material).dispose();
    this.riverMistPoints.geometry.dispose();
    (this.riverMistPoints.material as THREE.Material).dispose();
    this.ashPoints.geometry.dispose();
    (this.ashPoints.material as THREE.Material).dispose();
    for (const r of this.rubbleObjects) this.scene.remove(r);
    this.rubbleObjects = [];
    this.colorGradePass?.dispose();
    this.fxaaPass?.dispose();
    this.composer?.dispose();
    this._debrisGeo.dispose();
    this.envTex.dispose();
    this.shellGeo.dispose();
    this.subGeo.dispose();
    this.bombGeo.dispose();
    this.casingGeo.dispose();
    this.clodGeo.dispose();
    this.ringGeo.dispose();
    this.craterGeo.dispose();
    this.barBgGeo.dispose();
    this.barFillGeo.dispose();
    this.reticleMat.dispose();
    this.arcMat.dispose();
    this.textures.dispose();
    this.materials.dispose();
    this.sound.dispose();

    this.renderer.dispose();
    if (dom.parentNode === this.container) this.container.removeChild(dom);
  }
}
