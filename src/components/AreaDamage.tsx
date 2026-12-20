import type { ReactNode } from 'react';
import { EDGE, type Landmark, rng } from './Overworld';

/** What breaks on each kind of building, and at which corruption level (1 light … 3 ruined; sealed areas use 3). */
type Pts = string;
interface Cut {
  /** first level it shows at, and the last one (a bigger break takes over) */
  at: 1 | 2 | 3;
  until?: 1 | 2;
  /** the broken edge, then the points that close the missing piece above it */
  edge: Pts;
  close: Pts;
  /** no charred beams sticking out (rock, trees) */
  bare?: boolean;
}
interface Damage {
  cuts: Cut[];
  /** holes smashed in walls and roofs: level, x, y, radius */
  holes: [1 | 2 | 3, number, number, number][];
  /** where fire still burns: level, x, y, and the last level when a bigger break removes the spot */
  fires: [1 | 2 | 3, number, number, (1 | 2)?][];
  /** half-width of the building at the ground, for the rubble */
  foot: number;
}

const DAMAGE: Record<Landmark, Damage> = {
  village: {
    cuts: [
      { at: 1, edge: '5,-36 11,-32 16,-38 22,-31 28,-35 33,-30', close: '34,-58 6,-58' },
      { at: 3, edge: '-37,-38 -31,-43 -26,-36 -20,-43 -15,-37 -7,-41', close: '-7,-68 -34,-68' },
    ],
    holes: [[2, 30, -16, 5], [3, -28, -22, 4.5], [2, -14, -33, 4]],
    fires: [[2, 20, -32], [3, -22, -37]],
    foot: 44,
  },
  castle: {
    cuts: [
      { at: 1, edge: '-60,-103 -53,-109 -47,-101 -40,-110 -34,-102 -27,-106', close: '-27,-132 -60,-132' },
      { at: 2, edge: '29,-79 35,-71 41,-82 48,-69 53,-76 60,-71', close: '60,-132 29,-132' },
      { at: 3, edge: '-21,-108 -12,-101 -5,-114 3,-99 10,-108 21,-100', close: '24,-160 -21,-160' },
    ],
    holes: [[1, 8, -54, 6], [2, -38, -40, 5], [3, -8, -78, 5.5], [3, 34, -32, 5]],
    fires: [[2, 44, -72], [3, 0, -102]],
    foot: 60,
  },
  tower: {
    cuts: [
      { at: 1, until: 2, edge: '-13,-140 -7,-134 -1,-143 5,-133 12,-139', close: '34,-192 -34,-192' },
      { at: 3, edge: '-22,-118 -13,-106 -6,-117 2,-98 9,-105 14,-88 22,-94', close: '34,-192 -34,-192' },
    ],
    holes: [[1, 9, -80, 4.5], [2, -9, -101, 5], [2, 8, -44, 6], [3, -10, -62, 5]],
    fires: [[2, 8, -46], [3, 2, -101]],
    foot: 32,
  },
  cave: {
    cuts: [
      { at: 2, edge: '-26,-74 -15,-66 -6,-74 3,-61 14,-70 24,-60 40,-66', close: '40,-100 -26,-100', bare: true },
    ],
    holes: [[1, 24, -48, 6], [2, 40, -30, 6], [3, 18, -24, 7]],
    fires: [[2, 4, -64], [3, 40, -31]],
    foot: 60,
  },
  shrine: {
    cuts: [
      { at: 1, until: 1, edge: '18,-92 22,-80 19,-74 28,-70 26,-61', close: '48,-61 48,-92' },
      { at: 2, edge: '2,-102 7,-86 2,-79 12,-72 8,-64 17,-58 16,-50', close: '50,-58 50,-102' },
      { at: 3, edge: '-33,-40 -28,-36 -24,-41 -19,-35', close: '-19,-51 -24,-47 -28,-52 -33,-47', bare: true },
    ],
    holes: [[1, -16, -74, 5], [3, -8, -82, 4.5], [2, 22, -14, 5]],
    fires: [[2, 10, -68], [3, -16, -72]],
    foot: 48,
  },
  camp: {
    cuts: [
      { at: 1, edge: '-64,-54 -54,-46 -46,-58 -38,-46 -24,-53', close: '-24,-94 -64,-94', bare: true },
      { at: 2, edge: '-13,-42 -6,-34 0,-46 6,-31 12,-39 18,-32', close: '20,-76 -14,-76' },
      { at: 3, edge: '23,-58 33,-50 41,-63 49,-49 60,-57', close: '60,-92 23,-92', bare: true },
    ],
    holes: [[1, 20, -14, 5], [2, -12, -18, 6], [3, 14, -24, 5]],
    fires: [[2, 2, -36], [3, 40, -52]],
    foot: 40,
  },
  peak: {
    cuts: [
      { at: 1, until: 1, edge: '-8,-104 0,-98 6,-108 13,-97 24,-104', close: '40,-156 -14,-156', bare: true },
      { at: 2, until: 2, edge: '-16,-92 -6,-82 3,-95 12,-79 21,-91 34,-80', close: '44,-156 -16,-156', bare: true },
      { at: 3, edge: '-24,-78 -12,-64 -2,-76 9,-58 20,-71 31,-57 46,-66', close: '46,-156 -24,-156', bare: true },
    ],
    holes: [[2, 34, -32, 7], [3, -14, -36, 7]],
    fires: [[2, 10, -80, 2], [3, 9, -62]],
    foot: 64,
  },
  forge: {
    cuts: [
      { at: 1, until: 1, edge: '12,-92 19,-86 25,-95 34,-88', close: '48,-136 12,-136', bare: true },
      { at: 2, edge: '13,-74 19,-67 25,-77 34,-68', close: '48,-136 13,-136', bare: true },
      { at: 3, edge: '-30,-52 -20,-40 -13,-49 -5,-34 2,-44 11,-40', close: '11,-66 -30,-66' },
    ],
    holes: [[1, -20, -42, 5], [2, 18, -38, 5], [3, 20, -14, 5]],
    fires: [[2, -19, -42], [3, -5, -38]],
    foot: 46,
  },
  town: {
    cuts: [
      { at: 1, until: 1, edge: '-13,-74 -6,-68 0,-77 6,-67 13,-73', close: '13,-96 -13,-96' },
      { at: 2, edge: '-20,-62 -12,-54 -4,-65 4,-52 11,-60 20,-54', close: '22,-96 -22,-96' },
      { at: 3, edge: '20,-12 28,-6 35,-15 42,-5 56,-10', close: '56,-26 34,-30 20,-26' },
    ],
    holes: [[1, -42, -18, 5], [2, -28, -12, 4.5], [3, 8, -36, 6], [2, 46, -30, 5]],
    fires: [[2, 2, -55], [3, 36, -9]],
    foot: 54,
  },
  dungeon: {
    cuts: [
      { at: 1, edge: '10,-53 18,-46 25,-55 36,-44', close: '38,-72 10,-72', bare: true },
      { at: 2, edge: '-50,-38 -40,-30 -34,-40 -25,-31 -19,-43 -11,-40 -8,-50', close: '-8,-72 -50,-72', bare: true },
    ],
    holes: [[1, 40, -24, 5], [2, 24, -36, 5], [3, 46, -10, 6]],
    fires: [[2, -28, -34], [3, 25, -50]],
    foot: 60,
  },
};

type Lv = 1 | 2 | 3;
const firesAt = (kind: Landmark, lv: Lv) => DAMAGE[kind].fires.filter((f) => f[0] <= lv && lv <= (f[3] ?? 3));
const cutsAt = (kind: Landmark, lv: Lv) => DAMAGE[kind].cuts.filter((c) => c.at <= lv && lv <= (c.until ?? 3));
const parse = (s: Pts) => s.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
const poly = (s: Pts) => `M${s.split(' ').join(' L')}Z`;
const WHOLE = 'M-260,-300H260V160H-260Z';

/** Bites out of the plot's front edges, from level 2 on. */
const BITES: { at: 2 | 3; edge: Pts; close: Pts }[] = [
  { at: 2, edge: '-100,-5 -92,-8 -84,-1 -75,-2 -68,7 -60,15', close: '-60,44 -100,30' },
  { at: 3, edge: '34,30 42,20 52,21 60,11 70,13 78,8', close: '78,40 34,56' },
];
const bitesAt = (lv: Lv) => BITES.filter((b) => b.at <= lv);

/** One shared clip per kind and level, plus the plot's. Goes in <defs> with SceneDefs. */
export function DamageDefs() {
  const clip = (id: string, cuts: { edge: Pts; close: Pts }[]) => (
    <clipPath id={id} key={id}>
      <path clipRule="evenodd" d={WHOLE + cuts.map((c) => poly(`${c.edge} ${c.close}`)).join('')} />
    </clipPath>
  );
  return (
    <>
      {(Object.keys(DAMAGE) as Landmark[]).flatMap((k) => ([1, 2, 3] as Lv[]).map((lv) => clip(`broken-${k}-${lv}`, cutsAt(k, lv))))}
      {([2, 3] as Lv[]).map((lv) => clip(`plot-${lv}`, bitesAt(lv)))}
      {([2, 3] as Lv[]).map((lv) => (
        <clipPath id={`bites-${lv}`} key={lv}>
          <path d={bitesAt(lv).map((b) => poly(`${b.edge} ${b.close}`)).join('')} />
        </clipPath>
      ))}
      <radialGradient id="puff-dark">
        <stop offset="0" stopColor="#171213" stopOpacity="0.95" />
        <stop offset="0.5" stopColor="#1d1718" stopOpacity="0.66" />
        <stop offset="1" stopColor="#231c1c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="puff-ash">
        <stop offset="0" stopColor="#5d5250" stopOpacity="0.85" />
        <stop offset="0.55" stopColor="#443b3a" stopOpacity="0.5" />
        <stop offset="1" stopColor="#3a3231" stopOpacity="0" />
      </radialGradient>
    </>
  );
}

/** The broken edge to draw: its ends pulled in, since the cut itself runs past the outline. */
function rim(edge: Pts) {
  const e = parse(edge);
  const pull = (a: [number, number], b: [number, number]) => [a[0] + (b[0] - a[0]) * 0.75, a[1] + (b[1] - a[1]) * 0.75] as [number, number];
  const last = e.length - 1;
  return [pull(e[0], e[1]), ...e.slice(1, -1), pull(e[last], e[last - 1])].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
}

/** A jagged hole, wide rather than tall, the same every time for the same place. */
function holePath(x: number, y: number, r: number) {
  const n = rng(`hole${x},${y}`);
  return `M${Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const k = r * (i % 2 ? 0.62 : 1.05) * (0.85 + n() * 0.3);
    return `${(x + Math.cos(a) * k).toFixed(1)},${(y + Math.sin(a) * k * 1.1).toFixed(1)}`;
  }).join(' L')}Z`;
}

/** The plot with pieces of its edge gone. */
export function BrokenPlot({ lv, children }: { lv: Lv; children: ReactNode }) {
  if (lv < 2) return <>{children}</>;
  return (
    <>
      {/* the plot's own shadow, where the missing pieces would have left a bright gap */}
      <ellipse cx="6" cy="22" rx="130" ry="64" fill="rgba(0,0,0,0.28)" clipPath={`url(#bites-${lv})`} />
      {bitesAt(lv).map((b) => {
        const e = parse(b.edge);
        const down = [...e].reverse().map(([x, y]) => `${x},${y + 15}`).join(' ');
        return <path key={b.edge} d={poly(`${b.edge} ${down}`)} fill="#4b3220" stroke="#2a1c12" strokeWidth="1" />;
      })}
      <g clipPath={`url(#plot-${lv})`}>{children}</g>
      {bitesAt(lv).map((b) => (
        <polyline key={b.edge} points={b.edge} fill="none" stroke="#2a1c12" strokeWidth="1.6" strokeLinejoin="round" />
      ))}
    </>
  );
}

/** The building with its broken pieces gone, holes in it and beams sticking out. */
export function BrokenLandmark({ kind, lv, children }: { kind: Landmark; lv: Lv; children: ReactNode }) {
  const d = DAMAGE[kind];
  const cuts = cutsAt(kind, lv);
  const beams = cuts
    .filter((c) => !c.bare)
    .map((c) => {
      const e = parse(c.edge);
      return e
        .slice(1, -1)
        .map(([x, y], i) => `M${x},${y + 8} L${x + (i % 2 ? 4 : -3)},${y - 7 - (i % 3) * 4}`)
        .join('');
    })
    .join('');
  const holes = d.holes.filter((h) => h[0] <= lv);
  return (
    <>
      {beams && <path d={beams} stroke="#1f1612" strokeWidth="2.2" strokeLinecap="round" fill="none" />}
      <g clipPath={`url(#broken-${kind}-${lv})`}>{children}</g>
      {cuts.map((c) => (
        <polyline key={c.edge} points={rim(c.edge)} fill="none" stroke="#1a1210" strokeWidth="2.2" strokeLinejoin="round" />
      ))}
      {holes.map(([, x, y, r]) => (
        <g key={`${x},${y}`}>
          <path d={holePath(x, y, r)} fill="#120c0b" stroke="rgba(20,12,10,0.6)" strokeWidth="1" />
          <path d={`M${x + r * 0.7},${y + r * 0.6} l3,4 l-2,4 l4,5 M${x - r * 0.8},${y - r * 0.4} l-4,-3 l1,-4`} stroke="#1a1210" strokeWidth="1" fill="none" />
        </g>
      ))}
    </>
  );
}

/** Fallen stones and timber around the building, and scorched ground. */
export function Rubble({ kind, lv, seed }: { kind: Landmark; lv: Lv; seed: string }) {
  const n = rng(`rubble-${seed}`);
  const { foot } = DAMAGE[kind];
  const stones: string[] = [];
  const tops: string[] = [];
  const planks: string[] = [];
  for (let i = 0; i < 4 + lv * 5; i++) {
    const a = n() * Math.PI; // the front half, where it can be seen
    const k = foot * (0.8 + n() * 0.5);
    const x = Math.cos(a) * k;
    const y = -10 + Math.sin(a) * k * 0.5;
    const r = 2 + n() * 3.2;
    const p = (v: number) => v.toFixed(1);
    if (i % 4 === 3) planks.push(`M${p(x - 5)},${p(y + n() * 4)} L${p(x + 6)},${p(y - n() * 5)}`);
    else {
      stones.push(`M${p(x - r)},${p(y)} L${p(x - r * 0.5)},${p(y - r * 1.1)} L${p(x + r * 0.5)},${p(y - r)} L${p(x + r)},${p(y)} L${p(x)},${p(y + r * 0.5)}Z`);
      tops.push(`M${p(x - r * 0.5)},${p(y - r * 1.1)} L${p(x + r * 0.5)},${p(y - r)} L${p(x)},${p(y - r * 0.4)}Z`);
    }
  }
  return (
    <g aria-hidden>
      <path d={planks.join('')} stroke="#2a1c14" strokeWidth="2.4" strokeLinecap="round" />
      <path d={stones.join('')} fill="#6d625a" stroke={EDGE} strokeWidth="0.8" />
      <path d={tops.join('')} fill="#978a7e" />
    </g>
  );
}

export function Scorch({ kind, lv }: { kind: Landmark; lv: Lv }) {
  const { foot } = DAMAGE[kind];
  return (
    <g aria-hidden fill="#1c1310">
      <ellipse cx="0" cy="-8" rx={foot * 1.25} ry={foot * 0.6} opacity={0.14 + lv * 0.1} />
      {lv > 1 && <path d="M-88,-18 q10,-9 24,-5 q14,-2 12,6 q-8,9 -22,6 q-16,1 -14,-7Z" opacity="0.5" />}
      {lv > 2 && <path d="M52,-38 q9,-8 20,-4 q13,0 9,7 q-9,7 -19,4 q-13,0 -10,-7Z" opacity="0.5" />}
    </g>
  );
}

/** Small fires still burning in the breaks. */
export function Fires({ kind, lv }: { kind: Landmark; lv: Lv }) {
  return (
    <g aria-hidden>
      {firesAt(kind, lv).map(([, x, y]) => (
        <g key={x} transform={`translate(${x},${y})`}>
          <g className="flicker">
            <path d="M-6,3 Q-8,-5 -3,-9 Q-3,-5 0,-14 Q3,-7 4,-9 Q8,-3 5,3 Q0,6 -6,3Z" fill="#ff6a1f" />
            <path d="M-3,3 Q-4,-2 0,-7 Q4,-2 3,3 Q0,4 -3,3Z" fill="#ffd05a" />
          </g>
        </g>
      ))}
    </g>
  );
}

/** Where the smoke leaves the building: the highest break that shows. */
export function smokeFrom(kind: Landmark, lv: Lv): [number, number] {
  const f = firesAt(kind, lv);
  if (f.length) return [f[f.length - 1][1], f[f.length - 1][2]];
  const cut = cutsAt(kind, lv)[0];
  if (cut) {
    const e = parse(cut.edge);
    return e[Math.floor(e.length / 2)];
  }
  const [, x, y] = DAMAGE[kind].holes[0];
  return [x, y];
}

const Puff = ({ x, y, rx, ry, ash }: { x: number; y: number; rx: number; ry: number; ash?: boolean }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#puff-${ash ? 'ash' : 'dark'})`} />
);

/**
 * A rising column of smoke, bigger at each level. Smoke moves as whole groups, never puff by puff:
 * animating each puff made the map about 8 times slower with every area sealed.
 */
export function Plume({ x, y, lv, big = false, still = false }: { x: number; y: number; lv: number; big?: boolean; still?: boolean }) {
  const n = big ? 5 : 2 + lv;
  return (
    <g aria-hidden className={still ? undefined : 'puff-rise'}>
      {Array.from({ length: n }, (_, i) => (
        <Puff key={i} x={x + i * 5 + (i % 2 ? 5 : -3)} y={y - 8 - i * (big ? 19 : 15)} rx={(big ? 17 : 10) + i * (big ? 6 : 4)} ry={(big ? 14 : 9) + i * (big ? 4 : 3)} ash={i % 2 === 1} />
      ))}
    </g>
  );
}

/** Veins of corruption in a sealed plot. */
export function Veins() {
  const d = 'M-12,-4 L-34,2 L-48,-6 L-70,0 L-96,-12 M-34,2 L-40,14 M14,2 L34,12 L52,4 L74,6 L98,-14 M34,12 L30,24 M0,12 L-8,24 L2,36 M-48,-6 L-58,-22 L-50,-34 M52,4 L64,-14 L56,-30';
  return (
    <g aria-hidden fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke="#0c0708" strokeWidth="6" />
      <path d={d} stroke="#c4231a" strokeWidth="2.4" className="glow" />
    </g>
  );
}

/** Black thorns that have grown over a sealed plot. */
export function Thorns() {
  const vines = 'M-104,-4 Q-92,-44 -72,-22 Q-58,-4 -52,-30 M100,-6 Q92,-46 72,-28 Q60,-14 54,-36 M-40,28 Q-28,0 -16,18 M44,24 Q36,-4 22,14';
  const spikes = 'M-96,-25 l-8,-4 l7,-2Z M-82,-31 l1,-9 l4,8Z M-62,-13 l8,-4 l-4,7Z M93,-27 l8,-4 l-7,-3Z M80,-35 l-1,-9 l-4,9Z M63,-19 l-8,-4 l4,7Z M-29,10 l-3,-8 l6,5Z M35,6 l4,-8 l-7,4Z';
  return (
    <g aria-hidden>
      <path d={vines} stroke="#0d0809" strokeWidth="4.4" fill="none" strokeLinecap="round" />
      <path d={vines} stroke="#3a2526" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d={spikes} fill="#0d0809" />
    </g>
  );
}

/** Smoke behind and in front of a sealed area. Gradients, not a blur filter, so many can be on screen. */
export function SealedSmoke({ H, front }: { H: number; front?: boolean }) {
  return front ? (
    <g aria-hidden className="puff-drift">
      <Puff x={-66} y={14} rx={74} ry={27} />
      <Puff x={62} y={18} rx={78} ry={26} />
      <Puff x={2} y={34} rx={70} ry={20} ash />
      <Puff x={-52} y={-34} rx={46} ry={24} ash />
      <Puff x={64} y={-48} rx={42} ry={24} />
    </g>
  ) : (
    <g aria-hidden>
      <Puff x={-44} y={-58} rx={80} ry={46} />
      <Puff x={52} y={-64} rx={82} ry={50} />
      <Puff x={0} y={-H * 0.85} rx={86} ry={46} />
      <Puff x={-20} y={-H * 0.85 - 26} rx={52} ry={26} ash />
    </g>
  );
}
