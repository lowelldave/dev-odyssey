/**
 * Small drawing and timing helpers shared by the timelines. Every prop is created through `c.svg`, so it is
 * tracked and swept when the effect ends or is cut. Props start at opacity 0 and are tweened in, which means
 * jumping a timeline to its end always leaves them invisible.
 */
import { gsap } from 'gsap';
import { HERO, MON, TILE_R } from './geometry';
import type { FxContext, Pt, TL } from './types';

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
export function slash(c: FxContext, tl: TL, at: number, o: { x: number; y: number; angle: number; len: number; width?: number; color?: string; reveal?: number; hold?: number; fade?: number; layer?: 'front' | 'back' }): void {
  const L = o.len;
  const w = o.width ?? 6;
  const d = `M0 0 Q${L / 2} ${-w * 1.6} ${L} 0 Q${L / 2} ${w * 0.45} 0 0Z`;
  const g = c.svg('g', { opacity: 0 }, o.layer ?? 'front');
  c.svg('path', { d, fill: INK, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, undefined, g);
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
 * A sword trail: a filled crescent that follows the blade tip. It is thick toward the leading end, tapers to a point
 * at the tail, has a soft coloured edge, draws itself from tail to tip with the tip's own speed and then fades quickly,
 * tail first. It is built from short quads that appear in order (opacity only), so it costs nothing to animate.
 * `pts` come from the model's swordTip anchor (see tipPath in moves.ts), so up and down cuts leave different arcs.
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
