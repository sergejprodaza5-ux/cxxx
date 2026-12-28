import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  FastForward,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { ArtilleryEngine } from './game/engine';
import {
  BUNKER_POS,
  HOWITZER_SLOTS,
  riverCenterZ,
  roadCenterAt,
  SECTOR_DEFS,
  TRENCH_Z,
} from './game/terrain';
import {
  type CameraMode,
  type HoldState,
  type HudSnapshot,
  SHELL_DEFS,
  SHELL_ORDER,
  type ShellId,
  SUPPORT_DEFS,
  SUPPORT_ORDER,
  type SupportId,
} from './game/types';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function holdStatusMeta(state: HoldState): { label: string; color: string } {
  if (state === 'holding') return { label: 'Удерживаем', color: '#5ef090' };
  if (state === 'contested') return { label: 'Оспаривается!', color: '#f6c960' };
  if (state === 'lost') return { label: 'Захвачена!', color: '#ff685e' };
  return { label: 'Подкрепление здесь!', color: '#7ef7a5' };
}

function ShellIcon({ id, color }: { id: ShellId; color: string }) {
  if (id === 'he') {
    return (
      <svg viewBox="0 0 28 36" className="h-8 w-7 shrink-0" aria-hidden="true">
        <path d="M14 2C19 7 21 13 21 18V32H7V18C7 13 9 7 14 2Z" fill="none" stroke={color} strokeWidth="1.9" />
        <line x1="7" y1="22" x2="21" y2="22" stroke={color} strokeWidth="1.6" />
        <rect x="9" y="25" width="10" height="4" fill={color} fillOpacity="0.45" />
      </svg>
    );
  }
  if (id === 'ap') {
    return (
      <svg viewBox="0 0 28 36" className="h-8 w-7 shrink-0" aria-hidden="true">
        <path d="M14 2L17 12V28L22 33H6L11 28V12L14 2Z" fill="none" stroke={color} strokeWidth="1.9" />
        <line x1="14" y1="4" x2="14" y2="31" stroke={color} strokeWidth="1.6" strokeOpacity="0.7" />
        <path d="M10 17H18" stroke={color} strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'airburst') {
    return (
      <svg viewBox="0 0 28 36" className="h-8 w-7 shrink-0" aria-hidden="true">
        <circle cx="14" cy="11" r="4.2" fill={color} fillOpacity="0.5" stroke={color} strokeWidth="1.7" />
        <path d="M14 17V29M10 16L4 27M18 16L24 27M12 17L8 31M16 17L20 31" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 36" className="h-8 w-7 shrink-0" aria-hidden="true">
      {[5, 11, 17, 23].map((x, idx) => (
        <g key={x}>
          <path d={`M${x} ${6 + (idx % 2) * 3}V28`} stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <path d={`M${x - 2} ${9 + (idx % 2) * 3}L${x} ${5 + (idx % 2) * 3}L${x + 2} ${9 + (idx % 2) * 3}`} fill={color} />
        </g>
      ))}
    </svg>
  );
}

/** Dedicated circular Airplane Airstrike button charged by combat score. */
function AirstrikePlaneButton({
  points,
  needed,
  ready,
  targeting,
  onClick,
}: {
  points: number;
  needed: number;
  ready: boolean;
  targeting: boolean;
  onClick: () => void;
}) {
  const ratio = Math.max(0, Math.min(1, points / needed));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - ratio);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!ready && !targeting}
      className={`airstrike-fab focus-ring ${ready ? 'ready' : ''} ${targeting ? 'targeting' : ''}`}
      title={ready ? 'Вызвать авиаудар (R)' : `Накопите ${needed} очков для авиаудара (${points}/${needed})`}
      aria-label={ready ? 'Вызвать авиаудар' : `Заряд авиаудара ${Math.round(ratio * 100)}%`}
    >
      <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 78 78" aria-hidden="true">
        <circle cx="39" cy="39" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.2" />
        <circle
          cx="39"
          cy="39"
          r={r}
          fill="none"
          stroke={targeting ? '#ff6e3a' : ready ? '#ffbe4a' : '#8fd6a6'}
          strokeWidth="3.5"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>

      <svg viewBox="0 0 36 36" className="h-8 w-8" fill="currentColor" aria-hidden="true">
        <path d="M18 2L20.6 9.5L21 15L34 19.5V22.5L21 20.5L20.4 28.5L25 31.5V34L18 32L11 34V31.5L15.6 28.5L15 20.5L2 22.5V19.5L15 15L15.4 9.5L18 2Z" />
      </svg>

      <span className="mt-0.5 font-mono text-[9px] font-bold tracking-wider uppercase tabular-nums">
        {targeting ? 'ОТМЕНА' : ready ? '[R] ГОТОВ' : `${Math.round(ratio * 100)}%`}
      </span>
    </button>
  );
}

const MINIMAP_X_MIN = -62;
const MINIMAP_X_SPAN = 124;
const MINIMAP_Z_MIN = -82;
const MINIMAP_Z_SPAN = 130;
const MINIMAP_SIZE = 144;

function sectorOwnerColor(owner: 'ally' | 'neutral' | 'enemy'): string {
  if (owner === 'ally') return '#5ef090';
  if (owner === 'enemy') return '#ff5e52';
  return '#e6dfd0';
}

function TacticalMinimap({ hud }: { hud: HudSnapshot }) {
  const mapX = (x: number) => ((x - MINIMAP_X_MIN) / MINIMAP_X_SPAN) * MINIMAP_SIZE;
  const mapY = (z: number) => ((z - MINIMAP_Z_MIN) / MINIMAP_Z_SPAN) * MINIMAP_SIZE;

  const { roadPath, riverPath } = useMemo(() => {
    const mx = (x: number) => ((x - MINIMAP_X_MIN) / MINIMAP_X_SPAN) * MINIMAP_SIZE;
    const my = (z: number) => ((z - MINIMAP_Z_MIN) / MINIMAP_Z_SPAN) * MINIMAP_SIZE;
    const rPts: string[] = [];
    for (let z = -80; z <= 36; z += 4) {
      rPts.push(`${z === -80 ? 'M' : 'L'}${mx(roadCenterAt(z)).toFixed(1)},${my(z).toFixed(1)}`);
    }
    const wPts: string[] = [];
    for (let x = -62; x <= 62; x += 4) {
      wPts.push(`${x === -62 ? 'M' : 'L'}${mx(x).toFixed(1)},${my(riverCenterZ(x)).toFixed(1)}`);
    }
    return { roadPath: rPts.join(' '), riverPath: wPts.join(' ') };
  }, []);

  const trenchY = mapY(TRENCH_Z);
  const laneY = mapY(-3);

  return (
    <div className="hud-panel hidden rounded-[5px] p-1.5 md:block">
      <svg
        viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}
        className="h-[138px] w-[138px] rounded-[3px] bg-[#161e16]"
        aria-label="Тактическая карта"
      >
        {[36, 72, 108].map((p) => (
          <g key={p} stroke="rgba(180,200,175,0.08)" strokeWidth="1">
            <line x1={p} y1={0} x2={p} y2={MINIMAP_SIZE} />
            <line x1={0} y1={p} x2={MINIMAP_SIZE} y2={p} />
          </g>
        ))}

        <path d={riverPath} fill="none" stroke="#3c7f9e" strokeWidth="6" strokeOpacity="0.68" />
        <line x1={mapX(-44)} y1={laneY} x2={mapX(44)} y2={laneY} stroke="#a6906c" strokeWidth="2.4" strokeOpacity="0.58" />
        <path d={roadPath} fill="none" stroke="#b39a72" strokeWidth="3.4" strokeOpacity="0.82" />
        <line x1={mapX(-28)} y1={trenchY} x2={mapX(28)} y2={trenchY} stroke="#d6c08e" strokeWidth="1.6" strokeDasharray="3 2" />

        {(hud.sectors.length > 0 ? hud.sectors : SECTOR_DEFS.map((d) => ({ ...d, owner: 'neutral' as const }))).map((sec) => {
          const cx = mapX(sec.x);
          const cy = mapY(sec.z);
          const col = sectorOwnerColor(sec.owner);
          return (
            <g key={sec.id}>
              <circle
                cx={cx}
                cy={cy}
                r={sec.isPrimary ? 10 : 7}
                fill={col}
                fillOpacity={sec.isPrimary ? 0.24 : 0.14}
                stroke={sec.isPrimary ? '#f4c960' : col}
                strokeWidth={sec.isPrimary ? 1.8 : 1.2}
              />
              <circle cx={cx} cy={cy} r="2" fill={col} />
            </g>
          );
        })}

        <rect x={mapX(BUNKER_POS.x) - 5} y={mapY(BUNKER_POS.z) - 3} width="10" height="6" fill="#6cff98" />
        {HOWITZER_SLOTS.map(([hx, hz], idx) => (
          <circle key={idx} cx={mapX(hx)} cy={mapY(hz)} r="2.8" fill="#f4c960" />
        ))}

        {hud.aimNorm && (
          <circle
            cx={mapX(hud.aimNorm.x)}
            cy={mapY(hud.aimNorm.z)}
            r={Math.max(4, (hud.aimNorm.r / MINIMAP_X_SPAN) * MINIMAP_SIZE)}
            fill={hud.airstrikeTargeting ? 'rgba(255,158,82,0.25)' : 'rgba(108,255,152,0.14)'}
            stroke={hud.airstrikeTargeting ? '#ff9e52' : SHELL_DEFS[hud.selectedShell].color}
            strokeWidth="1.4"
          />
        )}

        {hud.blips.map((b, i) => {
          const cx = mapX(b.x);
          const cy = mapY(b.z);
          if (b.kind === 'allyInfantry') return <circle key={i} cx={cx} cy={cy} r="1.8" fill="#6cff98" />;
          if (b.kind === 'allyTank') {
            return (
              <polygon
                key={i}
                points={`${cx},${cy - 3.6} ${cx + 3.6},${cy} ${cx},${cy + 3.6} ${cx - 3.6},${cy}`}
                fill="#55e8a6"
                stroke="#0f2918"
                strokeWidth="0.6"
              />
            );
          }
          if (b.kind === 'allyKatyusha') {
            return (
              <polygon
                key={i}
                points={`${cx},${cy - 3.8} ${cx + 3.4},${cy + 3} ${cx - 3.4},${cy + 3}`}
                fill="#ffd068"
                stroke="#1c2414"
                strokeWidth="0.6"
              />
            );
          }
          if (b.kind === 'infantry') return <circle key={i} cx={cx} cy={cy} r="1.7" fill="#d8dde0" />;
          if (b.kind === 'halftrack') return <rect key={i} x={cx - 2.2} y={cy - 2.2} width="4.4" height="4.4" fill="#ffbe55" />;
          if (b.kind === 'tank') {
            return (
              <polygon
                key={i}
                points={`${cx},${cy - 3.5} ${cx + 3.5},${cy} ${cx},${cy + 3.5} ${cx - 3.5},${cy}`}
                fill="#ff5e52"
              />
            );
          }
          return <polygon key={i} points={`${cx},${cy - 3.8} ${cx + 3.4},${cy + 3} ${cx - 3.4},${cy + 3}`} fill="#ff9238" />;
        })}
      </svg>
    </div>
  );
}

const CAMERA_MODES: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'front', label: 'Фронт' },
  { id: 'battery', label: 'Батарея' },
  { id: 'command', label: 'Штаб' },
  { id: 'free', label: 'Свободн.' },
];

function SupportIcon({ id }: { id: SupportId }) {
  if (id === 'squad') return <Users className="h-3.5 w-3.5 text-[#6cff98]" />;
  if (id === 'allyTank') return <Shield className="h-3.5 w-3.5 text-[#8ad8ff]" />;
  return <Flame className="h-3.5 w-3.5 text-[#ffd068]" />;
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArtilleryEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new ArtilleryEngine(el, (snapshot) => setHud(snapshot));
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const accuracy =
    hud && hud.stats.shotsFired > 0
      ? Math.round((hud.stats.shotsHit / hud.stats.shotsFired) * 100)
      : 0;

  const hpPct = hud ? Math.max(0, Math.min(100, (hud.bunkerHp / hud.maxBunkerHp) * 100)) : 100;
  const holdPct = hud
    ? Math.max(0, Math.min(100, ((hud.holdDurationSec - hud.holdRemainingSec) / hud.holdDurationSec) * 100))
    : 0;
  const holdMeta = hud ? holdStatusMeta(hud.holdState) : { label: '', color: '#5ef090' };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#121713] select-none">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="h-full w-full" aria-label="Поле боя Железный хребет" />

      {/* Floating 3D-projected hit/reward callouts */}
      {hud && hud.phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {hud.callouts.map((c) => (
            <div
              key={c.id}
              className="absolute font-mono text-xs font-semibold tracking-tight whitespace-nowrap"
              style={{
                left: `${c.x}px`,
                top: `${c.y}px`,
                color: c.color,
                opacity: c.alpha,
                transform: 'translate(-50%, -50%)',
                textShadow: '0 2px 6px rgba(0,0,0,0.92)',
              }}
            >
              {c.text}
            </div>
          ))}
        </div>
      )}

      {/* WebGL context lost notice */}
      {hud?.contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 px-6">
          <div className="hud-panel max-w-sm rounded-md p-6 text-center">
            <h2 className="font-display text-2xl font-bold text-[#f4c960]">Потерян контекст графики</h2>
            <p className="mt-2 text-sm text-[#c7bfb0]">
              Восстанавливаем отображение автоматически. При задержке обновите страницу.
            </p>
          </div>
        </div>
      )}

      {/* OPEN CINEMATIC TITLE SCREEN over live combined-arms skirmish */}
      {hud && hud.phase === 'title' && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-8 md:p-14"
          style={{
            background:
              'linear-gradient(112deg, rgba(10, 14, 11, 0.76) 0%, rgba(10, 14, 11, 0.30) 42%, rgba(10, 14, 11, 0) 70%)',
          }}
        >
          <div className="pointer-events-auto max-w-lg pt-2">
            <div className="font-mono text-xs font-medium tracking-wider text-[#f4c960]">
              Операция «Переправа» · Удержание рубежа
            </div>
            <h1
              className="font-display mt-1.5 text-6xl font-bold leading-[0.92] tracking-tight text-[#f7f2e6] md:text-8xl"
              style={{ textWrap: 'balance', textShadow: '0 4px 22px rgba(0,0,0,0.45)' }}
            >
              Железный хребет
            </h1>
            <div className="mt-3 h-px w-24 bg-[#f4c960]/70" />
            <p
              className="mt-4 max-w-md text-sm leading-relaxed text-[#e8e1d2]"
              style={{ textShadow: '0 1px 8px rgba(0,0,0,0.65)' }}
            >
              Удержите ключевую переправу у готического собора до подхода союзной колонны. Используйте гаубицы, танки Т-34, «Катюши» БМ-13 и копите очки на бомбардировочный авиаудар.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="focus-ring inline-flex cursor-pointer items-center gap-2.5 rounded-[4px] border border-[#6cff98] bg-[#1e5c35] px-7 py-3 font-sans text-sm font-bold text-[#f6fff9] transition-colors hover:bg-[#277845] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                Начать оборону
              </button>

              {hud.stats.bestScore > 0 && (
                <div className="font-mono text-xs text-[#f4c960] tabular-nums">
                  Рекорд {hud.stats.bestScore.toLocaleString()} · Волна {hud.stats.bestWave}
                </div>
              )}
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[11.5px] text-[#efe9dc]/90"
            style={{ textShadow: '0 1px 8px rgba(0,0,0,0.85)' }}
          >
            <span>ЛКМ · Огонь</span>
            <span>WASD · Камера</span>
            <span>ПКМ · Поворот</span>
            <span>Пробел · Режим камеры</span>
            <span>1–4 · Снаряды</span>
            <span>Q/E/F · Пехота / Т-34 / Катюша</span>
            <span>R · Авиаудар</span>
          </div>
        </div>
      )}

      {/* ACTIVE PLAYING HUD */}
      {hud && hud.phase === 'playing' && (
        <>
          {/* Top Bar */}
          <div className="pointer-events-none absolute top-4 left-4 right-4 z-20 flex items-start justify-between gap-3">
            {/* Top-Left Status Cluster */}
            <div className="hud-panel pointer-events-auto flex flex-wrap items-center gap-4 rounded-[5px] px-4 py-2.5">
              <div>
                <div className="text-[11px] font-medium text-[#b5bfb6]">Штаб</div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2 w-24 overflow-hidden rounded-[2px] bg-black/55">
                    <div
                      className="h-full origin-left transition-transform duration-150"
                      style={{
                        transform: `scaleX(${hpPct / 100})`,
                        backgroundColor: hpPct > 55 ? '#5ef090' : hpPct > 28 ? '#f6c960' : '#ff685e',
                      }}
                    />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#f0eadc] tabular-nums">
                    {Math.round(hpPct)}%
                  </span>
                </div>
              </div>

              <div className="h-7 w-px bg-[#d6c08e]/20" />

              <div>
                <div className="text-[11px] font-medium text-[#b5bfb6]">Резерв</div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-lg font-semibold leading-tight text-[#f4c960]">${hud.funds}</span>
                  <span className="text-[10.5px] font-medium text-[#86e8a4]">+${hud.incomePerSec}/с</span>
                </div>
              </div>

              <div className="h-7 w-px bg-[#d6c08e]/20" />

              <div>
                <div className="text-[11px] font-medium text-[#b5bfb6]">Волна {hud.wave}</div>
                <div className="font-sans text-xs font-semibold text-[#f0eadc] whitespace-nowrap">
                  {hud.waveActive ? `${hud.enemiesRemaining} враг.` : `Через ${Math.ceil(hud.intermissionTimer)} с`}
                </div>
              </div>

              <div className="hidden h-7 w-px bg-[#d6c08e]/20 sm:block" />

              <div className="hidden sm:block">
                <div className="text-[11px] font-medium text-[#b5bfb6]">Свои</div>
                <div className="font-mono text-sm font-semibold leading-tight text-[#6cff98] tabular-nums">
                  {hud.alliesCount}
                </div>
              </div>
            </div>

            {/* Top-Center: PRIMARY HOLD-THE-POINT RELIEF TIMER + 3 Sectors */}
            <div className="hidden flex-col items-center gap-1.5 lg:flex">
              {!hud.endlessMode ? (
                <div className="hud-panel min-w-[290px] rounded-[5px] px-4 py-2">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[10.5px] font-semibold tracking-wide text-[#f4c960] uppercase">
                        Удержать переправу до союзников
                      </div>
                      <div className="font-mono text-[11px] font-semibold" style={{ color: holdMeta.color }}>
                        {holdMeta.label}
                      </div>
                    </div>
                    <div className="font-display text-3xl font-bold leading-none text-[#f7f2e6] tabular-nums">
                      {formatClock(hud.holdRemainingSec)}
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-[2px] bg-black/55">
                    <div
                      className="h-full origin-left transition-all duration-150"
                      style={{
                        width: `${hud.holdState === 'arrived' ? 100 : holdPct}%`,
                        backgroundColor: holdMeta.color,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="hud-panel rounded-[5px] px-4 py-1.5 font-mono text-xs font-semibold text-[#7ef7a5]">
                  Бесконечная оборона · Волна {hud.wave}
                </div>
              )}

              <div className="hud-panel flex items-center gap-1.5 rounded-[5px] p-1">
                {hud.sectors.map((sec) => {
                  const col = sectorOwnerColor(sec.owner);
                  const fillPct = Math.round(((sec.capture + 1) / 2) * 100);
                  const ownerLabel = sec.owner === 'ally' ? 'Наш' : sec.owner === 'enemy' ? 'Враг' : 'Спорн.';
                  return (
                    <div key={sec.id} className={`sector-cell ${sec.isPrimary ? 'primary' : ''}`}>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
                        <span className="text-[#ede6d7]">{sec.name}</span>
                        <span className="font-mono text-[9px]" style={{ color: col }}>
                          {ownerLabel}
                        </span>
                      </div>
                      <div className="mt-1 h-[3px] w-full overflow-hidden rounded-[1px] bg-[#ff5e52]/40">
                        <div
                          className="h-full transition-all duration-150"
                          style={{
                            width: `${fillPct}%`,
                            backgroundColor: sec.owner === 'neutral' ? '#e6dfd0' : '#5ef090',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {hud.airstrikeTargeting && (
                <div className="rounded-[4px] border border-[#ff9e52] bg-[#3a1d0c]/95 px-3.5 py-1 font-mono text-xs font-semibold text-[#ffe0bd]">
                  Кликните зону для бомбардировки · Esc отмена
                </div>
              )}

              {hud.cameraMode === 'free' && (
                <div className="hud-panel rounded-[4px] px-3 py-1 font-mono text-[10.5px] font-medium text-[#e8e1d2]">
                  Свободная камера · ЛКМ/ПКМ: обзор · WASD: полёт · Z/X: высота · Shift: ускор. · Клик: огонь
                </div>
              )}
            </div>

            {/* Top-Right Controls + Live Tactical Minimap */}
            <div className="pointer-events-auto flex flex-col items-end gap-2.5">
              <div className="flex flex-wrap items-center justify-end gap-2">
                {!hud.waveActive && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.callNextWaveEarly()}
                    className="arty-mini-btn focus-ring"
                    style={{ borderColor: 'rgba(108,255,152,0.58)', color: '#bafad0' }}
                  >
                    Следующая волна
                  </button>
                )}

                <div className="cam-seg" role="group" aria-label="Режим камеры">
                  {CAMERA_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => engineRef.current?.setCameraMode(m.id)}
                      className={`cam-seg-btn focus-ring ${hud.cameraMode === m.id ? 'active' : ''}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleSpeed()}
                  className="arty-mini-btn focus-ring"
                  title="Скорость боя"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  {hud.speedMultiplier}x
                </button>

                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="arty-mini-btn focus-ring"
                  title="Пауза (P)"
                >
                  {hud.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMute()}
                  className="arty-mini-btn focus-ring"
                  aria-label={hud.muted ? 'Включить звук' : 'Выключить звук'}
                  title="Звук (M)"
                >
                  {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>

              <TacticalMinimap hud={hud} />
            </div>
          </div>

          {/* Compact Hold-the-Point badge on smaller viewports */}
          {!hud.endlessMode && (
            <div className="pointer-events-none fixed top-20 left-1/2 z-20 -translate-x-1/2 hud-panel flex items-center gap-3 rounded-[4px] px-3 py-1 lg:hidden">
              <span className="font-mono text-[10.5px] font-semibold" style={{ color: holdMeta.color }}>
                {holdMeta.label}
              </span>
              <span className="font-display text-xl font-bold text-[#f7f2e6] tabular-nums">
                {formatClock(hud.holdRemainingSec)}
              </span>
            </div>
          )}

          {/* Pause Overlay */}
          {hud.paused && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="hud-panel pointer-events-auto rounded-md px-9 py-6 text-center">
                <h2 className="font-display text-4xl font-bold text-[#f4c960]">Пауза</h2>
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="focus-ring mt-4 cursor-pointer rounded-[4px] border border-[#6cff98] bg-[#1e5c35] px-6 py-2 text-xs font-bold text-[#f4fff7] hover:bg-[#277845]"
                >
                  Продолжить бой
                </button>
              </div>
            </div>
          )}

          {/* Collapsible Bottom Ordnance Deck + Dedicated Airplane Airstrike Button */}
          <div
            className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out"
            style={{
              transform: dockCollapsed
                ? 'translate(-50%, calc(100% - 26px))'
                : 'translate(-50%, 0)',
              maxWidth: 'min(1060px, 97vw)',
            }}
          >
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="hud-panel pointer-events-auto mb-1.5 inline-flex cursor-pointer items-center gap-1 rounded-t-[4px] px-3 py-1 text-[11px] font-medium text-[#cbd4cc] hover:text-white"
            >
              {dockCollapsed ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {dockCollapsed ? 'Показать панель' : 'Скрыть панель'}
            </button>

            <div className="pointer-events-auto flex items-center gap-3">
              <div className="flex flex-col items-center gap-2">
                <div className="arty-shells flex-wrap justify-center">
                  {SHELL_ORDER.map((id) => {
                    const s = SHELL_DEFS[id];
                    const active = hud.selectedShell === id && !hud.airstrikeTargeting;
                    const cantAfford = hud.funds < s.cost;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => engineRef.current?.selectShell(id)}
                        className={`shell-btn focus-ring ${active ? 'active' : ''} ${cantAfford ? 'cant-afford' : ''}`}
                      >
                        <ShellIcon id={id} color={cantAfford ? '#ff7c72' : s.color} />
                        <div>
                          <span className="sh-key">[{s.key}] {s.shortTag}</span>
                          <span className="sh-name" style={{ color: active ? '#f6fff8' : '#f0eadc' }}>
                            {s.name}
                          </span>
                          <span className="sh-cost">
                            ${s.cost}{cantAfford ? ' · Не хватает' : ''}
                          </span>
                        </div>
                        {active && (
                          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/50">
                            <div
                              className="h-full origin-left bg-[#6cff98]"
                              style={{ transform: `scaleX(${hud.reloadProgress})` }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Combined-Arms Reinforcements (Infantry, T-34, Katyusha BM-13) & Battery Upgrades */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {SUPPORT_ORDER.map((id) => {
                    const def = SUPPORT_DEFS[id];
                    const cd = hud.supportCooldowns[id];
                    const cantAfford = hud.funds < def.cost;
                    const disabled = cantAfford || cd > 0;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => engineRef.current?.callSupport(id)}
                        disabled={disabled}
                        className="support-btn focus-ring"
                      >
                        <SupportIcon id={id} />
                        <span className="font-mono text-[10.5px] text-[#9de8b2]">[{def.key}]</span>
                        <span>{def.name}</span>
                        <span className="font-mono text-[#f4c960] tabular-nums">${def.cost}</span>
                        {cd > 0 && (
                          <div className="support-cd">
                            <div
                              className="support-cd-fill"
                              style={{
                                transform: `scaleX(${1 - cd})`,
                                backgroundColor: def.accent,
                              }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}

                  <div className="hidden h-5 w-px bg-[#d6c08e]/22 sm:block" />

                  <button
                    type="button"
                    onClick={() => engineRef.current?.repairBunker()}
                    disabled={hud.funds < hud.repairCost || hud.bunkerHp >= hud.maxBunkerHp}
                    className="arty-mini-btn focus-ring"
                  >
                    <Wrench className="h-3.5 w-3.5 text-[#9de8b2]" />
                    <span>Ремонт +400</span>
                    <span className="font-mono text-[#f4c960] tabular-nums">${hud.repairCost}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.upgradeGuns()}
                    disabled={hud.gunLevel >= 4 || hud.funds < hud.gunUpgradeCost}
                    className="arty-mini-btn focus-ring"
                  >
                    <Crosshair className="h-3.5 w-3.5 text-[#6ce2ff]" />
                    <span>{hud.gunLevel >= 4 ? 'Орудия макс. ур.4' : `Апгрейд ур.${hud.gunLevel + 1}`}</span>
                    {hud.gunLevel < 4 && (
                      <span className="font-mono text-[#f4c960] tabular-nums">${hud.gunUpgradeCost}</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Dedicated Points-Charged Airplane Airstrike Button */}
              <AirstrikePlaneButton
                points={hud.airstrikePoints}
                needed={hud.airstrikePointsNeeded}
                ready={hud.airstrikeReady}
                targeting={hud.airstrikeTargeting}
                onClick={() => engineRef.current?.callAirstrike()}
              />
            </div>
          </div>
        </>
      )}

      {/* VICTORY / DEFEAT DEBRIEF SCREEN */}
      {hud && (hud.phase === 'victory' || hud.phase === 'defeat') && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center p-6"
          style={{ background: 'rgba(8, 12, 9, 0.8)' }}
        >
          <div
            className="hud-panel w-full max-w-lg rounded-md p-8 text-center"
            style={{
              borderColor:
                hud.phase === 'victory' ? 'rgba(108,255,152,0.5)' : 'rgba(255,104,94,0.5)',
            }}
          >
            <div
              className="font-mono text-xs font-medium tracking-wider"
              style={{ color: hud.phase === 'victory' ? '#7ef7a5' : '#ff8e86' }}
            >
              {hud.phase === 'victory' ? 'Союзная колонна прибыла' : 'Линия прорвана'}
            </div>
            <h2 className="font-display mt-1 text-6xl font-bold leading-none text-[#f4efe2]">
              {hud.phase === 'victory' ? 'Победа' : 'Поражение'}
            </h2>
            <p className="mt-2.5 text-sm text-[#c7bfb0]">
              {hud.phase === 'victory'
                ? 'Вы удержали переправу у собора до подхода главных сил!'
                : `Штаб пал на волне ${hud.wave} — до союзников оставалось ${formatClock(hud.holdRemainingSec)}.`}
            </p>

            <div className="end-stats">
              <div className="stat-box">
                <strong>{hud.stats.kills}</strong>
                <span>Уничтожено целей</span>
              </div>
              <div className="stat-box">
                <strong>{accuracy}%</strong>
                <span>Точность огня</span>
              </div>
              <div className="stat-box">
                <strong>{hud.stats.armorHits}</strong>
                <span>Пробитий брони</span>
              </div>
              <div className="stat-box">
                <strong>{hud.stats.alliesDeployed}</strong>
                <span>Подкреплений</span>
              </div>
              <div className="stat-box">
                <strong>{hud.stats.airstrikesCalled}</strong>
                <span>Авиаударов</span>
              </div>
              <div className="stat-box">
                <strong>{hud.stats.score.toLocaleString()}</strong>
                <span>Очки (рекорд {hud.stats.bestScore.toLocaleString()})</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {hud.phase === 'victory' && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.continueEndless()}
                  className="focus-ring inline-flex cursor-pointer items-center gap-2 rounded-[4px] border border-[#6cff98] bg-[#1e5c35] px-5 py-2.5 text-sm font-bold text-[#f4fff7] hover:bg-[#277845]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Продолжить оборону
                </button>
              )}

              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="arty-mini-btn focus-ring px-5 py-2.5 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Сыграть снова
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
