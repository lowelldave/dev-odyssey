import type { ReactNode } from 'react';
import { monstersOf } from '../data/monsters';
import { type Completed, isQuestDone, islandState } from '../lib/game';
import type { Island } from '../types';
import { D, GROUND, LANDMARK_HEIGHT, landmarkOf, rng, shade } from './Overworld';
import { GroundTile, LandmarkBody } from './Landmarks';
import { Monster } from './MapMonsters';
import { BrokenLandmark, BrokenPlot, DamageDefs, Fires, Plume, Rubble, Scorch, SealedSmoke, smokeFrom, Thorns, Veins } from './AreaDamage';

/** Half-width of the plot of land each area stands on. */
export const PLOT = 120;

/* ================================================================== */
/* Shared SVG defs (filters + gradients). Render once inside <defs>.   */
/* ================================================================== */

const ID = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
/** Ashen, scorched look: desaturated, darker and warm (no purple). */
const ASH = [0.26, 0.36, 0.1, 0, 0.03, 0.2, 0.3, 0.08, 0, 0.015, 0.17, 0.25, 0.08, 0, 0.01, 0, 0, 0, 1, 0];
const mix = (t: number) => ID.map((v, i) => (v * (1 - t) + ASH[i] * t).toFixed(3)).join(' ');

export function SceneDefs() {
  return (
    <>
      <DamageDefs />
      <filter id="corrupt-3">
        <feColorMatrix type="matrix" values={mix(1)} />
      </filter>
      <filter id="corrupt-2">
        <feColorMatrix type="matrix" values={mix(0.68)} />
      </filter>
      <filter id="corrupt-1">
        <feColorMatrix type="matrix" values={mix(0.36)} />
      </filter>
      <filter id="sealed">
        <feColorMatrix type="matrix" values="0.15 0.19 0.06 0 0.025  0.1 0.13 0.05 0 0.015  0.1 0.12 0.06 0 0.018  0 0 0 1 0" />
      </filter>
      <radialGradient id="blight-grad">
        <stop offset="0" stopColor="#3b3230" stopOpacity="0.92" />
        <stop offset="0.55" stopColor="#4a3e39" stopOpacity="0.7" />
        <stop offset="1" stopColor="#4a3e39" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ember-grad">
        <stop offset="0" stopColor="#ff6a2a" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ff6a2a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="purify-grad">
        <stop offset="0" stopColor="#fffbe0" stopOpacity="0.95" />
        <stop offset="0.5" stopColor="#ffe27a" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffe27a" stopOpacity="0" />
      </radialGradient>
    </>
  );
}

export const EYE = '#ff4a2a';

export function Villager({ x, y, shirt, skin, hair, delay }: { x: number; y: number; shirt: string; skin: string; hair: string; delay: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse cx="0" cy="1" rx="6" ry="2.5" fill="rgba(0,0,0,0.25)" />
      <g className="villager" style={{ animationDelay: `${delay}s` }}>
        <rect x="-3" y="-4" width="2.6" height="4" rx="1" fill="#4a3a2a" />
        <rect x="0.4" y="-4" width="2.6" height="4" rx="1" fill="#3a2d20" />
        <rect x="-4" y="-12" width="8" height="9" rx="2.5" fill={shirt} />
        <D>
          <path d="M0,-12 h4 v9 h-4Z" fill="rgba(0,0,0,0.18)" />
          <rect x="-4" y="-5.4" width="8" height="1.6" fill="rgba(0,0,0,0.3)" />
          <circle cx="-5" cy="-7" r="1.7" fill={skin} /><circle cx="5" cy="-7" r="1.7" fill={skin} />
        </D>
        <circle cx="0" cy="-16" r="4.2" fill={skin} />
        <path d="M-4.2,-17 Q0,-23 4.2,-17 Z" fill={hair} />
        <D>
          <circle cx="-1.6" cy="-15.6" r="0.6" fill="#1c1c2e" /><circle cx="1.6" cy="-15.6" r="0.6" fill="#1c1c2e" />
          <path d="M-1.2,-13.6 q1.2,0.8 2.4,0" stroke="#7a3e1d" strokeWidth="0.5" fill="none" />
        </D>
      </g>
    </g>
  );
}

export function Butterfly({ x, y, c, delay }: { x: number; y: number; c: string; delay: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <g className="butterfly" style={{ animationDelay: `${delay}s` }}>
        <path d="M0,0 l-5,-4 l0,7 Z M0,0 l5,-4 l0,7 Z" fill={c} />
        <D>
          <path d="M0,0 l-4,2 l-1,3.5 Z M0,0 l4,2 l1,3.5 Z" fill={shade(c, -0.2)} />
          <circle cx="-3" cy="-1" r="0.9" fill="#fff" opacity="0.8" /><circle cx="3" cy="-1" r="0.9" fill="#fff" opacity="0.8" />
          <path d="M0,-2 v5 M0,-2 l-1.4,-2 M0,-2 l1.4,-2" stroke="#3a2a20" strokeWidth="0.7" />
        </D>
      </g>
    </g>
  );
}

export function StormCloud({ y, strength, lightning }: { y: number; strength: number; lightning: boolean }) {
  return (
    <g transform={`translate(0,${y})`} opacity={strength} aria-hidden className="storm">
      {lightning && <polyline points="-30,8 -40,26 -30,26 -42,46" stroke="#ffd84a" strokeWidth="3" fill="none" className="lightning" />}
      <ellipse cx="-26" cy="0" rx="34" ry="13" fill="#3b3432" />
      <ellipse cx="14" cy="-6" rx="34" ry="16" fill="#4a423e" />
      <ellipse cx="0" cy="8" rx="46" ry="11" fill="#2f2827" />
      <D>
        <ellipse cx="-30" cy="-6" rx="18" ry="6" fill="#6b605a" opacity="0.75" />
        <ellipse cx="10" cy="-14" rx="20" ry="7" fill="#7a6e66" opacity="0.7" />
        <ellipse cx="0" cy="16" rx="34" ry="4" fill="#ff5a2a" opacity="0.28" className="glow" />
        <path d="M-34,16 l-2,7 M-12,18 l-2,7 M14,18 l-2,7 M34,15 l-2,7" stroke="#8fb6d9" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      </D>
    </g>
  );
}

function Flowers({ seed }: { seed: string }) {
  const r = rng(seed);
  const colors = ['#ffe36b', '#ff8fb1', '#ffffff', '#a9d4ff', '#ffb36b'];
  const dots: ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * PLOT * 1.7;
    const y = -14 + (r() - 0.5) * PLOT * 0.8;
    if (Math.abs(x) / PLOT + Math.abs(y + 14) / (PLOT / 2) > 0.9) continue;
    if (Math.abs(x) < 52 && y > -50 && y < 24) continue; // keep clear of the building
    dots.push(<circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.4" fill={colors[i % colors.length]} />);
  }
  return <g aria-hidden>{dots}</g>;
}

/** Glowing cracks scorched into a corrupted plot. */
function Cracks({ seed, opacity }: { seed: string; opacity: number }) {
  const r = rng(seed);
  const paths: string[] = [];
  for (let i = 0; i < 6; i++) {
    let x = (r() - 0.5) * PLOT * 1.4;
    let y = -14 + (r() - 0.5) * PLOT * 0.55;
    if (Math.abs(x) < 50 && y > -50 && y < 20) x += x < 0 ? -55 : 55;
    let d = `M${x.toFixed(1)},${y.toFixed(1)}`;
    for (let k = 0; k < 3; k++) {
      x += (r() - 0.5) * 26;
      y += (r() - 0.3) * 10;
      d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    paths.push(d);
  }
  return (
    <g opacity={opacity} aria-hidden className="cracks">
      {paths.map((d, i) => (
        <path key={i} d={d} stroke="#ff5a2a" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      ))}
    </g>
  );
}

/* ================================================================== */
/* The scene                                                           */
/* ================================================================== */

/** Minion spots on the plot (avoids the building and the boss's spot). */
const SLOTS: [number, number][] = [
  [-92, -8],
  [-46, 26],
  [-50, -44],
  [44, -46],
  [6, 36],
  [-98, 20],
];
const BOSS_SLOT: [number, number] = [78, 6];

export interface SceneInfo {
  state: ReturnType<typeof islandState>;
  done: number;
  total: number;
  /** 0 purified … 3 fully corrupted; 4 sealed */
  level: 0 | 1 | 2 | 3 | 4;
}

export function sceneInfo(island: Island, completed: Completed): SceneInfo {
  const state = islandState(completed, island);
  const total = island.quests.length;
  const done = island.quests.filter((q) => isQuestDone(completed, island.id, q.id)).length;
  const p = done / total;
  const level = state === 'complete' ? 0 : state === 'locked' ? 4 : p < 1 / 3 ? 3 : p < 2 / 3 ? 2 : 1;
  return { state, done, total, level };
}

export function AreaScene({ island, completed, purifying = false }: { island: Island; completed: Completed; purifying?: boolean }) {
  const { level } = sceneInfo(island, completed);
  const kind = landmarkOf(island);
  const H = LANDMARK_HEIGHT[kind];
  const sealed = level === 4;
  const filter = level ? `url(#${sealed ? 'sealed' : `corrupt-${level}`})` : undefined;
  /** how broken the buildings are: sealed areas are as ruined as it gets */
  const ruin = Math.min(level, 3) as 0 | 1 | 2 | 3;
  const mons = monstersOf(island.id);
  const monsters: { y: number; node: ReactNode }[] = [];
  if (!sealed) {
    let slot = 0;
    island.quests.forEach((q, i) => {
      const alive = !isQuestDone(completed, island.id, q.id);
      if (q.boss) {
        if (alive) monsters.push({ y: BOSS_SLOT[1], node: <Monster key={q.id} family={mons.boss.family} c={island.color} boss name={mons.boss.name} x={BOSS_SLOT[0]} y={BOSS_SLOT[1]} /> });
        return;
      }
      const [x, y] = SLOTS[slot++ % SLOTS.length];
      if (alive) monsters.push({ y, node: <Monster key={q.id} family={mons.minion.family} c={island.color} name={mons.minion.name} x={x} y={y} delay={i * 0.23} /> });
    });
  }
  const layers = [...monsters, { y: 0, node: <g key="landmark" filter={filter}>{ruin ? <BrokenLandmark kind={kind} lv={ruin}><LandmarkBody kind={kind} c={island.color} /></BrokenLandmark> : <LandmarkBody kind={kind} c={island.color} />}</g> }].sort((a, b) => a.y - b.y);
  return (
    <g className={`scene scene-l${level} ${purifying ? 'scene-purifying' : ''}`}>
      {level > 0 && level < 4 && <ellipse cx="0" cy="-10" rx={PLOT * 0.9} ry={PLOT * 0.4} fill="url(#ember-grad)" opacity={level / 3} aria-hidden />}
      {sealed && <SealedSmoke H={H} />}
      <g filter={filter}>
        {ruin ? (
          <BrokenPlot lv={ruin}>
            <GroundTile a={PLOT} grass={GROUND[island.region]} level={level} />
            <Scorch kind={kind} lv={ruin} />
          </BrokenPlot>
        ) : (
          <GroundTile a={PLOT} grass={GROUND[island.region]} />
        )}
      </g>
      {sealed && <Veins />}
      {level > 0 && level < 4 && <Cracks seed={`cracks-${island.id}`} opacity={0.35 + level * 0.22} />}
      {level === 0 && <Flowers seed={`flowers-${island.id}`} />}
      {layers.map((l) => l.node)}
      {ruin !== 0 && (
        <g filter={filter}>
          <Rubble kind={kind} lv={ruin} seed={island.id} />
        </g>
      )}
      {ruin !== 0 && ruin > 1 && <Fires kind={kind} lv={ruin} />}
      {level > 0 && level < 4 && (
        <>
          <Plume x={smokeFrom(kind, ruin as 1)[0]} y={smokeFrom(kind, ruin as 1)[1]} lv={level} />
          <StormCloud y={-H - 66} strength={0.35 + level * 0.2} lightning={level >= 2} />
        </>
      )}
      {level === 0 && (
        <g aria-hidden>
          <Villager x={-78} y={18} shirt="#d9534f" skin="#f2c9a0" hair="#5a3a22" delay={0} />
          <Villager x={60} y={28} shirt="#3c7fd0" skin="#c99b6e" hair="#2a1d14" delay={0.5} />
          <Villager x={-26} y={40} shirt="#e8b33d" skin="#ffd2a6" hair="#c9803a" delay={0.9} />
          <Butterfly x={-40} y={-H * 0.55} c="#ff9ad5" delay={0} />
          <Butterfly x={52} y={-H * 0.35} c="#fff36b" delay={0.8} />
        </g>
      )}
      {sealed && (
        <g aria-hidden>
          <Thorns />
          <Plume x={-30} y={-30} lv={3} big still />
          <Plume x={smokeFrom(kind, 3)[0]} y={smokeFrom(kind, 3)[1]} lv={3} big still />
          <SealedSmoke H={H} front />
          {[[-70, -20, 0], [64, -8, 1.3], [-16, 22, 2.1]].map(([x, y, d]) => (
            <g key={x} className="red-eyes" style={{ animationDelay: `${d}s` }}>
              <circle cx={x - 3} cy={y} r="2" fill={EYE} />
              <circle cx={x + 3} cy={y} r="2" fill={EYE} />
              <circle cx={x} cy={y} r="7" fill={EYE} opacity="0.12" />
            </g>
          ))}
        </g>
      )}
      {purifying && (
        <g aria-hidden>
          <g filter="url(#corrupt-3)" className="purify-fade">
            <GroundTile a={PLOT} grass={GROUND[island.region]} />
            <BrokenLandmark kind={kind} lv={1}><LandmarkBody kind={kind} c={island.color} /></BrokenLandmark>
          </g>
          <ellipse cx="0" cy={-H * 0.4} rx="40" ry="40" fill="url(#purify-grad)" className="purify-burst" />
          <ellipse cx="0" cy="-10" rx={PLOT} ry={PLOT / 2} fill="none" stroke="#fff3b0" strokeWidth="4" className="purify-ring" />
        </g>
      )}
    </g>
  );
}
