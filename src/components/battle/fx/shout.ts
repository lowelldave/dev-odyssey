/**
 * The big moments drawn over the stage in its own units (300 x 150), each with its own timeline:
 *
 *  - `buildShout`: the words CRITICAL and FINISHING BLOW. Each letter slams down from far too big; the line flashes white once
 *    as it lands and throws off an outline, holds while it grows a little, then stretches away. The finishing words also close
 *    film bars over the stage and darken it behind the fighters.
 *  - `buildCutIn`: the close-up of the hero on a slanted band, before the finishing blow's last slash.
 *
 * The caller owns the elements' lifetime (BattleFx.shout and BattleFx.cutIn).
 */
import { gsap } from 'gsap';
import { HERO_POSE_BOUNDS } from '../models/rig';
import { VIEW } from './stageConsts';
import type { ShoutOpts, StageRefs, TL } from './types';

export interface Overlay {
  /** everything to remove at the end */
  els: SVGElement[];
  tl: TL;
}
type Attrs = Record<string, string | number>;

const SVGNS = 'http://www.w3.org/2000/svg';
const INK = '#1a1228';
const DARK = '#05030c';
const GLOW = { gold: '#ffc23d', red: '#ff3b4e' } as const;
/** wider than any stage: shapes that run off both sides */
const WIDE = { x: -260, width: 820 } as const;
/** seconds a letter takes to land, between two letters, and between two lines */
const DROP = 0.08;
const STEP = 0.01;
const LINE = 0.12;
let seq = 0;

function mk<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs, parent: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVGNS, tag) as SVGElementTagNameMap[K];
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent.appendChild(e);
  return e;
}
const overlay = (host: Element): SVGSVGElement =>
  mk('svg', { class: 'gx-shout', viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': 'true' }, host);

/** a top-to-bottom gradient of [colour, opacity] stops, spread evenly */
function gradient(parent: Element, stops: [string, number][]): string {
  const id = `gx-shout-${++seq}`;
  const g = mk('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, mk('defs', {}, parent));
  stops.forEach(([color, o], i) => mk('stop', { offset: i / (stops.length - 1), 'stop-color': color, 'stop-opacity': o }, g));
  return `url(#${id})`;
}

export function buildShout(refs: StageRefs, o: ShoutOpts): Overlay {
  const el = overlay(refs.numbers);
  const els: SVGElement[] = [el];
  const tl = gsap.timeline();
  const still = !!o.still;
  const life = o.life ?? 0.55;
  const glow = GLOW[o.tone ?? 'gold'];
  const cx = o.lines[0].x;
  const cy = o.lines.reduce((s, l) => s + l.y - l.size * 0.36, 0) / o.lines.length;

  if (o.film) {
    // the darkness goes behind the fighters, so their faces stay bright
    const behind = mk('g', {}, refs.back);
    refs.back.prepend(behind);
    els.push(behind);
    const dark = mk('g', {}, behind);
    mk('rect', { ...WIDE, y: cy - 92, height: 184, fill: gradient(dark, [[DARK, 0], [DARK, 0.88], [DARK, 0.88], [DARK, 0]]) }, dark);
    const top = mk('rect', { ...WIDE, y: -80, height: 94, fill: DARK }, el);
    const bottom = mk('rect', { ...WIDE, y: 136, height: 60, fill: DARK }, el);
    if (!still) {
      tl.fromTo(top, { y: -16 }, { y: 0, duration: 0.1, ease: 'power3.out' }, 0);
      tl.fromTo(bottom, { y: 16 }, { y: 0, duration: 0.1, ease: 'power3.out' }, 0);
      tl.fromTo(dark, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0);
      tl.to(dark, { opacity: 0, duration: 0.1 }, life - 0.1);
      tl.to(top, { y: -16, duration: 0.08, ease: 'power2.in' }, life - 0.08);
      tl.to(bottom, { y: 16, duration: 0.08, ease: 'power2.in' }, life - 0.08);
    }
  }

  const all = mk('g', {}, el);
  o.lines.forEach((l, li) => {
    const line = mk('g', {}, all);
    const font = { 'font-size': l.size, class: 'gx-shout-t', 'stroke-linejoin': 'round', 'text-anchor': 'middle', y: l.y };
    const chars = [...l.text];
    // lay the letters out by their real widths, whatever font has loaded
    const probe = mk('text', font, line);
    const widths = chars.map((ch) => {
      probe.textContent = ch;
      return (probe.getComputedTextLength() || l.size * 0.66) + l.size * 0.1;
    });
    probe.remove();
    let x = l.x - widths.reduce((a, b) => a + b, 0) / 2;
    const xs = widths.map((w) => {
      const mid = x + w / 2;
      x += w;
      return mid;
    });
    const pass = (attrs: Attrs) =>
      chars.map((ch, i) => {
        const t = mk('text', { ...font, ...attrs, x: xs[i] }, line);
        t.textContent = ch;
        return t;
      });
    const echo = still ? [] : pass({ fill: 'none', stroke: glow, 'stroke-width': 1.2, opacity: 0 });
    const ink = pass({ fill: INK, stroke: INK, 'stroke-width': l.size * 0.28 });
    const halo = pass({ fill: 'none', stroke: glow, 'stroke-width': l.size * 0.1 });
    const face = pass({ fill: '#ffffff' });
    if (still) return;
    const flash = pass({ fill: '#ffffff', stroke: '#ffffff', 'stroke-width': l.size * 0.12, opacity: 0 });
    const my = l.y - l.size * 0.36;
    const mid = `${l.x} ${my}`;
    const t0 = li * LINE;
    chars.forEach((_, i) => {
      tl.fromTo([ink[i], halo[i], face[i]], { scale: 3.2, opacity: 0, svgOrigin: `${xs[i]} ${my}` }, { scale: 1, opacity: 1, duration: DROP, ease: 'power3.in' }, t0 + i * STEP);
    });
    // the line lands: one white flash, a squash and an outline thrown off it
    const land = t0 + DROP + (chars.length - 1) * STEP;
    tl.set(flash, { opacity: 1 }, land);
    tl.to(flash, { opacity: 0, duration: 0.14, ease: 'power1.out' }, land + 0.02);
    tl.fromTo(line, { scaleX: 1.2, scaleY: 0.82, svgOrigin: mid }, { scaleX: 1, scaleY: 1, duration: 0.16, ease: 'elastic.out(1.1, 0.5)', immediateRender: false }, land);
    tl.set(echo, { opacity: 0.9 }, land);
    tl.fromTo(echo, { scale: 1, svgOrigin: mid }, { scale: 1.6, opacity: 0, duration: 0.24, ease: 'power2.out', immediateRender: false }, land);
  });

  if (still) return { els, tl: tl.to({}, { duration: 0.97 }) };
  tl.fromTo(all, { scale: 1, svgOrigin: `${cx} ${cy}` }, { scale: 1.05, duration: life - 0.1, ease: 'none', immediateRender: false }, 0);
  tl.to(all, { scaleX: 1.4, scaleY: 0.6, opacity: 0, duration: 0.1, ease: 'power2.in' }, life - 0.1);
  return { els, tl };
}

/** the hero's close-up on a slanted band with speed lines; `life` seconds from the first tear to the last */
export function buildCutIn(refs: StageRefs, life: number): Overlay {
  const el = overlay(refs.numbers);
  const tl = gsap.timeline();
  const cx = VIEW.w / 2;
  const cy = 74;
  const h = 92;
  const top = cy - h / 2;
  const band = mk('g', {}, mk('g', { transform: `rotate(-5 ${cx} ${cy})` }, el));
  mk('rect', { ...WIDE, y: top - 5, height: h + 10, fill: INK }, band);
  mk('rect', { ...WIDE, y: top - 3, height: h + 6, fill: '#ffb52e' }, band);
  mk('rect', { ...WIDE, y: top, height: h, fill: gradient(el, [['#16246b', 1], ['#2b57d6', 1], ['#101a52', 1]]) }, band);
  const clip = `gx-shout-${++seq}`;
  mk('rect', { ...WIDE, y: top, height: h }, mk('clipPath', { id: clip }, el));
  const inside = mk('g', { 'clip-path': `url(#${clip})` }, band);
  const lines = mk('g', {}, inside);
  for (let i = 0; i < 26; i++) {
    mk('rect', { x: -300 + ((i * 173) % 900), y: top + (((i * 37) % 100) / 100) * h, width: 60 + ((i * 53) % 120), height: 0.8 + (i % 3) * 0.7, rx: 1, fill: i % 4 ? '#ffffff' : '#ffb52e', opacity: 0.2 + (i % 3) * 0.16 }, lines);
  }
  // the face, from the same hidden portrait the intro uses, cropped to head and shoulders
  const b = HERO_POSE_BOUNDS.guard;
  const bw = b.x1 - b.x0;
  const bh = (b.y1 - b.y0) * 0.47;
  const ph = h * 1.95;
  const pw = (ph * bw) / bh;
  const face = mk('g', {}, inside);
  mk('ellipse', { cx, cy, rx: 62, ry: h * 0.8, fill: '#ffb52e', opacity: 0.3 }, face);
  const art = mk('svg', { x: cx - pw / 2, y: top - h * 0.9, width: pw, height: ph, viewBox: `${b.x0} ${b.y0} ${bw} ${bh}`, preserveAspectRatio: 'xMidYMin slice', overflow: 'visible' }, face);
  art.innerHTML = refs.stage.querySelector('[data-fx="art-hero"]')?.innerHTML ?? '';

  tl.fromTo(band, { scaleY: 0, svgOrigin: `${cx} ${cy}` }, { scaleY: 1, duration: 0.07, ease: 'power3.out' }, 0);
  tl.fromTo(lines, { x: 160 }, { x: -160, duration: life, ease: 'none' }, 0);
  tl.fromTo(face, { x: -190 }, { x: 0, duration: 0.12, ease: 'power4.out' }, 0.03);
  tl.to(face, { x: 9, duration: life - 0.25, ease: 'none' }, 0.15);
  tl.to(face, { x: 320, duration: 0.1, ease: 'power3.in' }, life - 0.12);
  tl.to(band, { scaleY: 0, duration: 0.07, ease: 'power2.in' }, life - 0.07);
  return { els: [el], tl };
}
