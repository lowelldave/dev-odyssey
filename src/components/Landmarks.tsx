/**
 * The ten landmarks and the plot they stand on: ink outlines, laid stone, scalloped roof tiles, timber frames, gardens.
 * AreaDamage's cuts follow these outlines, so keep the silhouettes when changing a landmark (or change its cuts too).
 * Parts inside <D> are fine detail, hidden when the map is zoomed out.
 */
import type { ReactNode } from 'react';
import { D, rng, shade, type Landmark } from './Overworld';

const INK = '#3b2417';
const T = -14;
type Pt = [number, number];
interface Faces { top: string; left: string; right: string }
const STONE: Faces = { top: '#f2eef8', left: '#ded8ea', right: '#aea5c2' };
const PALE: Faces = { top: '#fdfbff', left: '#efeaf5', right: '#c1b8d2' };
const MAGE: Faces = { top: '#efe9fb', left: '#d9d1ee', right: '#a99fc8' };
const PLASTER: Faces = { top: '#fff4dc', left: '#f9e9c6', right: '#d8bd8d' };
const WOOD: Faces = { top: '#c98f58', left: '#b07a43', right: '#7f5129' };
const BRICK: Faces = { top: '#b58a74', left: '#b0705a', right: '#7d4a3c' };

const n1 = (v: number) => v.toFixed(1);
const M = (p: Pt) => `M${n1(p[0])},${n1(p[1])}`;
const L = (p: Pt) => `L${n1(p[0])},${n1(p[1])}`;
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const up = (p: Pt, k: number): Pt => [p[0], p[1] - k];
const shape = (...ps: Pt[]) => `${M(ps[0])}${ps.slice(1).map(L).join('')}Z`;
const ol = { stroke: INK, strokeWidth: 1.3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const ol2 = { ...ol, strokeWidth: 0.8 };

const Shadow = ({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }) => <ellipse cx={x + 4} cy={y + 2} rx={rx} ry={ry} fill="rgba(20,30,10,0.26)" />;

interface BlockProps { x: number; y: number; a: number; h: number; c: Faces; b?: number; look?: 'stone' | 'timber' | 'planks' | 'plain'; crown?: boolean }
/** An isometric block standing on (x, y): half-width a, height h. `crown` adds battlements. */
function Block({ x, y, a, h, c, b = a / 2, look = 'plain', crown }: BlockProps) {
  const W: Pt = [x - a, y], S: Pt = [x, y + b], E: Pt = [x + a, y], N: Pt = [x, y - b];
  const r = rng(`b${x},${y},${a},${h}`);
  let dark = '', light = '', lines = '', beams = '';
  if (look === 'stone') {
    const rows = Math.max(2, Math.round(h / 8)), cols = Math.max(2, Math.round(a / 8));
    for (const [A, B] of [[W, S], [S, E]] as [Pt, Pt][])
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++) {
          const roll = r();
          const off = i % 2 ? 0.5 : 0;
          const u0 = Math.min(1, (j + off) / cols), u1 = Math.min(1, (j + off + 0.94) / cols);
          if (u1 - u0 < 0.5 / cols) continue;
          const k0 = (h * i) / rows + 0.6, k1 = (h * (i + 1)) / rows - 0.6;
          const q = shape(up(mix(A, B, u0), k0), up(mix(A, B, u1), k0), up(mix(A, B, u1), k1), up(mix(A, B, u0), k1));
          if (roll < 0.2) dark += q;
          else if (roll < 0.36) light += q;
          else if (roll < 0.66) lines += `${M(up(mix(A, B, u0), k1))}${L(up(mix(A, B, u0), k0))}${L(up(mix(A, B, u1), k0))}`;
        }
  } else if (look === 'planks') {
    for (let k = 5; k < h - 2; k += 5) lines += M(up(W, k)) + L(up(S, k)) + L(up(E, k));
  } else if (look === 'timber') {
    for (const [A, B] of [[W, S], [S, E]] as [Pt, Pt][]) {
      for (const u of [0.05, 0.95]) beams += M(mix(A, B, u)) + L(up(mix(A, B, u), h));
      beams += `${M(up(A, h - 1.5))}${L(up(B, h - 1.5))}${M(up(A, 1.6))}${L(up(B, 1.6))}${M(up(mix(A, B, 0.06), h * 0.52))}${L(up(mix(A, B, 0.3), h - 2))}${M(up(mix(A, B, 0.94), h * 0.52))}${L(up(mix(A, B, 0.7), h - 2))}`;
    }
  }
  let quoins = '', tuft = '';
  if (look === 'stone' && h > 18) for (let k = 2, i = 0; k < h - 5; k += 6, i++) { const w = (i % 2 ? 3 : 5) / a; quoins += shape(up(S, k), up(mix(S, W, w), k), up(mix(S, W, w), k + 4.6), up(S, k + 4.6)) + shape(up(S, k), up(mix(S, E, w), k), up(mix(S, E, w), k + 4.6), up(S, k + 4.6)); }
  if (look !== 'plain' && h > 10 && y > -19) for (const [A, B] of [[W, S], [S, E]] as [Pt, Pt][]) for (let i = 0; i < a / 6; i++) { const p = mix(A, B, 0.08 + r() * 0.84); tuft += `M${n1(p[0] - 1.8)},${n1(p[1] - 2.4)}L${n1(p[0])},${n1(p[1] + 1)}L${n1(p[0] + 1.6)},${n1(p[1] - 3)}`; }
  const tops = crown
    ? ([[W, S, c.left], [S, E, c.right]] as [Pt, Pt, string][]).map(([A, B, fill]) => {
        const k = Math.max(3, Math.round(a / 6));
        let d = '', lid = '';
        for (let i = 0; i < k; i++) {
          const p = up(mix(A, B, (i + 0.14) / k), h), q = up(mix(A, B, (i + 0.72) / k), h);
          const back: Pt = fill === c.left ? [2.4, -1.2] : [-2.4, -1.2];
          d += shape(p, q, up(q, 5), up(p, 5));
          lid += shape(up(p, 5), up(q, 5), [q[0] + back[0], q[1] - 5 + back[1]], [p[0] + back[0], p[1] - 5 + back[1]]);
        }
        return <g key={fill}><path d={d} fill={fill} {...ol2} /><path d={lid} fill={c.top} {...ol2} /></g>;
      })
    : null;
  return (
    <g>
      <path d={shape(W, S, up(S, h), up(W, h))} fill={c.left} />
      <path d={shape(S, E, up(E, h), up(S, h))} fill={c.right} />
      <path d={shape(up(N, h), up(E, h), up(S, h), up(W, h))} fill={c.top} {...ol} />
      <D>
        {dark && <path d={dark} fill="rgba(60,36,20,0.15)" />}
        {light && <path d={light} fill="rgba(255,255,255,0.22)" />}
        {lines && <path d={lines} stroke="rgba(60,36,20,0.32)" strokeWidth="0.8" fill="none" />}
        {beams && <path d={beams} stroke="#7d4f2a" strokeWidth="2.2" fill="none" />}
        {quoins && <path d={quoins} fill="rgba(255,255,255,0.3)" stroke="rgba(60,36,20,0.4)" strokeWidth="0.7" />}
        <path d={shape(W, S, up(S, 3), up(W, 3)) + shape(S, E, up(E, 3), up(S, 3))} fill="rgba(40,24,12,0.2)" />
      </D>
      <path d={`${M(up(W, h))}${L(W)}${L(S)}${L(E)}${L(up(E, h))}${M(S)}${L(up(S, h))}`} fill="none" {...ol} />
      <D><path d={`${M(up([W[0] + 1.6, W[1] + 0.8], 4))}${L(up([W[0] + 1.6, W[1] + 0.8], h - 2))}`} stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" strokeLinecap="round" /></D>
      {tuft && <D><path d={tuft} stroke="#4f9c43" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></D>}
      {tops}
    </g>
  );
}

/** A four-sided roof with rows of rounded tiles. Its base sits at height h above (x, y). */
function Roof({ x, y, a, h, ph, color, b = a / 2, rows = Math.max(3, Math.round(ph / 6)) }: { x: number; y: number; a: number; h: number; ph: number; color: string; b?: number; rows?: number }) {
  const t = y - h;
  const top: Pt = [x, t - ph], W: Pt = [x - a, t], S: Pt = [x, t + b], E: Pt = [x + a, t];
  let scal = '', tint = '';
  const r = rng(`r${x},${y},${a}`);
  for (let i = 1; i < rows; i++) {
    const k = i / rows;
    for (const [A, B] of [[W, S], [S, E]] as [Pt, Pt][]) {
      const p = mix(A, top, k), q = mix(B, top, k);
      const c = Math.max(1, Math.round(((1 - k) * a) / 5.5));
      scal += M(p);
      for (let j = 1; j <= c; j++) {
        const e = mix(p, q, j / c), m = mix(p, q, (j - 0.5) / c);
        scal += `Q${n1(m[0])},${n1(m[1] + 3)} ${n1(e[0])},${n1(e[1])}`;
        if (r() < 0.2) {
          const s = mix(p, q, (j - 1) / c);
          tint += `${M(s)}Q${n1(m[0])},${n1(m[1] + 3)} ${n1(e[0])},${n1(e[1])}L${n1(e[0])},${n1(e[1] - ph / rows * 0.8)}L${n1(s[0])},${n1(s[1] - ph / rows * 0.8)}Z`;
        }
      }
    }
  }
  return (
    <g>
      <path d={shape([W[0], W[1] + 2.4], [S[0], S[1] + 2.4], [E[0], E[1] + 2.4], E, S, W)} fill={shade(color, -0.55)} {...ol} />
      <path d={shape(W, S, top)} fill={shade(color, 0.12)} />
      <path d={shape(S, E, top)} fill={shade(color, -0.26)} />
      <D>
        <path d={tint} fill="rgba(255,255,255,0.14)" />
        <path d={scal} fill="none" stroke={shade(color, -0.5)} strokeWidth="0.9" opacity="0.75" strokeLinecap="round" />
        <path d={`${M(mix(W, top, 0.08))}${L(mix(W, top, 0.92))}`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.3" transform="translate(1.6 0.8)" strokeLinecap="round" />
      </D>
      <path d={`${shape(W, S, top)}${M(S)}${L(E)}${L(top)}`} fill="none" {...ol} />
    </g>
  );
}

/** Skews a flat drawing onto a wall face; (x, y) is its lower left corner. */
const On = ({ side, x, y, children }: { side: 'L' | 'R'; x: number; y: number; children: ReactNode }) => <g transform={`matrix(1 ${side === 'L' ? 0.5 : -0.5} 0 1 ${n1(x)} ${n1(y)})`}>{children}</g>;

function Win({ side, x, y, w = 6, h = 9, round }: { side: 'L' | 'R'; x: number; y: number; w?: number; h?: number; round?: boolean }) {
  const d = round ? `M0,0V${-h + w / 2}Q${w / 2},${-h - w / 4} ${w},${-h + w / 2}V0Z` : `M0,0V${-h}H${w}V0Z`;
  return (
    <On side={side} x={x} y={y}>
      <path d={d} fill="#ffcf57" className="win" stroke="#6a3f1f" strokeWidth="1.7" strokeLinejoin="round" />
      <D>
        <path d={`M0.8,${-h * 0.45}L${w * 0.45},${-h + 1.4}H0.8Z`} fill="#fff3b8" />
        <path d={`M${w / 2},0V${-h}M0,${-h * 0.48}H${w}`} stroke="#6a3f1f" strokeWidth="0.9" />
        <rect x={-1.6} y={0} width={w + 3.2} height={2} rx="0.5" fill="#e9dcc0" {...ol2} strokeWidth="0.6" />
      </D>
    </On>
  );
}

function Door({ side, x, y, w = 10, h = 16, gate }: { side: 'L' | 'R'; x: number; y: number; w?: number; h?: number; gate?: boolean }) {
  const arch = `M0,0V${-h + w / 2}Q${w / 2},${-h - w / 4} ${w},${-h + w / 2}V0Z`;
  let bars = '';
  if (gate) {
    for (let i = 1; i < 4; i++) bars += `M${(w * i) / 4},0V${-h + w / 4}`;
    for (let k = 4; k < h - 3; k += 5) bars += `M0,${-k}H${w}`;
  } else bars = `M${w / 3},0V${-h + 1}M${(w * 2) / 3},0V${-h + 1}`;
  return (
    <On side={side} x={x} y={y}>
      <path d={`M-2.4,0V${-h + w / 2 - 1}Q${w / 2},${-h - w / 4 - 5} ${w + 2.4},${-h + w / 2 - 1}V0Z`} fill="#c9bfae" {...ol} />
      <path d={arch} fill={gate ? '#221613' : '#8a5a30'} {...ol} />
      <D>
        <path d={bars} stroke={gate ? '#8b8f98' : '#5b381c'} strokeWidth={gate ? 1.2 : 0.8} />
        {!gate && <circle cx={w * 0.76} cy={-h * 0.42} r="1" fill="#ffd34d" />}
        <path d={`M-3,0h${w + 6}v2.6h${-(w + 6)}Z`} fill="#ded5c4" {...ol2} />
      </D>
    </On>
  );
}

function Chimney({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Block x={x} y={y} a={4} h={13} c={BRICK} look="stone" />
      <Block x={x} y={y - 12} a={5.2} h={2.6} c={STONE} />
      <D><ellipse cx={x} cy={y - 14.6} rx="2.6" ry="1.3" fill="#2a1a14" /></D>
      <circle cx={x + 1} cy={y - 22} r="3.4" fill="#efeae2" opacity="0.75" className="smoke" />
    </g>
  );
}

function Torch({ x, y, c = '#ffb04a' }: { x: number; y: number; c?: string }) {
  return (
    <g>
      <path d={`M${x - 1.2},${y} L${x - 1.8},${y - 9} H${x + 1.8} L${x + 1.2},${y}Z`} fill="#6b4423" {...ol2} />
      <circle cx={x} cy={y - 12} r="6" fill={c} opacity="0.28" className="flicker" />
      <path d={`M${x - 2.6},${y - 9} Q${x - 3},${y - 13} ${x},${y - 18} Q${x + 3},${y - 13} ${x + 2.6},${y - 9}Z`} fill={c} {...ol2} className="flicker" />
      <D><path d={`M${x - 1.2},${y - 9.4} Q${x},${y - 14} ${x + 1.2},${y - 9.4}Z`} fill="#fff0a8" /></D>
    </g>
  );
}

function Bush({ x, y, s = 1, f }: { x: number; y: number; s?: number; f?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="2" cy="1" rx="12" ry="4" fill="rgba(20,30,10,0.24)" />
      <path d="M-10,0 Q-14,-5 -9,-8 Q-8,-14 -2,-12.6 Q3,-16 7,-11 Q13,-9 10.6,-4 Q12,1 6,1.4 Q-2,3.4 -10,0Z" fill="#4f9c43" {...ol} />
      <path d="M-8.4,-5 Q-7,-11 -1.6,-10.4 Q3,-13 5.6,-9 Q2,-6 -2,-6.4 Q-5,-4.6 -8.4,-5Z" fill="#86c95f" />
      <D>
        <path d="M0,-1.4 q2,-2 4,-0.4 M4,-5 q2,-1.8 4,0 M-6,-1.6 q1.6,-1.6 3.4,0" stroke="#2f6a2f" strokeWidth="1" fill="none" strokeLinecap="round" />
        {f && <path d="M-5,-7h.1M1,-9h.1M5,-5h.1M-2,-3h.1M7,-1.6h.1" stroke={f} strokeWidth="2.8" strokeLinecap="round" />}
      </D>
    </g>
  );
}

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="4" cy="1" rx="15" ry="5" fill="rgba(20,30,10,0.26)" />
      <path d="M-3.6,2 Q-1.8,-6 -2.4,-14 H2.8 Q2,-6 4,2Z" fill="#8a5a30" {...ol} />
      <path d="M-13,-15 Q-18,-22 -11.4,-27 Q-11,-37 -1.6,-37.4 Q8,-41 12,-32 Q19.4,-28 15.4,-20 Q15,-12 6,-12.6 Q-2,-8 -13,-15Z" fill="#57a549" {...ol} />
      <path d="M-12,-21 Q-9.4,-24 -9,-28 Q-7,-34.6 0,-34.4 Q6,-36.6 8.6,-31 Q4,-26 -1,-26.4 Q-5,-20 -12,-21Z" fill="#92d168" />
      <D><path d="M3,-17 q3,-3 6,-0.6 M7,-24 q3,-2.4 5.4,0.4 M-6,-16 q2.4,-2.4 5,-0.4" stroke="#2f6a2f" strokeWidth="1.1" fill="none" strokeLinecap="round" /></D>
    </g>
  );
}

function Pine({ x, y, s = 1, snow }: { x: number; y: number; s?: number; snow?: boolean }) {
  const tiers: [number, number, number][] = [[17, -34, -6], [13.4, -49, -21], [9.4, -62, -36]];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="4" cy="1" rx="14" ry="5" fill="rgba(20,30,10,0.26)" />
      <path d="M-3,2 L-2.4,-8 H2.4 L3,2Z" fill="#7a4d29" {...ol} />
      {tiers.map(([w, t, b]) => (
        <g key={w}>
          <path d={`M0,${t} Q${-w * 0.4},${b - 8} ${-w},${b} Q${-w * 0.72},${b + 3.4} ${-w * 0.5},${b + 1} Q${-w * 0.2},${b + 5} 0,${b + 2} Q${w * 0.24},${b + 5} ${w * 0.5},${b + 1} Q${w * 0.76},${b + 3} ${w},${b} Q${w * 0.4},${b - 8} 0,${t}Z`} fill="#3f8c4a" {...ol} />
          <path d={`M-0.6,${t + 4} Q${-w * 0.42},${b - 6} ${-w * 0.8},${b - 0.8} Q${-w * 0.3},${b - 1} -0.6,${t + 4}Z`} fill={snow ? '#f5f9ff' : '#72bd62'} />
        </g>
      ))}
    </g>
  );
}

const Barrel = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-4.6,-10 Q-6.4,-5 -4.6,0 Q0,2.6 4.6,0 Q6.4,-5 4.6,-10Z" fill="#a8703c" {...ol} />
    <ellipse cy="-10" rx="4.6" ry="2" fill="#d09a5e" {...ol2} />
    <D><path d="M-5.5,-7 Q0,-4.6 5.5,-7 M-5.4,-2.6 Q0,0 5.4,-2.6" stroke="#5b5f68" strokeWidth="1.2" fill="none" /></D>
  </g>
);
const Crate = ({ x, y }: { x: number; y: number }) => (
  <g>
    <Block x={x} y={y} a={6} h={7} c={WOOD} />
    <D><path d={`M${x - 5},${y - 0.4} L${x - 1},${y - 5} M${x + 1},${y + 2} L${x + 5},${y - 6}`} stroke="#5b381c" strokeWidth="0.9" /></D>
  </g>
);
/** ivy climbing a wall through the given points */
function Ivy({ d }: { d: Pt[] }) {
  const r = rng(`ivy${d[0]}`);
  let leaf = '', hi = '';
  d.slice(1).forEach((q, i) => { for (let k = 0; k < 4; k++) { const p = mix(d[i], q, k / 4); const x = p[0] + (r() - 0.5) * 5, y = p[1] + (r() - 0.5) * 3; leaf += `M${n1(x)},${n1(y)}h.1`; if (k % 2) hi += `M${n1(x - 0.6)},${n1(y - 0.8)}h.1`; } });
  return <D><path d={leaf} stroke="#2f6a2f" strokeWidth="5.2" strokeLinecap="round" /><path d={leaf} stroke="#4f9c43" strokeWidth="3.8" strokeLinecap="round" /><path d={hi} stroke="#92d168" strokeWidth="1.8" strokeLinecap="round" /></D>;
}
/** flowers in the grass */
const Flowers = ({ d, c }: { d: string; c: string }) => <D><path d={d} stroke={c} strokeWidth="2.4" strokeLinecap="round" /><path d={d} stroke="#ffd34d" strokeWidth="0.9" strokeLinecap="round" /></D>;
function Flag({ x, y, h, c }: { x: number; y: number; h: number; c: string }) {
  return (
    <g>
      <path d={`M${x},${y}V${y - h}`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d={`M${x},${y}V${y - h}`} stroke="#a8703c" strokeWidth="1" strokeLinecap="round" />
      <g className="flag"><path d={`M${x},${y - h} q5,-2.6 9,0.6 t8,0.8 l-3.6,5 l3,4.8 q-5,1.6 -8.4,-0.8 t-8,-0.4Z`} fill={c} {...ol2} strokeWidth="1" /></g>
    </g>
  );
}
const Banner = ({ side, x, y, h = 20, c }: { side: 'L' | 'R'; x: number; y: number; h?: number; c: string }) => (
  <On side={side} x={x} y={y}>
    <path d={`M0,0H8V${h}L4,${h - 4}L0,${h}Z`} fill={c} {...ol2} />
    <path d={`M0,2.4H8`} stroke="#ffd34d" strokeWidth="1.4" />
    <D><path d={`M4,${h * 0.36}l2.2,3l-2.2,3l-2.2,-3Z`} fill="#ffd34d" /></D>
  </On>
);

export function LandmarkBody({ kind, c }: { kind: Landmark; c: string }) {
  let body: ReactNode;
  switch (kind) {
    case 'village':
      body = (
        <>
          <Tree x={-46} y={T - 8} s={0.95} />
          <Shadow x={-22} y={T - 2} rx={27} ry={10} />
          <Block x={-22} y={T - 4} a={18} h={20} c={PLASTER} look="timber" />
          <Roof x={-22} y={T - 4} a={22} h={20} ph={20} color={shade(c, -0.08)} />
          <Chimney x={-12} y={T - 29} />
          <Win side="R" x={-16} y={T - 2} />
          <Win side="L" x={-35} y={T - 7} w={5} h={8} />
          <Shadow x={18} y={T + 14} rx={32} ry={12} />
          <Block x={18} y={T + 12} a={22} h={24} c={PLASTER} look="timber" />
          <Roof x={18} y={T + 12} a={26.5} h={24} ph={24} color={c} />
          <Win side="R" x={26} y={T + 13} w={7} h={10} />
          <Win side="L" x={0} y={T + 5} w={5} h={9} />
          <Door side="L" x={8} y={T + 18} w={8.4} h={15} />
          <D>
            <path d={`M25,${T + 15.6} l9,-4.5 M-1,${T + 7} l7,3.5 M-17,${T + 0.4} l8,-4`} stroke="#7d4f2a" strokeWidth="3" strokeLinecap="round" />
            <path d={`M26.4,${T + 13}h.1M30,${T + 11.4}h.1M33.4,${T + 9.6}h.1M0,${T + 5.6}h.1M3.6,${T + 7.4}h.1M-15.6,${T - 2}h.1M-12,${T - 3.8}h.1`} stroke="#ff6f91" strokeWidth="2.8" strokeLinecap="round" />
          </D>
          <Ivy d={[[-39, T - 5], [-38, T - 14], [-40, T - 21]]} />
          <Bush x={-38} y={T + 9} s={0.6} f="#ff8fb0" />
          <Bush x={34} y={T + 22} s={0.6} f="#ffe27a" />
          <Barrel x={47} y={T + 12} />
          <g>
            <path d={`M-14,${T + 30}V${T + 14}`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="-14" cy={T + 11} r="7" fill="#ffd36b" opacity="0.25" className="glow" />
            <path d={`M-17,${T + 14}l1,-6h4l1,6Z`} fill="#ffd36b" {...ol2} className="glow" />
          </g>
          <Flowers d={`M-52,${T + 6}h.1M-47,${T + 9}h.1M-26,${T + 18}h.1M-22,${T + 21}h.1`} c="#fff" />
          <Tree x={48} y={T - 6} s={0.72} />
        </>
      );
      break;
    case 'castle':
      body = (
        <>
          <Shadow x={0} y={T + 12} rx={62} ry={20} />
          <Block x={-44} y={T} a={13} h={82} c={STONE} look="stone" />
          <Block x={44} y={T} a={13} h={82} c={STONE} look="stone" />
          <Block x={0} y={T} a={44} h={42} c={STONE} look="stone" crown />
          <Block x={0} y={T - 44} a={16} h={44} c={PALE} look="stone" />
          <Roof x={0} y={T - 10} a={19.5} h={78} ph={35} color={c} />
          <Win side="L" x={-11} y={T - 60} w={6} h={11} round />
          <Win side="R" x={5} y={T - 60} w={6} h={11} round />
          <Flag x={0} y={T - 122} h={18} c="#ffcf3d" />
          <Roof x={-44} y={T} a={16.5} h={82} ph={31} color={c} />
          <Roof x={44} y={T} a={16.5} h={82} ph={31} color={c} />
          <Win side="L" x={-54} y={T - 54} w={5} h={9} round />
          <Win side="R" x={48} y={T - 54} w={5} h={9} round />
          <Ivy d={[[41, T + 2], [44, T - 10], [40, T - 20], [43, T - 30], [40, T - 38]]} />
          <Ivy d={[[-55, T], [-53, T - 12], [-55, T - 22]]} />
          <Banner side="L" x={-36} y={T - 32} h={22} c={shade(c, -0.1)} />
          <Banner side="R" x={26} y={T - 22} h={22} c={shade(c, -0.1)} />
          <Door side="L" x={-21} y={T + 11} w={15} h={25} gate />
          <Torch x={-27} y={T + 6} />
          <Torch x={-1} y={T + 18} />
          <Win side="R" x={9} y={T + 2} w={5} h={9} round />
          <Bush x={34} y={T + 18} s={0.75} />
          <Bush x={-52} y={T + 16} s={0.6} f="#fff" />
        </>
      );
      break;
    case 'tower':
      body = (
        <>
          <Shadow x={2} y={T + 12} rx={38} ry={14} />
          <Block x={0} y={T} a={30} h={11} c={STONE} look="stone" />
          <Block x={0} y={T - 5} a={17} h={54} c={MAGE} look="stone" />
          <Block x={0} y={T - 59} a={19.5} h={4.5} c={PALE} />
          <Block x={0} y={T - 63.5} a={15.5} h={40} c={MAGE} look="stone" />
          <Block x={0} y={T - 101} a={22} h={5} c={PALE} crown={false} />
          <Roof x={0} y={T - 4} a={23} h={102} ph={42} color={c} />
          <circle cx="0" cy={T - 154} r="15" fill="#ffe27a" opacity="0.3" className="glow" />
          <circle cx="0" cy={T - 154} r="7.4" fill="#ffe27a" {...ol} className="glow" />
          <path d={`M-4,${T - 155} Q-3,${T - 159} 1,${T - 159}`} stroke="#fffbe0" strokeWidth="2" fill="none" strokeLinecap="round" />
          <D><path d={Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `M${n1(Math.cos(a) * 17)},${n1(T - 154 + Math.sin(a) * 17)}L${n1(Math.cos(a) * 22)},${n1(T - 154 + Math.sin(a) * 22)}`; }).join('')} stroke="#ffe27a" strokeWidth="1.8" strokeLinecap="round" className="glow" /></D>
          <D>
            <ellipse cx="0" cy={T - 78} rx="30" ry="8" fill="none" stroke="#b9a4ff" strokeWidth="1.3" strokeDasharray="10 5" opacity="0.85" />
          </D>
          <path d={`M-33,${T - 80} l3.4,-7 l3.4,7 l-3.4,7Z M28,${T - 84} l3,-6 l3,6 l-3,6Z M24,${T - 34} l2.6,-5.4 l2.6,5.4 l-2.6,5.4Z`} fill="#a58bff" {...ol2} className="glow" />
          <Win side="L" x={-12} y={T - 34} w={6} h={12} round />
          <Win side="R" x={5} y={T - 34} w={6} h={12} round />
          <Win side="R" x={4.4} y={T - 71} w={6} h={13} round />
          <Win side="L" x={-11} y={T - 71} w={6} h={13} round />
          <Door side="L" x={-13} y={T - 1} w={9} h={17} />
          <Ivy d={[[-15, T - 2], [-13, T - 14], [-15.6, T - 24], [-13, T - 33]]} />
          <Banner side="R" x={4} y={T - 20} h={13} c={shade(c, -0.12)} />
          <Bush x={-30} y={T + 18} s={0.75} f="#c9a4ff" />
          <Bush x={28} y={T + 16} s={0.7} />
          <Flowers d={`M-44,${T + 4}h.1M-40,${T + 8}h.1M42,${T + 6}h.1M38,${T + 9}h.1`} c="#c9a4ff" />
        </>
      );
      break;
    case 'cave':
      body = (
        <>
          <Shadow x={0} y={T + 20} rx={64} ry={15} />
          <path d={`M-62,${T + 8} L-58,${T - 14} L-48,${T - 34} L-34,${T - 46} L-18,${T - 62} L8,${T - 74} L24,${T - 58} L40,${T - 46} L50,${T - 30} L60,${T - 12} L64,${T + 8} Q30,${T + 34} 0,${T + 32} Q-34,${T + 28} -62,${T + 8}Z`} fill="#9a8f82" {...ol} />
          <path d={`M8,${T - 74} L24,${T - 58} L40,${T - 46} L50,${T - 30} L60,${T - 12} L64,${T + 8} Q30,${T + 34} 2,${T + 32} L4,${T - 6} L12,${T - 30} L2,${T - 48}Z`} fill="#6f655b" />
          <path d={`M-18,${T - 62} L8,${T - 74} L2,${T - 48} L-12,${T - 42} L-30,${T - 30} L-34,${T - 46}Z M-58,${T - 14} L-48,${T - 34} L-44,${T - 18} L-50,${T}Z`} fill="#c4b9aa" />
          <path d={`M24,${T - 58} L40,${T - 46} L34,${T - 32} L20,${T - 40}Z`} fill="#8d8276" />
          <D>
            <path d={`M2,${T - 48} L12,${T - 30} L4,${T - 6} M34,${T - 32} L44,${T - 12} L38,${T + 12} M-44,${T - 18} L-50,${T} M20,${T - 40} L24,${T - 20} L16,${T - 2}`} stroke={INK} strokeWidth="0.9" opacity="0.55" fill="none" />
          </D>
          <path d={`M-24,${T - 59} Q-16,${T - 68} -4,${T - 66} Q4,${T - 78} 14,${T - 70} Q24,${T - 66} 27,${T - 55} Q20,${T - 52} 16,${T - 58} Q10,${T - 54} 4,${T - 62} Q-4,${T - 54} -10,${T - 60} Q-18,${T - 52} -24,${T - 59}Z`} fill="#69b04e" {...ol} />
          <path d={`M-42,${T + 16} V${T - 6} Q-26,${T - 38} -8,${T - 4} V${T + 27}Z`} fill="#1b1311" {...ol} />
          <path d={`M-34,${T + 19} V${T - 2} Q-26,${T - 20} -17,${T - 1} V${T + 24}Z`} fill="#ff9b3d" opacity="0.16" className="flicker" />
          <path d={`M-45,${T + 16} V${T - 8} l5,-1 V${T + 17}Z M-11,${T + 27} V${T - 6} l5,1 V${T + 27}Z M-48,${T - 8} L-27,${T - 33} L-3,${T - 5} l-2.4,3.4 L-27,${T - 26} L-45.6,${T - 4}Z`} fill="#9a6535" {...ol} />
          <D>
            <path d={`M-36,${T + 20} L-30,${T + 36} M-18,${T + 25} L-13,${T + 34}`} stroke="#6b6f78" strokeWidth="1.4" />
            <path d={`M-37,${T + 24} l22,5 M-35,${T + 29} l21,4`} stroke="#8a5a30" strokeWidth="2.2" strokeLinecap="round" />
          </D>
          <g className="glow">
            <path d={`M27,${T + 4} L24,${T - 10} L31,${T - 25} L37,${T - 10} L36,${T + 5}Z`} fill="#5fd4ee" {...ol} />
            <path d={`M37,${T + 5} L38,${T - 8} L45,${T - 17} L49,${T - 5} L46,${T + 4}Z M20,${T + 8} L16,${T - 1} L20,${T - 8} L25,${T} L26,${T + 7}Z`} fill="#a58bff" {...ol} />
            <path d={`M31,${T - 25} L24,${T - 10} L27,${T + 4} L30,${T - 8}Z M45,${T - 17} L38,${T - 8} L40,${T + 2}Z`} fill="#dffaff" opacity="0.8" />
          </g>
          <circle cx="34" cy={T - 6} r="22" fill="#7fe4ff" opacity="0.16" className="glow" />
          <D>
            <path d={`M52,${T - 20} q4,10 3,20 M-54,${T - 8} q4,7 3,14`} stroke="#69b04e" strokeWidth="3.6" fill="none" strokeLinecap="round" />
            <path d={`M-27,${T - 25} v6`} stroke={INK} strokeWidth="1.4" /><path d={`M-30,${T - 19} h6 l-1,6 h-4Z`} fill="#ffd36b" {...ol2} className="glow" />
          </D>
          <Torch x={-51} y={T + 8} c={c} />
          <path d={`M-62,${T + 20} l5,-8 l8,-1 l5,6 l-2,7 h-13Z M14,${T + 36} l4,-8 l9,0 l5,6 l-4,5 h-11Z`} fill="#a89d90" {...ol} />
          <Bush x={54} y={T + 18} s={0.65} />
        </>
      );
      break;
    case 'shrine':
      body = (
        <>
          <Shadow x={0} y={T + 14} rx={56} ry={18} />
          <Block x={0} y={T + 2} a={49} h={5} c={PALE} look="stone" />
          <Block x={0} y={T} a={43} h={9} c={PALE} look="stone" />
          <Block x={0} y={T - 7} a={36} h={8} c={PALE} look="stone" />
          <D><path d={`M0,${T - 25} l15,7.5 l-15,7.5 l-15,-7.5Z M0,${T - 21} l7,3.5 l-7,3.5 l-7,-3.5Z`} stroke={shade(c, 0.2)} strokeWidth="1.2" fill={shade(c, 0.6)} fillOpacity="0.5" className="glow" /></D>
          {([[0, -15], [-26, -2], [26, -2], [0, 11]] as Pt[]).map(([x, y], i) => (
            <g key={i}>
              {i === 3 && (
                <>
                  <circle cx="0" cy={T - 34} r="19" fill={shade(c, 0.45)} opacity="0.35" className="glow" />
                  <circle cx="0" cy={T - 34} r="10" fill={shade(c, 0.35)} {...ol} className="glow" />
                  <path d={`M-6,${T - 36} Q-5,${T - 41} 0,${T - 41.4}`} stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  <ellipse cx="0" cy={T - 34} rx="17" ry="5.4" fill="none" stroke={shade(c, 0.6)} strokeWidth="1.8" className="glow" />
                </>
              )}
              <path d={`M${x - 4},${T - 15 + y} V${T - 52 + y} H${x + 4} V${T - 15 + y} Q${x},${T - 12 + y} ${x - 4},${T - 15 + y}Z`} fill="#f7f2e6" {...ol} />
              <path d={`M${x + 1.2},${T - 13.6 + y} V${T - 52 + y} H${x + 4} V${T - 15 + y}Z`} fill="#b9ae9c" />
              <D><path d={`M${x - 1.6},${T - 14 + y} V${T - 51 + y}`} stroke="#cfc5b2" strokeWidth="1" /></D>
              <Block x={x} y={T - 13 + y} a={6} h={3.4} c={PALE} />
              <Block x={x} y={T - 50 + y} a={6.2} h={3.4} c={PALE} />
            </g>
          ))}
          <Block x={0} y={T - 54} a={37} h={6} c={PALE} look="stone" />
          <Roof x={0} y={T - 54} a={41} h={6} ph={23} color={c} />
          <path d={`M0,${T - 93} l3,4 l-3,6 l-3,-6Z`} fill="#ffd34d" {...ol2} className="glow" />
          <D>
            <path d={`M28,${T - 18} Q34,${T - 30} 28,${T - 40} Q24,${T - 48} 30,${T - 54} M-29,${T - 16} Q-34,${T - 26} -28,${T - 34}`} stroke="#4f9c43" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d={`M31,${T - 28}h.1M27,${T - 38}h.1M28,${T - 49}h.1M-32,${T - 24}h.1M-28.6,${T - 33}h.1`} stroke="#86c95f" strokeWidth="3.6" strokeLinecap="round" />
          </D>
          <Torch x={-50} y={T + 12} c={shade(c, 0.35)} />
          <Torch x={50} y={T + 12} c={shade(c, 0.35)} />
          <Bush x={-34} y={T + 21} s={0.6} f="#fff" />
          <Bush x={36} y={T + 21} s={0.6} f="#fff" />
        </>
      );
      break;
    case 'camp':
      body = (
        <>
          <Pine x={-44} y={T - 8} />
          <Pine x={41} y={T - 12} s={0.88} />
          <Pine x={-60} y={T + 4} s={0.6} />
          <Shadow x={0} y={T + 14} rx={38} ry={12} />
          <path d={`M-36,${T + 8} L2,${T - 48} L34,${T + 3} L0,${T + 20}Z`} fill={shade(c, 0.1)} {...ol} />
          <path d={`M0,${T + 20} L2,${T - 48} L34,${T + 3}Z`} fill={shade(c, -0.28)} />
          <path d={`M-24,${T + 12.4} L2,${T - 48} L-14,${T + 15.6}Z M14,${T + 13} L2,${T - 48} L24,${T + 8}Z`} fill="#fff3d6" opacity="0.75" />
          <path d={`M-10,${T + 16.6} L1,${T - 18} L0,${T + 20}Z`} fill="#2b1c15" {...ol2} />
          <path d={`M-12,${T + 16} Q-8,${T} 1,${T - 18} Q-2,${T} -5,${T + 18.4}Z`} fill={shade(c, 0.35)} {...ol2} />
          <path d={`M-36,${T + 8} L2,${T - 48} L34,${T + 3} L0,${T + 20}Z M2,${T - 48} L0,${T + 20}`} fill="none" {...ol} />
          <D>
            <path d={`M-31,${T + 5} L1,${T - 42}`} stroke="rgba(255,255,255,0.6)" strokeWidth="1.4" strokeLinecap="round" />
            <path d={`M-36,${T + 8} L-46,${T + 15} M34,${T + 3} L46,${T + 10}`} stroke="#d8c49a" strokeWidth="1" />
            <path d={`M-46,${T + 12}v5 M46,${T + 7}v5`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          </D>
          <Flag x={2} y={T - 46} h={16} c="#ffd34d" />
          <g>
            <path d={`M-32,${T + 22} l12,6 l0,-5 l-12,-6Z`} fill="#8a5a30" {...ol2} />
            <path d={`M-30,${T + 17} l12,6 l0,-5 l-12,-6Z`} fill="#a8703c" {...ol2} />
            <circle cx="-19" cy={T + 25} r="2.8" fill="#e0b277" {...ol2} /><circle cx="-17" cy={T + 20} r="2.8" fill="#e0b277" {...ol2} />
          </g>
          <D>
            <path d={`M14,${T - 22} l7,8 l-3,4 l-7,-7Z`} fill={shade(c, -0.45)} stroke="#fff3d6" strokeWidth="1" strokeDasharray="2 1.4" />
            <path d={`M-36,${T + 8} Q-18,${T + 15} 0,${T + 20} Q17,${T + 13} 34,${T + 3}`} stroke="#fff3d6" strokeWidth="1.4" fill="none" strokeDasharray="3 2" transform="translate(0 -3)" />
          </D>
          <Crate x={-48} y={T + 10} />
          <g transform={`translate(29 ${T + 21})`}>
            <ellipse cx="0" cy="2" rx="11" ry="5.4" fill="#5a4030" />
            <path d="M-10,1h.1M-6.4,4.6h.1M0,6.2h.1M6.4,4.6h.1M10,1h.1" stroke={INK} strokeWidth="5.6" strokeLinecap="round" />
            <path d="M-10,1h.1M-6.4,4.6h.1M0,6.2h.1M6.4,4.6h.1M10,1h.1" stroke="#aaa093" strokeWidth="3.4" strokeLinecap="round" />
            <circle cx="0" cy="-6" r="15" fill="#ffb04a" opacity="0.22" className="flicker" />
            <path d="M-7,4 L7,-1 M7,4 L-7,-1" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M-7,4 L7,-1 M7,4 L-7,-1" stroke="#8a5a30" strokeWidth="2" strokeLinecap="round" />
            <path d="M-6,1 Q-8,-6 -3,-10 Q-2,-6 0,-18 Q4,-9 5,-11 Q8,-4 5,1 Q0,4 -6,1Z" fill="#ff8a2e" {...ol2} className="flicker" />
            <path d="M-3,1 Q-4,-4 0,-9 Q4,-4 3,1 Q0,2.6 -3,1Z" fill="#ffe27a" className="flicker" />
          </g>
        </>
      );
      break;
    case 'peak':
      body = (
        <>
          <Shadow x={0} y={T + 22} rx={68} ry={14} />
          <path d={`M-70,${T + 9} L-56,${T - 20} L-48,${T - 34} L-36,${T - 58} L-24,${T - 40} L-12,${T - 14} L-4,${T + 24} Q-40,${T + 24} -70,${T + 9}Z`} fill="#a9a3bb" {...ol} />
          <path d={`M-36,${T - 58} L-24,${T - 40} L-12,${T - 14} L-4,${T + 24} L-24,${T + 22} L-30,${T - 12}Z`} fill="#7a7490" />
          <path d={`M-48,${T - 34} L-36,${T - 58} L-26,${T - 43} L-30,${T - 34} L-36,${T - 40} L-42,${T - 30}Z`} fill="#fff" {...ol2} />
          <path d={`M-46,${T + 15} L-34,${T - 14} L-24,${T - 34} L-14,${T - 66} L-2,${T - 88} L8,${T - 110} L18,${T - 92} L26,${T - 72} L40,${T - 46} L52,${T - 18} L66,${T + 8} Q40,${T + 30} 8,${T + 34} Q-22,${T + 30} -46,${T + 15}Z`} fill="#b9b3cb" {...ol} />
          <path d={`M8,${T - 110} L18,${T - 92} L26,${T - 72} L40,${T - 46} L52,${T - 18} L66,${T + 8} Q40,${T + 30} 10,${T + 34} L4,${T - 4} L14,${T - 34} L4,${T - 62}Z`} fill="#7f7998" />
          <path d={`M-14,${T - 66} L-2,${T - 88} L8,${T - 110} L18,${T - 92} L27,${T - 70} L20,${T - 74} L15,${T - 60} L8,${T - 70} L1,${T - 54} L-5,${T - 68} L-13,${T - 56}Z`} fill="#fff" {...ol} />
          <path d={`M8,${T - 110} L18,${T - 92} L27,${T - 70} L20,${T - 74} L15,${T - 60} L9,${T - 71} L10,${T - 90}Z`} fill="#cfdaf0" />
          <D>
            <path d={`M14,${T - 34} L4,${T - 4} L10,${T + 28} M30,${T - 44} L26,${T - 24} L36,${T - 4} M-20,${T - 22} L-12,${T - 2} L-18,${T + 14} M44,${T - 14} L40,${T + 6}`} stroke={INK} strokeWidth="1" opacity="0.5" fill="none" />
            <path d={`M-30,${T - 10} L-22,${T - 28} M-38,${T + 8} L-34,${T - 2}`} stroke="#e4e0ee" strokeWidth="2.4" strokeLinecap="round" />
            <path d={`M-2,${T + 32} L-16,${T + 20} L0,${T + 8} L-12,${T - 6} L2,${T - 18} L-4,${T - 30}`} stroke="#6b4423" strokeWidth="3.4" fill="none" strokeLinejoin="round" />
            <path d={`M-2,${T + 32} L-16,${T + 20} L0,${T + 8} L-12,${T - 6} L2,${T - 18} L-4,${T - 30}`} stroke="#e3c48b" strokeWidth="2" strokeDasharray="3.4 1.6" fill="none" strokeLinejoin="round" />
          </D>
          <path d={`M24,${T + 22} V${T + 8} Q31,${T - 3} 38,${T + 5} V${T + 17}Z`} fill="#221817" {...ol} />
          <path d={`M27,${T + 20.6} V${T + 10} Q31,${T + 3} 35,${T + 8} V${T + 18}Z`} fill="#ff9b3d" opacity="0.55" className="flicker" />
          <D>
            <path d={`M40,${T - 30} L46,${T - 14} L38,${T - 20}Z M-26,${T - 4} L-18,${T - 16} L-16,${T - 2}Z`} fill="rgba(255,255,255,0.3)" />
            <path d={`M34,${T - 52} q5,5 9,13 M-30,${T - 22} q-5,8 -7,16 M50,${T - 16} q5,8 7,15`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d={`M-12,${T + 24} v-7 M4,${T + 6} v-7 M-2,${T - 12} v-6`} stroke="#6b4423" strokeWidth="1.8" strokeLinecap="round" />
          </D>
          <Pine x={-56} y={T + 20} s={0.5} snow />
          <Pine x={54} y={T + 20} s={0.46} snow />
          <path d={`M-40,${T + 28} l4,-7 l8,-1 l5,6 l-3,5 h-12Z`} fill="#d2cde0" {...ol2} />
          <Flag x={8} y={T - 109} h={25} c={c} />
        </>
      );
      break;
    case 'forge':
      body = (
        <>
          <Shadow x={0} y={T + 20} rx={50} ry={14} />
          <Block x={24} y={T - 20} a={8} h={64} c={BRICK} look="stone" />
          <Block x={24} y={T - 82} a={10} h={5} c={STONE} />
          <ellipse cx="24" cy={T - 87} rx="5.4" ry="2.7" fill="#ff8a2a" {...ol2} className="flicker" />
          <circle cx="26" cy={T - 94} r="8" fill="#efeae2" opacity="0.75" className="smoke" />
          <circle cx="34" cy={T - 109} r="10" fill="#efeae2" opacity="0.5" className="smoke s2" />
          <Block x={-4} y={T + 4} a={34} h={30} c={STONE} look="stone" />
          <D>
            <path d={`M-37,${T + 5.4} V${T - 24} M29,${T + 5.4} V${T - 24} M-4,${T + 20} V${T - 9}`} stroke={INK} strokeWidth="4.6" /><path d={`M-37,${T + 5.4} V${T - 24} M29,${T + 5.4} V${T - 24} M-4,${T + 20} V${T - 9}`} stroke="#9a6535" strokeWidth="2.6" />
          </D>
          <Roof x={-4} y={T + 4} a={39.5} h={30} ph={21} color={c} />
          <On side="L" x={-31} y={T + 4}>
            <path d="M-2,0 V-14 Q8,-26 18,-14 V0Z" fill="#c9bfae" {...ol} />
            <path d="M1.4,0 V-12 Q8,-20 14.6,-12 V0Z" fill="#ff7a26" {...ol} className="flicker" />
            <path d="M4,0 Q3,-7 8,-13 Q13,-7 12,0Z" fill="#ffe27a" className="flicker" />
            <rect x="-3" y="0" width="22" height="3" fill="#6b6b76" {...ol2} />
          </On>
          <Win side="R" x={7} y={T + 7} w={10} h={11} />
          <g transform={`translate(8 ${T - 32})`}>
            <circle r="7.6" fill="#8b8f98" {...ol} /><path d="M0,-10V10M-10,0H10M-7,-7L7,7M7,-7L-7,7" stroke={INK} strokeWidth="4.6" /><path d="M0,-9.4V9.4M-9.4,0H9.4M-6.6,-6.6L6.6,6.6M6.6,-6.6L-6.6,6.6" stroke="#8b8f98" strokeWidth="2.6" /><circle r="5.6" fill="#a9adb6" /><circle r="2.4" fill="#4a4d55" {...ol2} />
          </g>
          <g transform={`translate(42 ${T + 21})`}>
            <path d="M-4,4 L-2.4,-3 H4 L6,4Z" fill="#7f5129" {...ol2} />
            <path d="M-11,-10 Q-5,-9.6 -4,-11 H9 V-7 Q4,-6.6 4,-3 H-2 Q-3,-7 -11,-10Z" fill="#6b6f78" {...ol} />
            <path d="M-3,-9.8 H7.6" stroke="#c5cad4" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <D>
            <path d={`M20,${T - 6} l14,-7 M22,${T - 7} v8 M27,${T - 9.6} v9 M32,${T - 12} v7`} stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <path d={`M22,${T + 1} l-2.4,1.2 v3 l4.6,-2.2 v-3Z M27,${T - 0.6} l3,3 l-3,1.6 l-2,-2.4Z`} fill="#a9adb6" {...ol2} />
          </D>
          <Barrel x={-48} y={T + 12} />
          <Crate x={-34} y={T + 24} />
          <D>
            <path d={`M-42,${T + 22}h.1M-46,${T + 24}h.1M-43,${T + 26}h.1`} stroke="#2a2420" strokeWidth="4" strokeLinecap="round" /><path d={`M-43,${T + 22}h.1M-45,${T + 25}h.1`} stroke="#ff7a2a" strokeWidth="1.8" strokeLinecap="round" className="flicker" />
            <path d={`M-20,${T - 24}h.1M-28,${T - 30}h.1M-14,${T - 32}h.1`} stroke="#ffb04a" strokeWidth="1.8" strokeLinecap="round" className="flicker" />
          </D>
        </>
      );
      break;
    case 'town':
      body = (
        <>
          <Shadow x={0} y={0} rx={64} ry={26} />
          <Block x={-34} y={-18} a={22} h={14} c={STONE} look="stone" crown />
          <Block x={34} y={-18} a={22} h={14} c={STONE} look="stone" crown />
          <Block x={0} y={-18} a={16} h={46} c={PALE} look="stone" />
          <Roof x={0} y={-18} a={20} h={46} ph={24} color={c} />
          <g transform="matrix(1 0.5 0 1 -8 -44)">
            <circle r="6" fill="#fffaf0" {...ol} />
            <path d="M0,0V-4M0,0H2.6" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
            <D><path d="M0,-5v.1M5,0h.1M0,5v.1M-5,0h.1" stroke={INK} strokeWidth="1" strokeLinecap="round" /></D>
          </g>
          <Win side="R" x={5} y={-34} w={6} h={10} round />
          <Block x={-36} y={6} a={18} h={19} c={PLASTER} look="timber" />
          <Roof x={-36} y={6} a={22} h={19} ph={18} color="#cf4a30" />
          <Win side="R" x={-30} y={9} w={6} h={8} />
          <Door side="L" x={-47} y={9} w={7} h={12} />
          <Chimney x={-28} y={-18} />
          <Block x={36} y={8} a={17} h={17} c={PLASTER} look="timber" />
          <Roof x={36} y={8} a={20.5} h={17} ph={16} color={shade(c, -0.08)} />
          <Win side="L" x={24} y={9} w={6} h={8} />
          <Win side="R" x={42} y={11} w={6} h={8} />
          <Bush x={-58} y={4} s={0.55} />
          <Bush x={-18} y={16} s={0.55} f="#ffe27a" />
          <Bush x={60} y={6} s={0.5} f="#ff8fb0" />
          <Block x={0} y={22} a={14} h={25} c={STONE} look="stone" crown />
          <Door side="L" x={-11} y={23.6} w={8} h={16} gate />
          <Win side="R" x={4} y={20} w={5} h={8} round />
          <Flag x={5} y={-4} h={20} c={c} />
          <g>
            <Block x={30} y={30} a={10} h={5} c={WOOD} look="planks" />
            <path d="M21,28V16M39,28V16M30,33V21" stroke={INK} strokeWidth="2" />
            <path d="M18,17 L30,23 L42,17 L30,10Z" fill="#fff6e4" {...ol} />
            <path d="M21,18.5 L33,11.8 L36,13.5 L24,20Z M27,21.5 L39,15.2 L42,17 L30,23Z" fill="#d9452a" />
            <path d="M18,17 L30,23 L42,17 L30,10Z M18,17v3l12,6l12,-6v-3" fill="none" {...ol2} />
            <D><path d="M25,25h.1M28,26.4h.1M33,26h.1M36,24.6h.1" stroke="#e8573a" strokeWidth="3" strokeLinecap="round" /></D>
          </g>
          <Flowers d="M-48,18h.1M-43,20h.1M-34,24h.1M46,22h.1M51,20h.1" c="#fff" />
        </>
      );
      break;
    case 'dungeon':
      body = (
        <>
          <Shadow x={0} y={2} rx={62} ry={24} />
          <path d="M-60,6 L-54,-18 L-46,-34 L-34,-44 L-30,-50 L-22,-62 L-12,-54 L4,-60 L14,-55 L24,-65 L33,-48 L46,-34 L54,-16 L60,6 Q30,28 0,28 Q-32,27 -60,6Z" fill="#8f867b" {...ol} />
          <path d="M14,-55 L24,-65 L33,-48 L46,-34 L54,-16 L60,6 Q44,18 24,24 L26,-10 L20,-34Z" fill="#625a53" />
          <path d="M-54,-18 L-46,-34 L-34,-44 L-30,-50 L-22,-62 L-12,-54 L-22,-38 L-36,-26 L-40,-8 L-52,-4Z" fill="#b9afa2" />
          <D><path d="M33,-48 L34,-28 L42,-10 L38,8 M-36,-26 L-30,-8 M-40,-8 L-44,6 M20,-34 L14,-46 M-12,-54 L-6,-44" stroke={INK} strokeWidth="1" opacity="0.55" fill="none" /></D>
          <path d="M-26,-57 Q-18,-66 -10,-55 Q-16,-51 -19,-54 Q-23,-50 -26,-57Z M8,-57 Q12,-62 18,-59 Q26,-68 31,-52 Q26,-49 22,-54 Q14,-50 8,-57Z" fill="#69b04e" {...ol2} />
          {/* carved gate */}
          <path d="M-25,16 V-13 Q-25,-37 0,-37 Q25,-37 25,-13 V16Z" fill="#c9bfae" {...ol} />
          <path d="M14,-32 Q25,-27 25,-13 V16 H16 V-12 Q16,-24 8,-27Z" fill="#978d80" />
          <D><path d="M-25,4h9M-25,-8h9M-21,-22l8,5M-12,-32l5,7M12,-32l-5,7M21,-22l-8,5M25,-8h-9M25,4h-9" stroke={INK} strokeWidth="1" /></D>
          <path d="M-16,16 V-12 Q-16,-28 0,-28 Q16,-28 16,-12 V16Z" fill="#150f1a" {...ol} />
          <path d="M-13,16 H13 L10.6,11 H-10.6Z" fill="#a89f94" {...ol2} /><path d="M-10.6,11 H10.6 L8,6 H-8Z" fill="#7d756a" {...ol2} /><path d="M-8,6 H8 L6,2 H-6Z" fill="#524b44" {...ol2} />
          <path d="M-9,-11 L-3,-8.6 L-8,-7Z M9,-11 L3,-8.6 L8,-7Z" fill="#ff3b30" className="glow" />
          <D><path d="M-12,-24 V-17 M-6,-27 V-18 M0,-28 V-19 M6,-27 V-18 M12,-24 V-17" stroke="#6b6f78" strokeWidth="2" strokeLinecap="round" /></D>
          <path d="M-7,-43 H7 L5.4,-29 H-5.4Z" fill={c} {...ol} />
          <path d="M-2.4,-39.4 q-1.8,0 -1.8,1.8 t-1.2,1.6 q1.2,0 1.2,1.6 t1.8,1.8 M2.4,-39.4 q1.8,0 1.8,1.8 t1.2,1.6 q-1.2,0 -1.2,1.6 t-1.8,1.8" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
          {[-38, 38].map((x) => (
            <g key={x} transform={`translate(${x} 13)`}>
              <path d="M-5,1 L-2.6,-9 H2.6 L5,1Z" fill="#8f867b" {...ol} />
              <path d="M-7,-13 H7 L4,-8 H-4Z" fill="#55504b" {...ol} />
              <circle cy="-18" r="11" fill="#ff8a2a" opacity="0.22" className="flicker" />
              <g className="jr-flame">
                <path d="M-5,-13 Q-7,-19 -2.6,-22 Q-2,-19 0,-28 Q3,-21 4,-22 Q7,-17 5,-13Z" fill="#ff7a26" {...ol2} />
                <path d="M-2.6,-13 Q-3,-17 0,-21 Q3,-17 2.6,-13Z" fill="#ffe27a" />
              </g>
            </g>
          ))}
          <D>
            <path d="M-30,24 l3,-5 l6,-0.6 l3.6,4.4 l-2,3.6 h-9Z M28,25 l3,-5 l6,0 l3,4 l-2,3.4 h-8Z" fill="#a89d90" {...ol2} />
          </D>
          <Ivy d={[[-27, 12], [-29, 0], [-26, -14], [-22, -26]]} />
          <Ivy d={[[30, 8], [28, -6], [29, -18]]} />
          <Bush x={-54} y={9} s={0.55} />
        </>
      );
      break;
  }
  return <g className="landmark">{body}</g>;
}

/** The plot: a thick slab of earth with a stone rim, a lip of grass and, when healthy, a paved path and flowers. */
export function GroundTile({ a = 74, grass = '#8fd06f', level = 0, path = true }: { a?: number; grass?: string; level?: number; path?: boolean }) {
  const r = rng(`plot-${a}-${grass}`);
  const b = a / 2;
  const W: Pt = [-a, 0], S: Pt = [0, b], E: Pt = [a, 0], N: Pt = [0, -b];
  const t = (p: Pt): Pt => [p[0], p[1] + T];
  let lipL = M(t(W)), lipR = M(t(S)), rim = '', rimTop = '', rimSide = '', blades = '', dots = '';
  const k = Math.round(a / 9);
  for (const [A, B, left] of [[W, S, true], [S, E, false]] as [Pt, Pt, boolean][]) {
    let lip = '';
    for (let i = 1; i <= k; i++) {
      const e = mix(t(A), t(B), i / k), m = mix(t(A), t(B), (i - 0.5) / k);
      lip += `Q${n1(m[0])},${n1(m[1] + 5 + r() * 3)} ${n1(e[0])},${n1(e[1] + 1)}`;
    }
    if (left) lipL += `${lip}L${n1(t(S)[0])},${n1(t(S)[1] - 1)}Z`;
    else lipR += `${lip}L${n1(t(E)[0])},${n1(t(E)[1] - 1)}Z`;
  }
  const stone = (p: Pt) => {
    const w = 3 + r() * 1.4;
    const q: Pt[] = [[p[0] - w, p[1]], [p[0], p[1] + w * 0.5], [p[0] + w, p[1]], [p[0], p[1] - w * 0.5]];
    const h = 2.6;
    rimTop += shape(up(q[0], h), up(q[1], h), up(q[2], h), up(q[3], h));
    rimSide += shape(q[1], q[2], up(q[2], h), up(q[1], h));
    rim += shape(q[0], q[1], q[2], up(q[2], h), up(q[3], h), up(q[0], h));
  };
  const step = Math.max(6, Math.round(a / 11));
  for (const [A, B] of [[N, W], [N, E], [W, S], [S, E]] as [Pt, Pt][]) for (let i = 0; i <= step; i++) if (r() > 0.22) stone(t(mix([A[0] * 0.965, A[1] * 0.965], [B[0] * 0.965, B[1] * 0.965], (i + 0.2 + r() * 0.5) / (step + 1))));
  for (let i = 0; i < a / 3; i++) {
    const x = (r() - 0.5) * a * 1.7, y = (r() - 0.5) * a * 0.85;
    if (Math.abs(x) / a + Math.abs(y) / b > 0.84) continue;
    if (i % 5 === 4) dots += `M${n1(x)},${n1(y + T)}h.1`;
    else blades += `M${n1(x - 1.6)},${n1(y + T - 3)}L${n1(x)},${n1(y + T)}L${n1(x + 1.6)},${n1(y + T - 3.2)}`;
  }
  const join = (p: number, A: Pt, B: Pt, k0: number, k1: number) => `${M(up(mix(A, B, p), -T - k0 - 0))}${L(up(mix(A, B, p), -T - k1))}`;
  const boards = [0.16, 0.5, 0.83].map((p) => join(p, W, S, 8, 13) + join(p + 0.1, S, E, 8, 13)).join('') + [0.3, 0.68].map((p) => join(p, W, S, 3, 8) + join(p, S, E, 3, 8)).join('');
  const line = (d: number) => `${M([W[0], -d])}${L([S[0], b - d])}${L([E[0], -d])}`;
  return (
    <g>
      <ellipse cx="6" cy="20" rx={a + 10} ry={a / 2 + 4} fill="rgba(0,0,0,0.2)" />
      <path d={shape(W, S, t(S), t(W))} fill="#b27a45" />
      <path d={shape(S, E, t(E), t(S))} fill="#85552e" />
      <D>
        <path d={line(4.6) + line(9.2)} stroke={INK} strokeWidth="0.9" opacity="0.5" fill="none" />
        <path d={boards} stroke={INK} strokeWidth="0.9" opacity="0.5" />
        <path d={`${M([W[0] + 1, -6.6])}${L([S[0], b - 6])}`} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
      </D>
      <path d={shape(t(N), t(E), t(S), t(W))} fill={grass} />
      <path d={shape(t([-a * 0.9, 0]), t([-a * 0.2, b * 0.7]), t([a * 0.3, b * 0.1]), t([-a * 0.1, -b * 0.75]))} fill={shade(grass, 0.18)} opacity="0.55" />
      <path d={`${shape(W, S, E, t(E), t(N), t(W))}${M(S)}${L(t(S))}`} fill="none" {...ol} strokeWidth="1.6" />
      <path d={lipL} fill={shade(grass, -0.06)} {...ol2} />
      <path d={lipR} fill={shade(grass, -0.24)} {...ol2} />
      {path && (
        <g>
          <path d={`M-9,${n1(T + 8)} Q4,${n1(T + b * 0.5)} -12,${n1(T + b * 0.84)} L0,${n1(T + b * 0.99)} L9,${n1(T + b * 0.88)} Q20,${n1(T + b * 0.5)} 9,${n1(T + 8)}Z`} fill={level ? '#8a7a66' : '#dcb57c'} stroke="rgba(60,36,20,0.5)" strokeWidth="0.9" />
          <D><path d={`M0,${n1(T + b * 0.5)}h5M7,${n1(T + b * 0.62)}h4M-3,${n1(T + b * 0.74)}h5M2,${n1(T + b * 0.88)}h3`} stroke={level ? '#6d6054' : '#f3deb4'} strokeWidth="3.4" strokeLinecap="round" /></D>
        </g>
      )}
      <D>
        <path d={blades} stroke={shade(grass, -0.34)} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {level === 0 && <><path d={dots} stroke="#fff" strokeWidth="3" strokeLinecap="round" /><path d={dots} stroke="#ffcf3d" strokeWidth="1.1" strokeLinecap="round" /></>}
        <path d={rim} fill="#d3cabb" {...ol2} />
        <path d={rimSide} fill="#9c9284" />
        <path d={rimTop} fill="#efe8da" />
      </D>
      {level > 0 && <Embers a={a} level={level} />}
    </g>
  );
}

/** scorched earth and embers on a corrupted plot */
function Embers({ a, level }: { a: number; level: number }) {
  const r = rng(`embers-${a}`);
  const d = Array.from({ length: 6 + level * 2 }, () => `M${n1((r() - 0.5) * a * 1.2)},${n1(T + (r() - 0.5) * a * 0.55)}h.1`).join('');
  return (
    <D>
      <ellipse cx="0" cy={T + 2} rx={a * 0.34} ry={a * 0.15} fill="rgba(30,15,10,0.2)" />
      <path d={d} stroke="#ff7a2a" strokeWidth="2.2" strokeLinecap="round" className="glow" />
    </D>
  );
}
