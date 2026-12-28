export type ShellId = 'he' | 'ap' | 'airburst' | 'barrage';

export type SupportId = 'squad' | 'allyTank' | 'allyKatyusha';

export type EnemyType = 'infantry' | 'halftrack' | 'tank' | 'rocket';

export type GamePhase = 'title' | 'playing' | 'victory' | 'defeat';

export type CameraMode = 'front' | 'battery' | 'command' | 'free';

export const HOLD_DURATION_SECONDS = 180; // 3:00 hold-the-point objective until Allied relief arrives
export const AIRSTRIKE_POINTS_NEEDED = 480; // Points required to charge the airplane airstrike button

export interface ShellDef {
  id: ShellId;
  key: string;
  name: string;
  shortTag: string;
  cost: number;
  damage: number;
  armorBonus: number;
  blastRadius: number;
  flightSpeed: number;
  arcHeight: number;
  reload: number;
  salvoCount: number;
  color: string;
  hex: number;
}

export const SHELL_ORDER: ShellId[] = ['he', 'ap', 'airburst', 'barrage'];

export const SHELL_DEFS: Record<ShellId, ShellDef> = {
  he: {
    id: 'he',
    key: '1',
    name: 'ОФ 152мм',
    shortTag: 'Фугас',
    cost: 20,
    damage: 112,
    armorBonus: 0.88,
    blastRadius: 8.2,
    flightSpeed: 42,
    arcHeight: 15,
    reload: 0.76,
    salvoCount: 1,
    color: '#ffb454',
    hex: 0xffb454,
  },
  ap: {
    id: 'ap',
    key: '2',
    name: 'ОБПС',
    shortTag: 'Бронебойный',
    cost: 35,
    damage: 270,
    armorBonus: 1.85,
    blastRadius: 3.8,
    flightSpeed: 72,
    arcHeight: 5.8,
    reload: 0.92,
    salvoCount: 1,
    color: '#6ce2ff',
    hex: 0x6ce2ff,
  },
  airburst: {
    id: 'airburst',
    key: '3',
    name: 'Шрапнель',
    shortTag: 'Кассетный',
    cost: 65,
    damage: 84,
    armorBonus: 0.68,
    blastRadius: 14.8,
    flightSpeed: 45,
    arcHeight: 22,
    reload: 1.12,
    salvoCount: 1,
    color: '#ff7d6b',
    hex: 0xff7d6b,
  },
  barrage: {
    id: 'barrage',
    key: '4',
    name: 'Залп ×6',
    shortTag: 'Огневой вал',
    cost: 120,
    damage: 114,
    armorBonus: 1.18,
    blastRadius: 8.6,
    flightSpeed: 39,
    arcHeight: 21,
    reload: 1.6,
    salvoCount: 6,
    color: '#6cff98',
    hex: 0x6cff98,
  },
};

export interface SupportDef {
  id: SupportId;
  key: string;
  name: string;
  cost: number;
  cooldown: number;
  accent: string;
}

export const SUPPORT_ORDER: SupportId[] = ['squad', 'allyTank', 'allyKatyusha'];

export const SUPPORT_DEFS: Record<SupportId, SupportDef> = {
  squad: { id: 'squad', key: 'Q', name: 'Взвод пехоты', cost: 65, cooldown: 4.0, accent: '#6cff98' },
  allyTank: { id: 'allyTank', key: 'E', name: 'Танк Т-34', cost: 135, cooldown: 6.5, accent: '#8ad8ff' },
  allyKatyusha: { id: 'allyKatyusha', key: 'F', name: 'Катюша БМ-13', cost: 165, cooldown: 9.0, accent: '#ffd068' },
};

export interface SectorState {
  id: string;
  name: string;
  x: number;
  z: number;
  owner: 'ally' | 'neutral' | 'enemy';
  capture: number; // -1 (enemy) .. +1 (ally)
  isPrimary?: boolean;
}

export interface WaveSpawnGroup {
  type: EnemyType;
  count: number;
  interval: number;
  laneSpread: number;
  delay: number;
}

export interface WaveDef {
  number: number;
  title: string;
  bonus: number;
  groups: WaveSpawnGroup[];
}

export const TOTAL_CAMPAIGN_WAVES = 6;

export const BASE_WAVES: WaveDef[] = [
  {
    number: 1,
    title: 'Разведка боем',
    bonus: 110,
    groups: [
      { type: 'infantry', count: 14, interval: 0.8, laneSpread: 34, delay: 0.4 },
      { type: 'halftrack', count: 3, interval: 3.6, laneSpread: 22, delay: 2.2 },
      { type: 'tank', count: 1, interval: 5.0, laneSpread: 12, delay: 6.5 },
    ],
  },
  {
    number: 2,
    title: 'Штурм переправы',
    bonus: 145,
    groups: [
      { type: 'infantry', count: 18, interval: 0.65, laneSpread: 44, delay: 0.4 },
      { type: 'halftrack', count: 5, interval: 2.9, laneSpread: 32, delay: 1.5 },
      { type: 'tank', count: 3, interval: 4.1, laneSpread: 28, delay: 4.5 },
      { type: 'rocket', count: 1, interval: 5.0, laneSpread: 24, delay: 7.5 },
    ],
  },
  {
    number: 3,
    title: 'Танковый кулак',
    bonus: 180,
    groups: [
      { type: 'tank', count: 5, interval: 3.4, laneSpread: 40, delay: 0.6 },
      { type: 'infantry', count: 24, interval: 0.52, laneSpread: 48, delay: 0.8 },
      { type: 'rocket', count: 2, interval: 4.6, laneSpread: 34, delay: 2.4 },
      { type: 'halftrack', count: 5, interval: 2.7, laneSpread: 36, delay: 3.2 },
    ],
  },
  {
    number: 4,
    title: 'Ракетная бригада',
    bonus: 220,
    groups: [
      { type: 'rocket', count: 3, interval: 4.4, laneSpread: 36, delay: 1.0 },
      { type: 'tank', count: 5, interval: 3.1, laneSpread: 44, delay: 1.2 },
      { type: 'infantry', count: 28, interval: 0.46, laneSpread: 52, delay: 0.6 },
      { type: 'halftrack', count: 6, interval: 2.4, laneSpread: 38, delay: 3.0 },
    ],
  },
  {
    number: 5,
    title: 'Битва за церковь',
    bonus: 270,
    groups: [
      { type: 'tank', count: 8, interval: 2.5, laneSpread: 48, delay: 0.5 },
      { type: 'rocket', count: 4, interval: 3.8, laneSpread: 42, delay: 1.5 },
      { type: 'infantry', count: 34, interval: 0.38, laneSpread: 56, delay: 0.8 },
      { type: 'halftrack', count: 7, interval: 2.1, laneSpread: 42, delay: 2.4 },
    ],
  },
  {
    number: 6,
    title: 'Генеральный штурм',
    bonus: 360,
    groups: [
      { type: 'tank', count: 10, interval: 2.1, laneSpread: 54, delay: 0.4 },
      { type: 'rocket', count: 5, interval: 3.2, laneSpread: 48, delay: 1.2 },
      { type: 'halftrack', count: 8, interval: 1.9, laneSpread: 46, delay: 1.5 },
      { type: 'infantry', count: 40, interval: 0.32, laneSpread: 60, delay: 0.6 },
    ],
  },
];

export function getWaveDef(waveNumber: number): WaveDef {
  if (waveNumber <= BASE_WAVES.length) return BASE_WAVES[waveNumber - 1];
  const extra = waveNumber - BASE_WAVES.length;
  return {
    number: waveNumber,
    title: `Контрнаступление ${waveNumber}`,
    bonus: 400 + extra * 65,
    groups: [
      { type: 'tank', count: 10 + extra * 2, interval: Math.max(1.5, 2.0 - extra * 0.1), laneSpread: 56, delay: 0.4 },
      { type: 'rocket', count: 5 + extra, interval: Math.max(2.2, 3.0 - extra * 0.14), laneSpread: 50, delay: 1.2 },
      { type: 'halftrack', count: 8 + extra * 2, interval: Math.max(1.4, 1.8 - extra * 0.08), laneSpread: 48, delay: 1.4 },
      { type: 'infantry', count: 42 + extra * 6, interval: 0.26, laneSpread: 62, delay: 0.5 },
    ],
  };
}

export interface BattleStats {
  kills: number;
  armorHits: number;
  shotsFired: number;
  shotsHit: number;
  fundsEarned: number;
  waveReached: number;
  bestWave: number;
  bestScore: number;
  score: number;
  alliesDeployed: number;
  airstrikesCalled: number;
}

export interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number;
  alpha: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: EnemyType | 'allyInfantry' | 'allyTank' | 'allyKatyusha';
}

export type HoldState = 'holding' | 'contested' | 'lost' | 'arrived';

export interface HudSnapshot {
  phase: GamePhase;
  cameraMode: CameraMode;
  selectedShell: ShellId;
  airstrikeTargeting: boolean;
  airstrikePoints: number;
  airstrikePointsNeeded: number;
  airstrikeReady: boolean;
  funds: number;
  incomePerSec: number;
  bunkerHp: number;
  maxBunkerHp: number;
  wave: number;
  waveTitle: string;
  waveActive: boolean;
  intermissionTimer: number;
  enemiesRemaining: number;
  alliesCount: number;
  reloadProgress: number;
  supportCooldowns: Record<SupportId, number>; // 0..1 remaining
  gunLevel: number;
  gunUpgradeCost: number;
  repairCost: number;
  paused: boolean;
  speedMultiplier: 1 | 2;
  muted: boolean;
  targetDist: number | null;
  targetFlightTime: number | null;
  aimAzimuthDeg: number | null;
  aimNorm: { x: number; z: number; r: number } | null;
  sectors: SectorState[];
  holdRemainingSec: number;
  holdDurationSec: number;
  holdState: HoldState;
  blips: MinimapBlip[];
  endlessMode: boolean;
  stats: BattleStats;
  callouts: FloatingCallout[];
  contextLost: boolean;
}
