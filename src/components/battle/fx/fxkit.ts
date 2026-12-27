/**
 * Small drawing and timing helpers shared by the timelines. Every prop is created through `c.svg`, so it is
 * tracked and swept when the effect ends or is cut. Props start at opacity 0 and are tweened in, which means
 * jumping a timeline to its end always leaves them invisible.
 */
import { gsap } from 'gsap';
import { HERO, MON, TILE_R } from './geometry';
import { arcAt, type Swing } from './moves';
import type { FxContext, Pt, ShoutOpts, TL } from './types';

export const INK = '#1a1228';
export const C = {
  white: '#ffffff',
  gold: '#ffd34d',
  goldPale: '#fff3b0',
  hurt: '#ff6b4a',
  ember: '#ff9b3d',
  emberDeep: '#e0443a',
  ice: '#e8f6ff',
  blue: '#8fd0ff',
  ether: '#8fb0ff',
  green: '#7dffa8',
} as const;

export type Tone = 'white' | 'gold' | 'hurt' | 'blue' | 'green' | 'ether' | 'ember';

/** units from degrees */
export const rad = (d: number) => (d * Math.PI) / 180;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sec = (ms: number) => ms / 1000;

/** local radial glow that blooms and fades. Never covers more than the target. */
export function glow(c: FxContext, tl: TL, at: number, o: { x: number; y: number; rx: number; ry: number; tone: Tone; peak?: number; dur?: number; from?: number; to?: number; layer?: 'front' | 'back' }): void {
  const dur = o.dur ?? 0.25;
  const e = c.svg('ellipse', { cx: o.x, cy: o.y, rx: o.rx, ry: o.ry, fill: `url(#gx-g-${o.tone})`, opacity: 0 }, o.layer ?? 'front');
  const org = `${o.x} ${o.y}`;
  const to = o.to ?? 1.15;
  tl.fromTo(e, { opacity: 0, scale: o.from ?? 0.5, svgOrigin: org }, { opacity: o.peak ?? 0.9, scale: to, duration: dur * 0.3, ease: 'power2.out', immediateRender: false }, at);
  tl.to(e, { opacity: 0, scale: to * 1.08, duration: dur * 0.7, ease: 'power1.in' }, at + dur * 0.3);
}

/**
 * a tapered cut mark. Reveals from its start, holds, fades. Angle in degrees, 0 = left to right.
 * One group: drawn from its own origin along +x, placed at the start point, so scaleX reveals it along the cut
 * (GSAP's svgOrigin is not used on nested groups).
 */
export function slash(c: FxContext, tl: TL, at: number, o: { x: number; y: number; angle: number; len: number; width?: number; color?: string; edge?: string; reveal?: number; hold?: number; fade?: number; layer?: 'front' | 'back' }): void {
  const L = o.len;
  const w = o.width ?? 6;
  const d = `M0 0 Q${L / 2} ${-w * 1.6} ${L} 0 Q${L / 2} ${w * 0.45} 0 0Z`;
  const g = c.svg('g', { opacity: 0 }, o.layer ?? 'front');
  c.svg('path', { d, fill: o.edge ?? INK, stroke: o.edge ?? INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, undefined, g);
  c.svg('path', { d, fill: o.color ?? C.white }, undefined, g);
  const reveal = o.reveal ?? 0.05;
  gsap.set(g, { x: o.x - Math.cos(rad(o.angle)) * (L / 2), y: o.y - Math.sin(rad(o.angle)) * (L / 2), rotation: o.angle, scaleX: 0.02, opacity: 0 });
  tl.set(g, { opacity: 1 }, at);
  tl.to(g, { scaleX: 1, duration: reveal, ease: 'power3.out' }, at);
  tl.to(g, { opacity: 0, duration: o.fade ?? 0.12, ease: 'power1.in' }, at + reveal + (o.hold ?? 0.06));
}

/** an expanding ring of light (shockwave) */
export function ring(c: FxContext, tl: TL, at: number, o: { x: number; y: number; r: number; to: number; color: string; dur?: number; ry?: number; width?: number; layer?: 'front' | 'back' }): void {
  const e = c.svg('ellipse', { cx: o.x, cy: o.y, rx: o.r, ry: o.ry ?? o.r, fill: 'none', stroke: o.color, 'stroke-width': o.width ?? 2.5, opacity: 0 }, o.layer ?? 'front');
  const dur = o.dur ?? 0.3;
  tl.fromTo(e, { opacity: 0.95, scale: 1, svgOrigin: `${o.x} ${o.y}` }, { opacity: 0, scale: o.to / o.r, duration: dur, ease: 'power2.out', immediateRender: false }, at);
}

/** a hit spark mark: a small 4-point star that pops and fades */
export function star(c: FxContext, tl: TL, at: number, o: { x: number; y: number; size: number; color?: string; dur?: number; spin?: number }): void {
  const s = o.size;
  const g = c.svg('g', { opacity: 0 }, 'front');
  const d = `M0 ${-s} L${s * 0.28} ${-s * 0.28} L${s} 0 L${s * 0.28} ${s * 0.28} L0 ${s} L${-s * 0.28} ${s * 0.28} L${-s} 0 L${-s * 0.28} ${-s * 0.28}Z`;
  c.svg('path', { d, fill: o.color ?? C.white, stroke: INK, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, undefined, g);
  gsap.set(g, { x: o.x, y: o.y, scale: 0.3, opacity: 0 });
  const dur = o.dur ?? 0.2;
  tl.to(g, { opacity: 1, scale: 1.1, rotation: o.spin ?? 25, duration: dur * 0.35, ease: 'power2.out' }, at);
  tl.to(g, { opacity: 0, scale: 0.6, rotation: (o.spin ?? 25) * 2, duration: dur * 0.65, ease: 'power1.in' }, at + dur * 0.35);
}

/** hex tile polygon points (matches the app's shield art) */
export const hexPoints = (r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.9).toFixed(1)}`;
  }).join(' ');

/** positions of the six firewall tiles around the hero */
/** the wall stands in front of the hero, toward the enemy: a curved column of six tiles, so the hero's face stays clear */
export const WALL = { x: HERO.x + 20, y: 76, rx: 34, ry: 46 } as const;
export function tileSpots(): Pt[] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = ((-76 + (152 / 5) * i) * Math.PI) / 180;
    return { x: WALL.x + Math.cos(a) * WALL.rx, y: WALL.y + Math.sin(a) * WALL.ry };
  });
}

/**
 * one firewall tile: a large hexagon with a thin translucent fill so the hero shows through, a dark seam and a
 * light edge. Six of them at tileSpots() touch edge to edge and read as one wall.
 */
export function firewallTile(c: FxContext): { g: SVGGElement; flare: SVGElement } {
  const g = c.svg('g', { opacity: 0 }, 'front');
  const pts = hexPoints(TILE_R);
  c.svg('polygon', { points: pts, fill: 'rgba(168,216,255,0.26)', stroke: INK, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, undefined, g);
  c.svg('polygon', { points: pts, fill: 'none', stroke: C.ice, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }, undefined, g);
  const flare = c.svg('polygon', { points: pts, fill: '#ffffff', opacity: 0 }, undefined, g);
  return { g, flare };
}

/** screen shake on the shake layer. Amplitude in CSS px, damped over `dur` seconds. */
export function shake(c: FxContext, tl: TL, at: number, px: number, dur = 0.2): void {
  const a = c.phone ? Math.min(px, 3) : px;
  const steps = 5;
  const el = c.refs.shake;
  for (let i = 0; i < steps; i++) {
    const k = (1 - i / steps) * a * (i % 2 ? 1 : -1);
    tl.to(el, { x: k, y: k * 0.35, duration: dur / steps, ease: 'none' }, at + (i * dur) / steps);
  }
  tl.to(el, { x: 0, y: 0, duration: 0.02, ease: 'none' }, at + dur);
}

/** hit-stop: the timeline already has a gap here; this holds the particles too */
export function hitStop(c: FxContext, tl: TL, at: number, ms: number): void {
  tl.call(() => c.freeze(ms), undefined, at);
}

/** ground-level droplets/dust at a point */
export function dust(c: FxContext, x: number, y: number, n = 6, color = '#e8dcc4'): void {
  c.burst({ x, y, count: n, kind: 'dot', color, speed: [20, 60], angle: [-170, -10], life: [0.3, 0.5], size: [1, 2.2], gravity: 120, drag: 0.4 });
}

/** pivots for the sprite wrappers. Called at the start of every build: clearing a wrapper also clears its origin. */
export function prime(c: FxContext): void {
  const r = c.refs;
  gsap.set(r.hero, { svgOrigin: `${HERO.x} ${HERO.feetY}` });
  gsap.set(r.monster, { svgOrigin: `${MON.x} ${MON.feetY}` });
  gsap.set(r.cam, { transformOrigin: '56% 74%' });
}

/**
 * A trail: a filled crescent that follows a moving tip. It is thick toward the leading end, tapers to a point
 * at the tail, has a soft coloured edge, draws itself from tail to tip with the tip's own speed and then fades quickly,
 * tail first. It is built from short quads that appear in order (opacity only), so it costs nothing to animate.
 * Used for the monsters' whips and tails; the hero's sword draws `crescent` instead. `pts` is the path of the tip.
 * `width` is the half-thickness at the thickest point.
 */
export function trail(c: FxContext, tl: TL, at: number, o: { pts: Pt[]; width?: number; color?: string; edge?: string; reveal?: number; hold?: number; fade?: number }): void {
  const p = o.pts;
  if (p.length < 2) return;
  const W = o.width ?? 5;
  // resample the centre line so the crescent is smooth: 12 stations along a Catmull-Rom-ish curve
  const N = 12;
  const at_ = (u: number): Pt => {
    const f = u * (p.length - 1);
    const k = Math.min(p.length - 2, Math.floor(f));
    const t = f - k;
    const p0 = p[Math.max(0, k - 1)];
    const p1 = p[k];
    const p2 = p[k + 1];
    const p3 = p[Math.min(p.length - 1, k + 2)];
    const q = (a: number, b: number, c2: number, d: number) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t);
    return { x: q(p0.x, p1.x, p2.x, p3.x), y: q(p0.y, p1.y, p2.y, p3.y) };
  };
  const cl: Pt[] = Array.from({ length: N }, (_, i) => at_(i / (N - 1)));
  // thickness profile: 0 at the tail, thickest at 75%, a short point at the tip
  const th = (u: number) => W * Math.sin(Math.PI * Math.pow(u, 1.9)) + 0.4;
  const edgePts = cl.map((q, i) => {
    const a = cl[Math.max(0, i - 1)];
    const b = cl[Math.min(N - 1, i + 1)];
    let nx = -(b.y - a.y);
    let ny = b.x - a.x;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    const t = th(i / (N - 1));
    // the outer edge bulges (the crescent's belly), the inner edge stays close to the path
    return { q, nx, ny, t };
  });
  const seg = (i: number, grow: number) => {
    const A = edgePts[i];
    const B = edgePts[i + 1];
    const pt = (e: typeof A, side: number, k: number) => `${(e.q.x + e.nx * e.t * side * k).toFixed(1)} ${(e.q.y + e.ny * e.t * side * k).toFixed(1)}`;
    return `M${pt(A, 1, grow)} L${pt(B, 1, grow)} L${pt(B, -0.35, grow)} L${pt(A, -0.35, grow)} Z`;
  };
  const reveal = o.reveal ?? 0.1;
  const hold = o.hold ?? 0.02;
  const fade = o.fade ?? 0.1;
  const segs = N - 1;
  const g = c.svg('g', { opacity: 1 }, 'front');
  const col = o.color ?? '#ffffff';
  const edge = o.edge ?? '#ffd34d';
  for (let i = 0; i < segs; i++) {
    const piece = c.svg('g', { opacity: 0 }, undefined, g);
    c.svg('path', { d: seg(i, 1.45), fill: edge, opacity: 0.5, stroke: edge, 'stroke-width': 0.8, 'stroke-linejoin': 'round' }, undefined, piece);
    c.svg('path', { d: seg(i, 1), fill: col, stroke: col, 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, undefined, piece);
    const tIn = at + (reveal * i) / segs;
    tl.set(piece, { opacity: 1 }, tIn);
    // the tail leaves first, each piece in the order it appeared
    tl.to(piece, { opacity: 0, duration: fade * 0.45, ease: 'power1.in' }, at + reveal + hold + (fade * 0.55 * i) / segs);
  }
}

/**
 * The hero's slash: one huge crescent on the blade's own arc, from the wind-up behind the hero to inside the monster. Its
 * leading edge is tied to the sword's angle (arcAt), it stands still with the hit-stop, then the edge runs on with the
 * follow-through while the tail catches up, so it closes instead of just fading. Three layers: a dark-edged coloured rim, the
 * body, a white core, plus two speed lines inside. The paths are redrawn from two numbers (head and tail angle).
 * `x, y` is the centre (the hero's shoulder at the cut), `w` the thickness at the thickest point.
 */
export function crescent(c: FxContext, tl: TL, at: number, o: { swing: Swing; x: number; y: number; rx: number; ry: number; w: number; dur: number; hold: number; fade?: number; rim: string; fill: string }): void {
  const g = c.svg('g', { opacity: 0 }, 'front');
  const mk = (attrs: Record<string, string | number>) => c.svg('path', { d: '', ...attrs }, undefined, g);
  const rim = mk({ fill: o.rim, stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
  const fill = mk({ fill: o.fill });
  const core = mk({ fill: '#ffffff' });
  const lines = [0.74, 0.62].map((r) => ({ r, el: mk({ fill: 'none', stroke: o.fill, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.85 }) }));
  const [a0, , a2, a3] = o.swing.arc;
  const s = { head: a0, tail: a0 };
  const at_ = (a: number, r: number) => `${(o.x + Math.sin(rad(a)) * o.rx * r).toFixed(1)} ${(o.y - Math.cos(rad(a)) * o.ry * r).toFixed(1)}`;
  const N = 26;
  /** a crescent between radius `out` and `out - w`, thickest two thirds of the way to the head, a point at both ends */
  const shape = (out: number, w: number, trim: number): string => {
    const from = s.tail + (s.head - s.tail) * trim;
    const outer: string[] = [];
    const inner: string[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const a = from + (s.head - from) * u;
      const t = Math.sin(Math.PI * Math.pow(u, 1.7));
      outer.push(at_(a, out - (w / o.rx) * 0.12 * (1 - t)));
      inner.push(at_(a, out - (w / o.rx) * (0.12 + 0.88 * t)));
    }
    return `M${outer.join('L')}L${inner.reverse().join('L')}Z`;
  };
  const line = (r: number): string => {
    const span = s.head - s.tail;
    return `M${Array.from({ length: 9 }, (_, i) => at_(s.tail + span * (0.45 + (0.45 * i) / 8), r)).join('L')}`;
  };
  const fade = o.fade ?? 0.18;
  const clock = { t: 0 };
  const lag = a0 + (a2 - a0) * 0.12; // how far the tail has crept along by the time the blow lands
  const draw = () => {
    if (clock.t <= o.dur + o.hold) {
      const p = Math.min(1, clock.t / o.dur);
      s.head = arcAt(o.swing, p);
      s.tail = a0 + (lag - a0) * p * p;
    } else {
      const p = (clock.t - o.dur - o.hold) / fade;
      s.head = a2 + (a3 - a2) * (1 - (1 - p) ** 3);
      s.tail = lag + (a3 - lag) * p * p;
    }
    if (Math.abs(s.head - s.tail) < 1) return;
    // a short arc is a thin one: the crescent swells as it opens and thins as it closes
    const k = Math.min(1, Math.abs(s.head - s.tail) / 120);
    rim.setAttribute('d', shape(1, o.w * k, 0));
    fill.setAttribute('d', shape(0.985, o.w * 0.78 * k, 0.1));
    core.setAttribute('d', shape(0.97, o.w * 0.42 * k, 0.28));
    lines.forEach((l) => l.el.setAttribute('d', line(l.r)));
  };
  tl.set(g, { opacity: 1 }, at + 0.01);
  const len = o.dur + o.hold + fade;
  tl.to(clock, { t: len, duration: len, ease: 'none', onUpdate: draw }, at);
  tl.to(g, { opacity: 0, duration: fade * 0.4, ease: 'power1.in' }, at + len - fade * 0.4);
}

/** where CRITICAL stands (by whoever is hit, clear of the hero's face), and the number under it */
export const CRIT_NUM = { hero: { x: 124, y: 84 }, monster: { x: 226, y: 84 } } as const;
export const critWord = (on: 'hero' | 'monster', life = 0.55): ShoutOpts => ({
  lines: [{ text: 'CRITICAL', x: on === 'hero' ? 150 : 217, y: 46, size: 29 }],
  tone: on === 'hero' ? 'red' : 'gold',
  life,
});
export const FINISH_WORDS: ShoutOpts = {
  lines: [{ text: 'FINISHING', x: 203, y: 72, size: 30 }, { text: 'BLOW', x: 203, y: 114, size: 46 }],
  film: true,
};
/** the enemy's own finishing blow: over the fallen hero, clear of the monster */
export const ENEMY_FINISH_WORDS: ShoutOpts = {
  lines: [{ text: 'FINISHING', x: 104, y: 55, size: 26 }, { text: 'BLOW', x: 104, y: 92, size: 40 }],
  tone: 'red',
  film: true,
};
