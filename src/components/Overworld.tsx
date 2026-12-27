import { BattleHero } from './battle/models/BattleHero';
import { HeroCondition } from './art/HeroCondition';
import type { ReactNode } from 'react';
import type { Island, Region } from '../types';

/* ================================================================== */
/* World space, isometric projection and layout                        */
/* ================================================================== */

/**
 * World scale: island `pos` values are authored on a 2800x1900 plane and
 * stretched by WS so every area gets room for its monsters and scenery.
 */
export const WS = 1.6;
/** Ground-plane world size (top-down units). */
export const WORLD = { W: 2800 * WS, H: 1900 * WS };

/** 2:1 isometric projection from world (x, y) to screen pixels. */
const KX = 0.72;
const KY = 0.36;
const OX = WORLD.H * KX + 180;
const OY = 180;
export const SCREEN = {
  W: Math.round((WORLD.W + WORLD.H) * KX + 360),
  H: Math.round((WORLD.W + WORLD.H) * KY + OY + 170),
};
export const project = (x: number, y: number) => ({ x: (x - y) * KX + OX, y: (x + y) * KY + OY });

export function rng(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function regionAt(wx: number, wy: number): Region {
  const x = wx / WS;
  const y = wy / WS;
  if (x < 650) return 'polyglot';
  if (y < 600) return 'ai';
  if (x > 2140 && y > 640) return 'stacks';
  return 'core';
}

/** Where each region's areas may sit (world units), so jitter never crosses borders. */
const REGION_BOX = Object.fromEntries(
  Object.entries({
    polyglot: [110, 630, 640, 1800],
    ai: [720, 2380, 130, 560],
    stacks: [2190, 2690, 720, 1780],
    core: [720, 2100, 680, 1780],
  }).map(([k, v]) => [k, v.map((n) => n * WS)]),
) as Record<Region, [number, number, number, number]>;

/**
 * Natural-looking layout: every area is nudged by a fixed pseudo-random amount
 * (same on every visit), then nearby areas are pushed apart so labels never collide.
 */
export const unproject = (sx: number, sy: number) => {
  const d = (sx - OX) / KX; // x - y
  const s = (sy - OY) / KY; // x + y
  return { x: (s + d) / 2, y: (s - d) / 2 };
};

export function layoutPositions(islands: Island[]): Record<string, { x: number; y: number }> {
  const pts = islands.map((i) => {
    const r = rng(`jitter-${i.id}`);
    return { id: i.id, region: i.region, x: (i.pos.x + (r() - 0.5) * 260) * WS, y: (i.pos.y + (r() - 0.5) * 220) * WS };
  });
  // Spacing is checked on screen (an ellipse: wide for labels, tall for sprites),
  // because the isometric view can stack points that look far apart in world space.
  const RX = 340;
  const RY = 270;
  for (let iter = 0; iter < 120; iter++) {
    const sp = pts.map((p) => project(p.x, p.y));
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) {
        const dx = (sp[b].x - sp[a].x) / RX;
        const dy = (sp[b].y - sp[a].y) / RY;
        const d = Math.hypot(dx, dy);
        if (d < 1) {
          const push = (1 - d) / 2 + 0.01;
          const ux = d ? dx / d : 1;
          const uy = d ? dy / d : 0;
          sp[a] = { x: sp[a].x - ux * push * RX, y: sp[a].y - uy * push * RY };
          sp[b] = { x: sp[b].x + ux * push * RX, y: sp[b].y + uy * push * RY };
        }
      }
    }
    pts.forEach((p, i) => {
      const w = unproject(sp[i].x, sp[i].y);
      const [x0, x1, y0, y1] = REGION_BOX[p.region];
      p.x = Math.min(x1, Math.max(x0, w.x));
      p.y = Math.min(y1, Math.max(y0, w.y));
    });
  }
  return Object.fromEntries(pts.map((p) => [p.id, { x: p.x, y: p.y }]));
}

/** Smooth closed path through screen points. */
export function smoothClosed(pts: { x: number; y: number }[]) {
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const start = mid(pts[pts.length - 1], pts[0]);
  let d = `M${start.x.toFixed(1)},${start.y.toFixed(1)}`;
  pts.forEach((p, i) => {
    const m = mid(p, pts[(i + 1) % pts.length]);
    d += ` Q${p.x.toFixed(1)},${p.y.toFixed(1)} ${m.x.toFixed(1)},${m.y.toFixed(1)}`;
  });
  return d + 'Z';
}

/** A wobbly coastline around the world rectangle, projected to screen. */
export function continentPath(inset: number, amp: number, seed: string) {
  const rand = rng(seed);
  const { W, H } = WORLD;
  const pts: { x: number; y: number }[] = [];
  const step = 120;
  const jit = () => (rand() - 0.5) * 2 * amp;
  for (let i = inset; i <= W - inset; i += step) pts.push({ x: i, y: inset + jit() });
  for (let i = inset + step; i <= H - inset; i += step) pts.push({ x: W - inset + jit(), y: i });
  for (let i = W - inset - step; i >= inset; i -= step) pts.push({ x: i, y: H - inset + jit() });
  for (let i = H - inset - step; i > inset; i -= step) pts.push({ x: inset + jit(), y: i });
  return smoothClosed(pts.map((p) => project(p.x, p.y)));
}

/** A world-space ellipse, projected (for biome tints). */
export function isoEllipse(cx: number, cy: number, rx: number, ry: number) {
  const pts = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return project(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  });
  return smoothClosed(pts);
}

/* ================================================================== */
/* Colour helpers and iso primitives                                   */
/* ================================================================== */

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const pt = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
export const EDGE = 'rgba(40,28,20,0.55)';

interface Faces {
  top: string;
  left: string;
  right: string;
}

/** Isometric box standing on ground point (cx, cy): half-width a, height h. */
function IsoBox({ cx, cy, a, h, c, b = a / 2 }: { cx: number; cy: number; a: number; h: number; c: Faces; b?: number }) {
  const N = [cx, cy - b];
  const E = [cx + a, cy];
  const S = [cx, cy + b];
  const W = [cx - a, cy];
  const up = (p: number[]) => [p[0], p[1] - h];
  const poly = (ps: number[][], fill: string) => (
    <polygon points={ps.map((p) => pt(p[0], p[1])).join(' ')} fill={fill} stroke={EDGE} strokeWidth="1" strokeLinejoin="round" />
  );
  return (
    <g>
      {poly([W, S, up(S), up(W)], c.left)}
      {poly([S, E, up(E), up(S)], c.right)}
      {poly([up(N), up(E), up(S), up(W)], c.top)}
    </g>
  );
}

export const D = ({ children }: { children: ReactNode }) => <g className="d">{children}</g>;
export function TreeV2({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx="4" cy="2" rx="16" ry="7" fill="rgba(0,0,0,0.16)" />
      <path d="M-4,3 Q-3,-6 -2.8,-14 H2.8 Q3,-6 4.5,3Z" fill="#7a4f2c" />
      <D>
        <path d="M-18.5,-23 a10.5,10.5 0 1 0 21,0 a10.5,10.5 0 1 0 -21,0Z" fill="#4a9441" />
        <path d="M-1.5,-24 a10.5,10.5 0 1 0 21,0 a10.5,10.5 0 1 0 -21,0Z" fill="#3f8a3a" />
      </D>
      <circle cx="0" cy="-27" r="16" fill="#58a64b" />
      <path d="M0,-43 A16,16 0 0 1 0,-11 A12,16 0 0 0 0,-43Z" fill="#3f8a3a" />
      <circle cx="-6" cy="-32" r="6" fill="#7dc76a" />
      <D>
        <path d="M0.4,-14 H2.8 Q3,-6 4.5,3 H1Z" fill="#5d3b1f" />
        <path d="M5,-34 h.1 M9,-26 h.1 M-2,-20 h.1 M12,-30 h.1" stroke="#2f6e2f" strokeWidth="2.6" strokeLinecap="round" />
      </D>
    </g>
  );
}

export function PineV2({ x, y, s = 1, snow = false }: { x: number; y: number; s?: number; snow?: boolean }) {
  const cones: [number, number, number][] = [[17, -34, -6], [13, -50, -22], [9, -62, -38]];
  const cone = ([w, top, base]: [number, number, number], k: number) => (
    <g key={k}>
      <polygon points={`${-w},${base} 0,${top} 0,${base + w * 0.25}`} fill="#3f8f4c" />
      <polygon points={`0,${base + w * 0.25} 0,${top} ${w},${base}`} fill="#2b6b38" />
    </g>
  );
  const hi = cones.map(([w, top, base]) => `M${-w},${base} L0,${top}`).join('');
  const hem = cones.map(([w, , base]) => `M${-w * 0.7},${base - 1} q${w * 0.18},3 ${w * 0.35},0 q${w * 0.18},3 ${w * 0.35},0 q${w * 0.18},3 ${w * 0.35},0 q${w * 0.18},3 ${w * 0.35},0`).join('');
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx="4" cy="2" rx="14" ry="6" fill="rgba(0,0,0,0.16)" />
      <path d="M-3.4,3 Q-2.6,-3 -2.5,-8 H2.5 Q2.6,-3 3.6,3Z" fill="#6b4a2b" />
      {cones.map(cone)}
      {snow && <polygon points="-5,-54 0,-62 5,-54 0,-52" fill="#fff" />}
      <D>
        <ellipse cx="3" cy="2" rx="7" ry="3" fill="rgba(0,0,0,0.16)" />
        <path d={hi} stroke="rgba(255,255,255,0.3)" strokeWidth="1" fill="none" />
        <path d={hem} stroke="rgba(0,0,0,0.22)" strokeWidth="1" fill="none" />
        {snow && <path d="M-11,-23 L-4,-34 L0,-30 L5,-35 L12,-23 L6,-25 L0,-22 L-6,-25Z M-14,-7 L-5,-17 L0,-12 L6,-18 L15,-7 L8,-9 L0,-5 L-8,-9Z" fill="#fff" opacity="0.9" />}
      </D>
    </g>
  );
}

/* ================================================================== */
/* Landmarks                                                           */
/* ================================================================== */

export type Landmark = 'village' | 'castle' | 'tower' | 'cave' | 'shrine' | 'camp' | 'peak' | 'forge' | 'town' | 'dungeon';

const KIND: Record<string, Landmark> = {
  web: 'town', 'html-css': 'village', mern: 'town', mobile: 'village', php: 'village', vue: 'village',
  typescript: 'castle', angular: 'castle', csharp: 'castle', cloud: 'castle', security: 'dungeon',
  architecture: 'tower', llm: 'tower', agents: 'tower', 'ai-production': 'tower', jamstack: 'tower',
  databases: 'dungeon', go: 'cave', realtime: 'dungeon', ruby: 'cave', rag: 'cave',
  'ai-fundamentals': 'shrine', testing: 'shrine', svelte: 'shrine',
  frontend: 'camp', python: 'camp', java: 'camp', git: 'camp', backend: 'camp',
  javascript: 'peak', summit: 'peak', rust: 'peak', ml: 'peak',
  docker: 'forge', finetune: 'forge', 'ai-apps': 'forge', cicd: 'forge', nextjs: 'forge',
};
export const landmarkOf = (island: Island): Landmark => KIND[island.id] ?? 'village';

/** Approximate sprite height above the ground point, used to place markers. */
export const LANDMARK_HEIGHT: Record<Landmark, number> = {
  village: 78,
  castle: 140,
  tower: 168,
  cave: 82,
  shrine: 96,
  camp: 80,
  peak: 150,
  forge: 120,
  town: 104,
  dungeon: 92,
};

export const GROUND: Record<Region, string> = { core: '#8fd06f', polyglot: '#6fbf62', stacks: '#e7cf8e', ai: '#b8acdc' };

/* ================================================================== */
/* Scenery                                                             */
/* ================================================================== */

/** What a piece of scenery turns into while the area next to it is corrupted. */
const CORRUPTED: Record<string, string> = {
  pine: 'deadtree',
  snowpine: 'deadtree',
  tree: 'deadtree',
  cactus: 'deadtree',
  bush: 'thorns',
  flowers: 'bones',
  hill: 'ashhill',
  crystal: 'darkcrystal',
};
export const corruptKind = (kind: string) => CORRUPTED[kind] ?? kind;

const shadow2 = (x: number, y: number, rx: number, ry: number) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="rgba(0,0,0,0.16)" />;

export function Decoration({ kind, x, y, s }: { kind: string; x: number; y: number; s: number }) {
  const g = (children: ReactNode, cls?: string) => (
    <g transform={`translate(${x},${y}) scale(${s})`} className={cls}>
      {children}
    </g>
  );
  switch (kind) {
    case 'pine':
      return <PineV2 x={x} y={y} s={s} />;
    case 'snowpine':
      return <PineV2 x={x} y={y} s={s} snow />;
    case 'tree':
      return <TreeV2 x={x} y={y} s={s} />;
    case 'bush':
      return g(
        <>
          <ellipse cx="2" cy="1" rx="14" ry="4" fill="rgba(0,0,0,0.15)" />
          <ellipse cx="0" cy="-5" rx="13" ry="8" fill="#55a24b" />
          <path d="M0,-13 A13,8 0 0 1 13,-5 A13,8 0 0 1 0,3Z" fill="#3e8538" />
          <D>
            <ellipse cx="-4" cy="-8" rx="5" ry="2.6" fill="#7dc76a" />
            <path d="M-7,-3 h.1 M3,-9 h.1 M7,-2 h.1" stroke="#e8505b" strokeWidth="2.4" strokeLinecap="round" />
          </D>
        </>,
      );
    case 'flowers':
      return g(
        <>
          <circle cx="-6" cy="-2" r="2.6" fill="#ffe36b" />
          <circle cx="1" cy="-4" r="2.6" fill="#ff8fb1" />
          <circle cx="7" cy="0" r="2.6" fill="#fff" />
          <circle cx="-1" cy="2" r="2.6" fill="#a9d4ff" />
          <D>
            <path d="M-6,-2 v4 M1,-4 v6 M7,0 v3 M-1,2 v2 M-4,2 q2,-3 4,0 M3,1 q2,-3 4,0" stroke="#3e8538" strokeWidth="0.9" fill="none" />
            <path d="M-6,-2 h.1 M1,-4 h.1 M7,0 h.1 M-1,2 h.1" stroke="#e8a71c" strokeWidth="1.4" strokeLinecap="round" />
          </D>
        </>,
      );
    case 'hill':
      return g(
        <>
          <path d="M-40,4 Q-6,-34 2,-30 L4,14 Z" fill="#86c466" />
          <path d="M2,-30 Q14,-30 40,4 L4,14Z" fill="#6aa94e" />
          <D>
            {shadow2(4, 12, 38, 6)}
            <path d="M-34,0 Q-14,-26 0,-28" stroke="rgba(255,255,255,0.35)" strokeWidth="1.3" fill="none" />
            <path d="M-14,-4 l-1.6,-3.2 M-14,-4 v-3.8 M-14,-4 l1.6,-3.2 M14,-2 l-1.6,-3.2 M14,-2 v-3.8 M14,-2 l1.6,-3.2 M-26,2 v-3 M24,2 v-3" stroke="#3f8a3a" strokeWidth="1" strokeLinecap="round" fill="none" />
            <path d="M-6,-14 h.1 M2,-8 h.1 M8,-16 h.1" stroke="#ffe36b" strokeWidth="2" strokeLinecap="round" />
          </D>
        </>,
      );
    case 'mountain':
      return g(
        <>
          <ellipse cx="6" cy="6" rx="40" ry="12" fill="rgba(0,0,0,0.15)" />
          <polygon points="-38,4 2,-62 2,16" fill="#a29bba" />
          <polygon points="2,16 2,-62 40,2" fill="#7a7392" />
          <polygon points="-12,-40 2,-62 2,-36 -4,-42" fill="#fff" />
          <polygon points="2,-62 16,-40 9,-43 2,-36" fill="#dde2f1" />
          <D>
            <path d="M-12,-40 L-9,-42 L-6,-35 L-3,-43 L0,-37 L2,-36Z" fill="#fff" />
            <path d="M2,-62 L-38,4 M-26,-6 L-10,-16 M-18,-22 L-4,-28 M10,-18 L28,-4 M8,-34 L20,-22" stroke="rgba(255,255,255,0.3)" strokeWidth="1" fill="none" />
            <path d="M-34,4 L-28,-2 L-22,4 L-24,8 L-32,8Z M26,6 L31,0 L38,4 L35,8Z" fill="#7a7392" stroke={EDGE} strokeWidth="0.6" />
          </D>
        </>,
      );
    case 'crystal':
      return g(
        <>
          <polygon points="-8,4 -10,-14 -3,-28 0,-14 -1,6" fill="#c9a2ff" />
          <polygon points="-1,6 0,-14 -3,-28 4,-14 3,4" fill="#8a5ad9" />
          <polygon points="3,4 6,-10 12,-18 12,4" fill="#9fe7ff" />
          <polygon points="12,4 12,-18 16,-8 15,3" fill="#4fa7c9" />
          <D>
            <circle cx="1" cy="-10" r="16" fill="#c9a2ff" opacity="0.14" />
            <path d="M-3,-28 L-8,-8 M12,-18 L7,-2" stroke="#fff" strokeWidth="1.1" opacity="0.75" fill="none" />
            <path d="M-14,4 L-12,-3 L-9,4Z M-9,6 L4,6 L2,3 L-7,3Z" fill="#8a8298" stroke={EDGE} strokeWidth="0.5" />
          </D>
        </>,
        'glow',
      );
    case 'cactus':
      return g(
        <>
          <ellipse cx="3" cy="2" rx="10" ry="4" fill="rgba(0,0,0,0.15)" />
          <rect x="-5" y="-32" width="5" height="34" rx="2" fill="#5bb062" />
          <rect x="0" y="-32" width="5" height="34" rx="2" fill="#3d8a45" />
          <path d="M-5,-14 H-11 V-24" fill="none" stroke="#4c9f53" strokeWidth="5" strokeLinecap="round" />
          <path d="M5,-18 H11 V-27" fill="none" stroke="#3d8a45" strokeWidth="5" strokeLinecap="round" />
          <D>
            <path d="M0,-31 V1 M-2.5,-30 V0 M2.5,-30 V0" stroke="rgba(0,60,20,0.3)" strokeWidth="0.8" fill="none" />
            <path d="M-4,-24 h.1 M3,-20 h.1 M-3,-10 h.1 M4,-8 h.1 M-11,-24 h.1 M11,-27 h.1" stroke="#f4eee0" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="0" cy="-33.5" r="2.4" fill="#ff8fb1" />
          </D>
        </>,
      );
    case 'rock':
      return g(
        <>
          <polygon points="-13,4 -10,-8 1,-13 2,6" fill="#b6a68e" />
          <polygon points="2,6 1,-13 12,-6 13,3" fill="#8a7a62" />
          <D>
            {shadow2(3, 5, 14, 4)}
            <path d="M-10,-8 L1,-13 L12,-6" stroke="rgba(255,255,255,0.4)" strokeWidth="1" fill="none" />
            <ellipse cx="-6" cy="-9" rx="3.4" ry="1.4" fill="#7fae58" />
          </D>
        </>,
      );
    case 'mesa':
      return g(
        <>
          <ellipse cx="6" cy="10" rx="44" ry="14" fill="rgba(0,0,0,0.15)" />
          <IsoBox cx={0} cy={0} a={36} h={28} c={{ top: '#f0b47a', left: '#d98a4e', right: '#a85f2c' }} />
          <polygon points="-36,-14 0,4 36,-14 36,-18 0,0 -36,-18" fill="rgba(255,255,255,0.18)" />
          <D>
            <path d="M-36,-6 L0,12 L36,-6 M-36,-21 L0,-3 L36,-21 M-36,-26 L0,-8" stroke="rgba(120,50,20,0.28)" strokeWidth="1.1" fill="none" />
            <path d="M-36,-28 L0,-46 L36,-28" stroke="rgba(255,255,255,0.4)" strokeWidth="1.1" fill="none" />
            <path d="M-42,10 L-37,6 L-32,10 L-34,13 L-40,13Z M30,14 L35,10 L41,13 L38,16Z" fill="#b87a48" stroke={EDGE} strokeWidth="0.5" />
          </D>
        </>,
      );
    /* corrupted variants */
    case 'deadtree':
      return g(
        <>
          <ellipse cx="3" cy="2" rx="12" ry="5" fill="rgba(0,0,0,0.22)" />
          <path d="M0,2 L0,-34 M0,-16 L-11,-27 M0,-24 L9,-36 M0,-34 L-5,-44 M-11,-27 L-15,-25 M9,-36 L14,-38" stroke="#2c211c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M0,2 L0,-34" stroke="#3d2f28" strokeWidth="1.5" fill="none" />
          <D>
            <path d="M-4,3 Q-2,-1 0,-3 Q2,-1 5,3 M-1.6,-30 V-4" stroke="#2c211c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <ellipse cx="0.4" cy="-12" rx="1.6" ry="2.6" fill="#120d0b" />
            <circle cx="-14" cy="-24" r="1.2" fill="#ff5a2a" />
          </D>
        </>,
      );
    case 'thorns':
      return g(
        <>
          <path d="M-12,2 Q-10,-12 -2,-6 Q0,-16 6,-8 Q12,-12 12,2 Z" fill="#3a2e2a" />
          <path d="M-8,-4 l-4,-5 M2,-10 l1,-6 M8,-6 l5,-4 M-2,-6 l-2,-6" stroke="#5a4038" strokeWidth="1.6" strokeLinecap="round" />
          <D>
            {shadow2(2, 3, 14, 3)}
            <path d="M-11,-9 l-2,-1 M3,-16 l2,-2 M13,-10 l2,0 M-4,-12 l-2,-3" stroke="#7a5448" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="-2" cy="-6" r="1.4" fill="#ff5a2a" />
          </D>
        </>,
      );
    case 'bones':
      return g(
        <>
          <ellipse cx="0" cy="-3" rx="5" ry="4" fill="#d9d0bd" />
          <circle cx="-2" cy="-4" r="1" fill="#2c211c" />
          <circle cx="2" cy="-4" r="1" fill="#2c211c" />
          <path d="M5,1 L14,-2" stroke="#d9d0bd" strokeWidth="2" strokeLinecap="round" />
          <D>
            <ellipse cx="3" cy="2" rx="14" ry="3.4" fill="rgba(0,0,0,0.2)" />
            <path d="M-3,0 h6 M-2,0 v2 M0,0 v2 M2,0 v2" stroke="#bdb2a0" strokeWidth="1" fill="none" />
            <path d="M-8,1 L-15,3 M-8,3 L-13,5" stroke="#d9d0bd" strokeWidth="1.8" strokeLinecap="round" />
          </D>
        </>,
      );
    case 'ashhill':
      return g(
        <>
          <path d="M-40,4 Q-6,-34 2,-30 L4,14 Z" fill="#6c605a" />
          <path d="M2,-30 Q14,-30 40,4 L4,14Z" fill="#544a45" />
          <path d="M-14,-6 l6,4 l-2,6" stroke="#ff6a2a" strokeWidth="1.5" fill="none" opacity="0.7" />
          <D>
            {shadow2(4, 12, 38, 6)}
            <path d="M12,-8 l-4,5 l3,3 l-2,5 M-26,0 l5,-3 l-1,4" stroke="#ff6a2a" strokeWidth="1.3" fill="none" opacity="0.8" />
            <circle cx="3" cy="-36" r="3" fill="#8a807a" opacity="0.5" className="smoke" />
          </D>
        </>,
      );
    case 'darkcrystal':
      return g(
        <>
          <polygon points="-8,4 -10,-14 -3,-28 0,-14 -1,6" fill="#8a3a3a" />
          <polygon points="-1,6 0,-14 -3,-28 4,-14 3,4" fill="#5a2020" />
          <polygon points="3,4 6,-10 12,-18 12,4" fill="#c2553a" />
          <D>
            <circle cx="1" cy="-10" r="15" fill="#ff5a2a" opacity="0.15" />
            <path d="M-3,-28 L-8,-8 M12,-18 L7,-2 M-4,-18 l2,6 l-2,5" stroke="#ffb090" strokeWidth="1" opacity="0.8" fill="none" />
            <path d="M-14,4 L-12,-2 L-9,4Z M-9,6 L4,6 L2,3 L-7,3Z" fill="#4a423e" stroke={EDGE} strokeWidth="0.5" />
          </D>
        </>,
        'glow',
      );
    default:
      return null;
  }
}

const PALETTE: Record<Region, [string, number][]> = {
  polyglot: [['pine', 0.72], ['tree', 0.9], ['bush', 1]],
  core: [['tree', 0.34], ['bush', 0.58], ['flowers', 0.8], ['hill', 1]],
  stacks: [['cactus', 0.42], ['rock', 0.76], ['mesa', 0.88], ['bush', 1]],
  ai: [['mountain', 0.42], ['crystal', 0.72], ['snowpine', 1]],
};
const DENSITY: Record<Region, number> = { polyglot: 1, core: 0.36, stacks: 0.42, ai: 0.72 };

/** Scenery scattered in world space (deterministic), returned in screen coords sorted back-to-front. */
export interface Deco {
  kind: string;
  x: number;
  y: number;
  s: number;
  /** nearest area within its sphere of influence */
  near?: string;
  /** 0..1: this piece recovers once the area is at least this far along */
  roll: number;
}

export function scatterDecorations(avoid: { x: number; y: number; r: number }[], areas: { id: string; x: number; y: number }[] = []): Deco[] {
  const { W, H } = WORLD;
  const rand = rng('dev-odyssey-terrain');
  const placed: { x: number; y: number }[] = [];
  const out: Deco[] = [];
  const INFLUENCE = 520;
  const attempts = Math.round((W * H) / 1600);
  for (let i = 0; i < attempts; i++) {
    const x = 80 + rand() * (W - 160);
    const y = 80 + rand() * (H - 160);
    const region = regionAt(x, y);
    if (rand() > DENSITY[region]) continue;
    if (avoid.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < p.r * p.r)) continue;
    if (placed.some((d) => (d.x - x) ** 2 + (d.y - y) ** 2 < 44 * 44)) continue;
    placed.push({ x, y });
    const roll = rand();
    const kind = PALETTE[region].find(([, t]) => roll <= t)![0];
    const s = project(x, y);
    let near: string | undefined;
    let best = INFLUENCE * INFLUENCE;
    for (const a of areas) {
      const d = (a.x - x) ** 2 + (a.y - y) ** 2;
      if (d < best) {
        best = d;
        near = a.id;
      }
    }
    out.push({ kind, x: s.x, y: s.y, s: 0.85 + rand() * 0.4, near, roll: rand() });
  }
  return out.sort((a, b) => a.y - b.y);
}

/* ================================================================== */
/* Hero                                                                */
/* ================================================================== */

/** The hero standing on the map: the battle model drawn small, about 64 units tall, feet at (x, y). */
export function Hero({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`} className="hero" aria-label="You are here">
      <ellipse cx="0" cy="1" rx="18" ry="6" fill="rgba(0,0,0,0.25)" />
      <ellipse cx="0" cy="1" rx="10" ry="3.4" fill="rgba(0,0,0,0.2)" />
      <g className="hero-bob">
        <g transform="scale(0.57)">
          <HeroCondition>
            <BattleHero pose="idle" shadow={false} />
          </HeroCondition>
        </g>
      </g>
    </g>
  );
}
