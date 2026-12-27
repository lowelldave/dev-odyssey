/**
 * Enemy attacks on the jointed models: one shared beat sheet, a distinct strike per family, built from the monster's own limbs.
 *
 *   normal    wind-up 0-140, strike to the family's impact (260 for most), freeze 50, hero recoil, home by 600
 *   critical  release 0-220, strike to 380 (or later), freeze 100, 6 px shake, "CRITICAL", home by 1000
 *   blocked   the same strike stops at the shield, tiles flare (freeze 70 / 100) and shatter, home by 700 / 1000
 *
 * Joint angles are written as DELTAS from the part's rest angle (the model's own rig) and clamped to its min/max, so a
 * pose can never open a gap. Sign guide for monsters: hanging limbs swing FORWARD (toward the hero, left) with +;
 * standing parts (necks, head, hood, torso) lean BACK with + and forward with -; jaws open with -; the mimic's lid opens with +.
 * Everything the impact owns (sound, bar, number, flash) is called at `hit`.
 */
import { gsap } from 'gsap';
import { GROUND_Y, HERO, HERO_CHEST, HERO_NUM, IMPACT_CRIT, IMPACT_CRIT_2, IMPACT_NORMAL, IMPACT_NORMAL_2, MON, monAt, monCentre, monFront } from './geometry';
import type { AttackIndex } from './attacks';
import { C, CRIT_NUM, ENEMY_FINISH_WORDS, INK, critWord, dust, firewallTile, glow, hitStop, lerp, prime, ring, shake, slash, star, tileSpots, trail } from './fxkit';
import { HP, faceAt, full, heroBrace, heroFall, heroHome, heroHurt } from './moves';
import { attackCount } from './attacks';
import { bindActor, clonePart, pointInPose, poseTo, probe, restTo, setActorFace, type Actor, type Rot } from './rigs';
import type { Family, FxContext, Pt, TL } from './types';

export interface EnemyOpts {
  big: boolean;
  blocked: boolean;
  /** the blow knocks the hero out */
  ko?: boolean;
  /** the blow that ends a lost battle: its words come after the hit, so no CRITICAL and only a short number */
  final?: boolean;
  amount?: number;
  /** the attack plays but costs nothing (training): no bar change, "No damage" instead of a number */
  noDamage?: boolean;
  /** which normal attack (see attacks.ts); 0 or missing is the family's original */
  attack?: AttackIndex;
}

interface Env {
  c: FxContext;
  tl: TL;
  fam: Family;
  big: boolean;
  blocked: boolean;
  /** seconds */
  wind: number;
  hit: number;
  stop: number;
  end: number;
  /** monster x offset at contact for a full lunge (already shortened when blocked) */
  dx: number;
  /** where the blow lands */
  hp: Pt;
  /** prop and particle scale */
  S: number;
  /** pose amplitude: criticals swing wider */
  G: number;
  mon: SVGGElement;
  cen: Pt;
  a: Actor;
  /** the attack that plays (0 or 1) */
  attack: AttackIndex;
  /** a move that shoves the hero sets how far (stage units) the recoil carries him back */
  shove?: number;
}

/* ------------------------------------------------------------------ */
/* pose helpers                                                        */
/* ------------------------------------------------------------------ */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** deltas from rest -> absolute angles, scaled by the amplitude and clamped to each joint's limits */
function abs(a: Actor, d: Rot, g = 1): Rot {
  const out: Rot = {};
  for (const [n, v] of Object.entries(d)) {
    const def = a.rig.parts[n];
    if (!def) continue;
    out[n] = clamp(def.rest + v * g, def.min, def.max);
  }
  return out;
}

/** tween joints to `delta` degrees from rest at `at` */
const P = (e: Env, d: Rot, at: number, dur: number, ease = 'power2.out', g = e.G) => poseTo(e.tl, e.a, { rot: abs(e.a, d, g) }, at, dur, ease);

/** every part back to rest (angles, offsets, scale) */
const R = (e: Env, at: number, dur: number, ease = 'power2.inOut') => restTo(e.tl, e.a, at, dur, ease);

/** the wrapper back to the origin */
const ret = (e: Env, at: number, dur?: number, withY = true) =>
  e.tl.to(e.mon, { x: 0, ...(withY ? { y: 0 } : {}), scaleX: 1, scaleY: 1, rotation: 0, opacity: 1, duration: dur ?? Math.max(0.1, e.end - at), ease: 'power2.inOut' }, at);

/** where a model anchor would be with the given deltas applied (stage units, wrapper at the origin) */
const at_ = (e: Env, d: Rot, anchor: string): Pt => probe(e.a, abs(e.a, d, e.G), anchor, monAt(e.fam, e.c.boss, anchor));

/** the monster's x shift so its front anchor reaches the hero (`k` of the full distance) */
const lunge = (e: Env, k = 1) => e.dx * k;

/** after the freeze: either a straight return, or (blocked) a bounce off the shield first */
function goHome(e: Env, custom?: (at: number) => void) {
  const at = e.hit + e.stop;
  if (e.blocked) {
    e.tl.to(e.mon, { x: e.dx + 38 * e.S, rotation: 6, duration: 0.1, ease: 'power3.out' }, at);
    // after the family's own last chomp or flick (they end by at + 0.1), so the return always has the last word
    R(e, at + 0.1, Math.max(0.15, e.end - at - 0.12));
    ret(e, at + 0.1);
  } else if (custom) custom(at);
  else {
    R(e, at + 0.02, Math.max(0.2, e.end - at - 0.06));
    ret(e, at + 0.04);
  }
}

/* ------------------------------------------------------------------ */
/* hit reaction, charging stance, defeat (also used by the hero's attacks) */
/* ------------------------------------------------------------------ */

/** how each family flinches (deltas from rest, at the strength of a normal hit) */
const HURT: Record<Family, Rot> = {
  slime: { dropA: -22, dropB: 26, dropC: -26, pseudopod: -45, face: 7, core: 12, body: -5 },
  specter: { body: 10, hood: 16, armFU: -45, armNU: -55, tail1: 18, tail2: 22, tail3: 26, clawF: -20, clawN: -25 },
  golem: { torso: 9, head: 18, armFU: -28, armNU: -34, armFL: 20, armNL: 24 },
  hydra: { neck1a: 14, neck1b: 10, head1: 18, neck2a: 12, neck2b: 10, head2: 16, neck3a: 14, neck3b: 10, head3: 16, jaw1: -26, jaw2: -22, jaw3: -26, tail1: 10, tail2: 14, body: -3 },
  mimic: { lid: 36, tongue: 24, body: -3, legFU: -10, legNU: 10 },
  drake: { neckA: 20, neckB: 14, head: 18, jaw: -34, wingF: 26, wingFTip: 22, wingN: 26, wingNTip: 22, tail1: 14, tail2: 18, tail3: 22, body: -4 },
  imp: { torso: 10, head: 16, armFU: -45, armNU: -50, wingF: 30, wingN: 30, tail1: 20, tail2: 26, legFU: 10, legNU: -10 },
  wraith: { body: 8, hood: 15, armFU: -40, armNU: -45, chain: 26, lantern: 22, stripA: 18, stripB: -20, stripC: 20, handN: -20 },
};

/**
 * Knockback by weight: how far the body is shoved (stage units), how much it twists (degrees), how it squashes
 * (sx, below 1 = squashed wider than tall), how long it takes to settle and how. The golem barely moves and settles
 * slowly; the imp is thrown; the slime hardly travels but wobbles wide.
 */
const KNOCK: Record<Family, { x: number; rot: number; sx: number; sy: number; settle: number; ease: string }> = {
  slime: { x: 2, rot: 0, sx: 0.82, sy: 1.12, settle: 0.22, ease: 'elastic.out(1, 0.35)' },
  specter: { x: 9, rot: 7, sx: 0.98, sy: 1.02, settle: 0.18, ease: 'sine.out' },
  golem: { x: 3, rot: 1.5, sx: 0.99, sy: 1.01, settle: 0.24, ease: 'power1.inOut' },
  hydra: { x: 6, rot: 2, sx: 0.97, sy: 1.02, settle: 0.15, ease: 'power2.out' },
  mimic: { x: 5, rot: 3, sx: 0.95, sy: 1.04, settle: 0.14, ease: 'back.out(2)' },
  drake: { x: 7, rot: 3, sx: 0.96, sy: 1.03, settle: 0.16, ease: 'power2.out' },
  imp: { x: 12, rot: 9, sx: 0.94, sy: 1.04, settle: 0.12, ease: 'power3.out' },
  wraith: { x: 8, rot: 4, sx: 0.98, sy: 1.02, settle: 0.2, ease: 'sine.out' },
};

/**
 * The body half of a flinch: the shove from the weight table, then the settle. `until` is the second by which the
 * monster must be still again (the effect's own length), so a heavier settle never makes an attack longer.
 */
export function monHurt(c: FxContext, tl: TL, at: number, o: { big: boolean; stop: number; until?: number }): void {
  const r0 = at + o.stop;
  const a = c.mon;
  const k = o.big ? 1.5 : 1;
  const kn = KNOCK[c.family];
  const w = (c.boss ? 0.75 : 1) * k;
  poseTo(tl, a, { rot: abs(a, HURT[c.family], k) }, r0, 0.06, 'power2.out');
  tl.to(c.refs.monster, { x: kn.x * w, rotation: kn.rot * w, scaleX: 1 - (1 - kn.sx) * w, scaleY: 1 + (kn.sy - 1) * w, duration: 0.06, ease: 'power2.out' }, r0);
  const until = o.until ?? (o.big ? 1.08 : 0.55);
  const settle = Math.max(0.08, Math.min(kn.settle * (o.big ? 1.3 : 1), until - (r0 + 0.06)));
  tl.to(c.refs.monster, { x: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: settle, ease: kn.ease }, r0 + 0.06);
  restTo(tl, a, r0 + 0.07, settle, 'power2.out');
  // the hurt face lands on the impact frame and goes back once the monster has recovered
  tl.call(() => setActorFace(a, 'hurt'), [], at);
  tl.call(() => setActorFace(a, 'normal'), [], r0 + 0.06 + settle);
}

/** the entrance gesture: a short threat when the intro panels clear (deltas from rest) */
const GESTURE: Record<Family, Rot> = {
  slime: { pseudopod: 32, dropA: 22, dropB: -22, dropC: 24, core: 10 },
  specter: { armFU: 60, armNU: 70, clawF: -25, clawN: -25, hood: -8, body: -6 },
  golem: { armFU: 70, armNU: 80, armFL: 30, armNL: 30, torso: -6, head: -6 },
  hydra: { neck1a: -12, head1: -12, jaw1: -32, neck2a: -10, head2: -10, jaw2: -28, neck3a: -12, head3: -10, jaw3: -32 },
  mimic: { lid: 42, tongue: -22, legFU: 8, legNU: -8 },
  drake: { neckA: 14, neckB: 10, head: 10, jaw: -42, wingF: 50, wingFTip: 30, wingN: 50, wingNTip: 30 },
  imp: { armNU: 28, torso: -6, wingF: 26, wingN: 26, tail1: 18, tail2: 22 },
  wraith: { armNU: 40, chain: 36, lantern: 24, hood: -6, body: -3 },
};

/** out fast, hold, back to rest by `at + len` */
export function monGesture(c: FxContext, tl: TL, at: number, len: number): void {
  const a = c.mon;
  const out = Math.min(0.12, len * 0.35);
  const back = Math.min(0.12, len * 0.35);
  poseTo(tl, a, { rot: abs(a, GESTURE[c.family], 1.1) }, at, out, 'power2.out');
  restTo(tl, a, at + len - back, back, 'power2.inOut');
}

const STANCE: Record<Family, Rot> = {
  slime: { pseudopod: -35, dropA: -14, dropB: 16, dropC: -16, face: 5 },
  specter: { body: 6, hood: 8, armFU: -50, armNU: -60, clawF: 25, clawN: 25, tail1: 12, tail2: 14, tail3: 16 },
  golem: { torso: 8, head: 8, armFU: 70, armNU: 80, armFL: 30, armNL: 30, legFU: -10, legNU: 8 },
  hydra: { neck1a: 14, neck1b: 14, head1: 14, neck2a: 14, neck2b: 12, head2: 12, neck3a: 14, neck3b: 12, head3: 12, jaw1: -18, jaw2: -18, jaw3: -18, tail1: 8 },
  mimic: { lid: 26, tongue: 16, legFU: 10, legNU: -10 },
  drake: { neckA: 16, neckB: 12, head: 12, jaw: -26, wingF: 38, wingFTip: 28, wingN: 38, wingNTip: 28, tail1: 8, tail2: 10, body: 3 },
  imp: { armNU: -45, armNL: 10, torso: 6, head: 6, wingF: 24, wingN: 24, tail1: 12, tail2: 16 },
  wraith: { armNU: -40, armNL: -20, chain: -30, lantern: -14, hood: 6, body: 3, stripA: 10, stripC: -10 },
};

/** the charging stance: the monster gathers itself and holds it until the charge is released or broken */
export function monStance(c: FxContext, tl: TL, at: number, dur: number): void {
  poseTo(tl, c.mon, { rot: abs(c.mon, STANCE[c.family], 1) }, at, dur, 'power2.out');
}

/** the defeat: the stagger of the final blow. The monster slumps and sags while the dissolve runs over it. */
export function monDefeat(c: FxContext, tl: TL, at: number, until: number): void {
  const a = c.mon;
  poseTo(tl, a, { rot: abs(a, HURT[c.family], 1.9) }, at, 0.1, 'power3.out');
  tl.call(() => setActorFace(a, 'hurt'), [], at);
  tl.to(c.refs.monster, { x: 10, rotation: 5, scaleY: 0.96, duration: 0.12, ease: 'power2.out' }, at);
  tl.to(c.refs.monster, { x: 6, y: 3, rotation: 9, scaleY: 0.9, duration: Math.max(0.1, until - at - 0.12), ease: 'sine.inOut' }, at + 0.12);
}

/* ------------------------------------------------------------------ */
/* the eight signature moves                                           */
/* ------------------------------------------------------------------ */

function slime(e: Env) {
  const { c, tl, mon, wind, hit, big, S } = e;
  const feet = { x: MON.x - 8, y: MON.feetY - 2 };
  // anticipation: the whole body squashes and the pseudopod is drawn back
  tl.to(mon, { scaleY: big ? 0.45 : 0.55, scaleX: big ? 1.45 : 1.3, duration: wind, ease: 'power2.out' }, 0);
  P(e, { pseudopod: -50, dropA: -16, dropB: 20, dropC: -20, face: 6, core: -8 }, 0, wind);
  tl.call(() => c.burst({ x: feet.x, y: feet.y, count: 3 * S, kind: 'dot', color: c.tint, speed: [10, 40], angle: [-100, -60], life: [0.25, 0.4], size: [1.2, 2.2], gravity: 260 }), [], wind * 0.5);
  const air = hit - wind;
  tl.to(mon, { x: lunge(e), duration: air, ease: 'power1.in' }, wind);
  tl.to(mon, { y: c.boss ? (big ? -36 : -28) : big ? -58 : -46, scaleX: 0.85, scaleY: 1.25, duration: air * 0.55, ease: 'power2.out' }, wind);
  tl.to(mon, { y: 0, scaleX: 1.35, scaleY: 0.7, duration: air * 0.45, ease: 'power2.in' }, wind + air * 0.55);
  // in the air the pseudopod stretches out toward the hero, the drops trail behind
  P(e, { pseudopod: 38, dropA: 24, dropB: -26, dropC: 30, face: -6, core: 10 }, wind, air * 0.55, 'power2.out');
  // the impact: it lashes forward and the drops fling out
  P(e, { pseudopod: 45, dropA: 32, dropB: -34, dropC: 38, face: -8, core: 14 }, hit - 0.05, 0.05, 'power3.out');
  const pud = c.svg('ellipse', { cx: e.hp.x + 6, cy: GROUND_Y + 1, rx: 20 * S, ry: 3.6, fill: c.tint, opacity: 0 });
  tl.fromTo(pud, { opacity: 0.7, scaleX: 0.3, svgOrigin: `${e.hp.x + 6} ${GROUND_Y + 1}` }, { scaleX: 1, opacity: 0, duration: e.end - hit, ease: 'power2.out', immediateRender: false }, hit);
  tl.call(() => c.burst({ x: e.hp.x + 6, y: e.hp.y + 4, count: 14 * S, kind: 'dot', color: [c.tint, '#ffffff', c.tint], speed: [70, 170], angle: [-165, -15], life: [0.3, 0.5], size: [2.4, 4.4], gravity: 520 }), [], hit);
  goHome(e, (at) => {
    // two little hops home, the body wobbles back to its shape
    tl.to(mon, { y: -14, duration: 0.07, ease: 'power2.out' }, at);
    tl.to(mon, { y: 0, duration: 0.07, ease: 'power2.in' }, at + 0.07);
    R(e, at + 0.02, Math.max(0.2, e.end - at - 0.08), 'elastic.out(1, 0.5)');
    ret(e, at + 0.04, Math.max(0.12, e.end - at - 0.04), false);
  });
}

function specter(e: Env) {
  const { c, tl, mon, wind, hit, dx, big } = e;
  // anticipation: the claws are drawn back and spread, the body leans away, then it blinks out
  P(e, { body: 8, hood: 10, armFU: -55, armNU: -70, armFL: 25, armNL: 25, clawF: 28, clawN: 28, tail1: 14, tail2: 16, tail3: 18 }, 0, wind * 0.8);
  tl.to(mon, { opacity: 0, scaleX: 0.85, scaleY: 1.1, duration: wind, ease: 'power1.in' }, 0);
  tl.call(() => c.burst({ x: e.cen.x, y: e.cen.y - 10, count: 2, kind: 'text', text: 'null', color: '#e8f0ff', speed: [14, 30], angle: [-110, -70], life: [0.4, 0.55], size: [10, 12] }), [], 0.02);
  tl.set(mon, { x: dx + 30 }, wind);
  // it reappears reaching through the hero: drawn in front of the hero so the claws are seen (put back when the effect ends)
  tl.call(() => c.monsterInFront(true), [], wind);
  tl.to(mon, { opacity: 1, scaleX: 1.12, scaleY: 0.96, duration: 0.05, ease: 'power2.out' }, wind);
  // it reappears already reaching: body leaning in, both arms swinging through, tails streaming behind
  P(e, { body: -12, hood: -8, armFU: 75, armNU: 90, armFL: 30, armNL: 35, clawF: -20, clawN: -25, tail1: -14, tail2: -20, tail3: -26 }, wind, hit - wind, 'power3.out');
  tl.to(mon, { x: dx, rotation: -9, scaleX: 1, scaleY: 1, duration: hit - wind - 0.02, ease: 'power3.out' }, wind + 0.02);
  // three claw cuts across the hero: the arms rake down through them
  for (let i = 0; i < 3; i++) {
    slash(c, tl, hit - 0.06 + i * 0.016, { x: e.hp.x - 4 + i * 5, y: e.hp.y - 8 + i * 8, angle: 58 - i * 4, len: (big ? 56 : 40) + i * 3, width: 3.5, color: '#eaf0ff', reveal: 0.04, hold: 0.06 });
  }
  P(e, { armFU: 105, armNU: 115, armFL: 10, armNL: 12, clawF: -35, clawN: -40, body: -16 }, hit - 0.05, 0.05, 'power3.out');
  goHome(e, (at) => {
    tl.to(mon, { opacity: 0, duration: 0.06 }, at + 0.02);
    R(e, at + 0.09, 0.01, 'none');
    tl.set(mon, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 }, at + 0.09);
    tl.to(mon, { opacity: 1, duration: 0.16, ease: 'power1.out' }, e.end - 0.16);
  });
}

function golem(e: Env) {
  const { c, tl, mon, hit, big, S } = e;
  const step = -18 * (big ? 1.15 : 1);
  // the fist lands T before the impact and the merge-conflict markers run along the ground to the hero
  const T = big ? 0.17 : 0.15;
  const pound = hit - T;
  const wind = Math.min(e.wind, pound - 0.05);
  // anticipation: both arms rise overhead, the torso and head lean back, the body rocks up on a step
  P(e, { torso: 12, head: 10, armFU: 105, armNU: 118, armFL: 22, armNL: 26, legFU: 14, legNU: -10, footF: -8 }, 0, wind);
  tl.to(mon, { y: c.boss ? -8 : big ? -22 : -16, rotation: -5, scaleY: 1.05, x: step * 0.5, duration: wind, ease: 'power2.out' }, 0);
  // the slam: the arms drop, the torso follows the weight down, the lead leg plants
  P(e, { torso: -14, head: -12, armFU: 16, armNU: 22, armFL: 40, armNL: 44, legFU: 22, legNU: -14, footF: -14 }, wind, pound - wind, 'power4.in');
  tl.to(mon, { y: 0, rotation: 3, scaleY: 0.94, x: step, duration: pound - wind, ease: 'power4.in' }, wind);
  const fist = monAt(e.fam, c.boss, 'front').x + step - 4;
  ring(c, tl, pound, { x: fist, y: GROUND_Y + 3, r: 4, ry: 1.6, to: 30 * S, color: '#e8dcc4', dur: 0.25 });
  tl.call(() => {
    dust(c, fist, GROUND_Y + 2, 6 * S, '#d8cdb4');
    const v = (fist - e.hp.x - 6) / T;
    const size = big ? 26 : 22;
    const rows: Array<[string, string, number, number]> = [
      ['<<<', C.gold, 0, 0],
      ['>>>', C.ember, 18, 14],
      ['<<<', C.gold, 36, 28],
    ];
    rows.forEach(([text, color, dy, lag]) => {
      c.burst({ x: fist - lag, y: GROUND_Y - 6 - dy * 0.55, count: 1, kind: 'text', text, color, speed: [v, v], angle: [180, 180], life: [T + 0.03, T + 0.03], size: [size, size] });
    });
  }, [], pound);
  tl.call(() => dust(c, e.hp.x + 8, GROUND_Y, 5 * S, '#d8cdb4'), [], hit);
  goHome(e);
}

function hydra(e: Env) {
  const { c, tl, mon, wind, hit, big, S } = e;
  // anticipation: the whole body coils back, the three necks draw in and the heads rise
  P(e, { neck1a: 18, neck1b: 14, head1: 16, neck2a: 16, neck2b: 12, head2: 14, neck3a: 16, neck3b: 12, head3: 14, jaw1: -18, jaw2: -18, jaw3: -18, tail1: 14, tail2: 16, body: 3 }, 0, wind);
  tl.to(mon, { x: 10, scaleY: 0.95, scaleX: 1.03, duration: wind, ease: 'power2.out' }, 0);
  tl.to(mon, { x: lunge(e, 0.82), scaleY: 1, scaleX: 1, duration: hit - wind - 0.12, ease: 'power2.out' }, wind);
  // it walks in: the far and near legs alternate, two steps
  const sp = Math.max(0.04, (hit - wind) / 3);
  P(e, { legFU: 20, legNU: -18 }, 0, wind, 'power2.out', 1);
  P(e, { legFU: -14, legNU: 16 }, wind, sp, 'sine.inOut', 1);
  P(e, { legFU: 18, legNU: -16 }, wind + sp, sp, 'sine.inOut', 1);
  P(e, { legFU: 0, legNU: 0 }, wind + sp * 2, sp, 'sine.inOut', 1);
  // three separate bites, one head after the other: the neck shoots out, the jaw gapes, then snaps shut
  const heads = [1, 2, 3];
  const jabs = [hit - 0.08, hit - 0.04, hit];
  heads.forEach((n, i) => {
    const t = jabs[i];
    const o = { [`neck${n}a`]: -30, [`neck${n}b`]: -22, [`head${n}`]: -22, [`jaw${n}`]: -40 } as Rot;
    P(e, o, t - 0.08, 0.06, 'power3.out');
    P(e, { [`jaw${n}`]: 0 }, t - 0.015, 0.03, 'power4.in', 1);
    // the bite mark: two jaws that close on the hero
    const y = e.hp.y - 14 + i * 14;
    const g = c.svg('g', { opacity: 0 });
    c.svg('path', { d: 'M-8 -9 L0 -1 L8 -9 L5 -11 L0 -6 L-5 -11Z', fill: '#fff', stroke: INK, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, undefined, g);
    c.svg('path', { d: 'M-8 9 L0 1 L8 9 L5 11 L0 6 L-5 11Z', fill: '#fff', stroke: INK, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, undefined, g);
    gsap.set(g, { x: e.hp.x + 2, y, scale: 1.5 * (big ? 1.4 : 1) });
    tl.fromTo(g, { opacity: 1, scaleY: 2.8 * (big ? 1.4 : 1) }, { scaleY: 1.5 * (big ? 1.4 : 1), duration: 0.04, ease: 'power3.in', immediateRender: false }, t - 0.04);
    tl.to(g, { opacity: 0, duration: 0.14 }, t + 0.06);
  });
  tl.call(() => c.burst({ x: e.hp.x, y: e.hp.y, count: 5 * S, kind: 'spark', color: ['#fff', C.gold], speed: [80, 170], angle: [-200, -100], life: [0.2, 0.32], size: [3, 5] }), [], hit);
  goHome(e);
}

function mimic(e: Env) {
  const { c, tl, mon, wind, hit, big, S } = e;
  // the pop-up window that announces the ambush
  const win = c.svg('g', { opacity: 0 }, 'front');
  c.svg('rect', { x: -9, y: -7, width: 18, height: 14, rx: 1.5, fill: '#fff', stroke: INK, 'stroke-width': 1.4 }, undefined, win);
  c.svg('rect', { x: -9, y: -7, width: 18, height: 4, fill: '#d9465a', stroke: INK, 'stroke-width': 1.4 }, undefined, win);
  c.svg('path', { d: 'M-2 -1.5 L2 4.5 M2 -1.5 L-2 4.5', stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, undefined, win);
  gsap.set(win, { x: e.cen.x, y: e.cen.y - 38 - (c.boss ? 14 : 0), scale: 0.4 });
  tl.to(win, { opacity: 1, scale: 1, duration: 0.07, ease: 'back.out(2)' }, 0.02);
  tl.to(win, { opacity: 0, scale: 0.6, duration: 0.06 }, wind + 0.02);
  // anticipation: the chest sinks onto its legs and the lid swings wide
  const lw = c.boss ? 0.72 : 1; // the boss lid opens less: it is already the tallest chest
  P(e, { lid: 38 * lw, tongue: 18, legFU: 12, legNU: -12, body: 2 }, 0, wind);
  tl.to(mon, { scaleY: 0.8, scaleX: 1.1, duration: wind, ease: 'power2.out' }, 0);
  // the lunge: the whole chest hops forward, the lid at its widest, the tongue lashing out
  tl.to(mon, { x: lunge(e), scaleY: 1.18, scaleX: 0.92, duration: hit - wind - 0.03, ease: 'power4.in' }, wind);
  P(e, { lid: 44 * lw, tongue: -26 }, wind, hit - wind - 0.03, 'power2.out');
  // it hops in on its stubby legs: far and near alternate
  const hs = Math.max(0.04, (hit - wind - 0.03) / 2);
  P(e, { legFU: -16, legNU: 14, footF: 8 }, wind, hs, 'sine.inOut', 1);
  P(e, { legFU: 14, legNU: -16, footN: 8 }, wind + hs, hs, 'sine.inOut', 1);
  // chomps: shut, open, shut
  P(e, { lid: -30, tongue: 20 }, hit - 0.03, 0.03, 'power3.in');
  tl.to(mon, { scaleY: 0.78, scaleX: 1.08, duration: 0.03, ease: 'power3.in' }, hit - 0.03);
  P(e, { lid: 38 * lw, tongue: -10 }, hit + e.stop, 0.05, 'power2.out');
  tl.to(mon, { scaleY: 1.1, scaleX: 0.96, duration: 0.05, ease: 'power2.out' }, hit + e.stop);
  P(e, { lid: -30, tongue: 14 }, hit + e.stop + 0.05, 0.04, 'power3.in');
  tl.to(mon, { scaleY: 0.82, scaleX: 1.06, duration: 0.04, ease: 'power3.in' }, hit + e.stop + 0.05);
  // jaws closing on the hero
  const jaws = c.svg('g', { opacity: 0 });
  const up = c.svg('g', {}, undefined, jaws);
  const low = c.svg('g', {}, undefined, jaws);
  const row = (sign: number) => Array.from({ length: 4 }, (_, i) => `M${-12 + i * 7} 0 L${-8.5 + i * 7} ${sign * 9} L${-5 + i * 7} 0`).join(' ');
  c.svg('path', { d: row(1), fill: '#fff', stroke: INK, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, undefined, up);
  c.svg('path', { d: row(-1), fill: '#fff', stroke: INK, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, undefined, low);
  gsap.set(jaws, { x: e.hp.x + 2, y: e.hp.y, scale: big ? 2.3 : 1.6, opacity: 0 });
  gsap.set(up, { y: -16 });
  gsap.set(low, { y: 16 });
  tl.set(jaws, { opacity: 1 }, hit - 0.07);
  tl.to(up, { y: -1, duration: 0.07, ease: 'power3.in' }, hit - 0.07);
  tl.to(low, { y: 1, duration: 0.07, ease: 'power3.in' }, hit - 0.07);
  tl.to(jaws, { opacity: 0, duration: 0.14 }, hit + 0.08);
  tl.call(() => c.burst({ x: e.hp.x, y: e.hp.y, count: 4 * S, kind: 'spark', color: ['#fff', C.gold], speed: [70, 150], angle: [-190, -110], life: [0.2, 0.3], size: [3, 4.5] }), [], hit);
  // the chomps end at hit + 0.14: head home after that
  goHome(e, (at) => {
    R(e, at + 0.1, Math.max(0.15, e.end - at - 0.1));
    ret(e, at + 0.1);
  });
}

function drake(e: Env) {
  const { c, tl, mon, wind, hit, big, S } = e;
  // anticipation: the neck rears back, the wings flare, the jaw opens and the chest fills
  const rear: Rot = { neckA: 26, neckB: 22, head: 20, jaw: -36, wingF: 48, wingFTip: 34, wingN: 48, wingNTip: 34, tail1: 12, tail2: 14, tail3: 16, body: 4 };
  const fire: Rot = { neckA: -8, neckB: -14, head: -16, jaw: -50, wingF: 56, wingFTip: 40, wingN: 56, wingNTip: 40, tail1: 16, tail2: 18, tail3: 20, body: -3 };
  P(e, rear, 0, wind);
  tl.to(mon, { rotation: 4, scaleY: 1.03, duration: wind, ease: 'power2.out' }, 0);
  const m0 = at_(e, rear, 'projectile');
  const m1 = at_(e, fire, 'projectile');
  glow(c, tl, 0.02, { x: m0.x, y: m0.y, rx: 12, ry: 12, tone: 'ember', peak: 0.8, dur: wind + 0.06, from: 0.3, to: 1 });
  // the neck snaps forward and the breath runs out of the mouth
  P(e, fire, wind, hit - wind, 'power3.in');
  tl.to(mon, { rotation: -4, scaleY: 1, duration: hit - wind, ease: 'power2.in' }, wind);
  const mx = m1.x;
  const my = m1.y;
  // the breath: three flame layers with wavy, tongue-shaped outlines that grow from the mouth and reach the hero at the hit,
  // flickering as they go. A boss critical is clearly the biggest.
  const spread = (big ? 30 : 21) * (c.boss ? (big ? 1.6 : 1.25) : 1);
  const layers: Array<{ k: number; fill: string; stroke: boolean; ph: number }> = [
    { k: 1, fill: C.ember, stroke: true, ph: 0 },
    { k: 0.66, fill: C.gold, stroke: false, ph: 1.7 },
    { k: 0.36, fill: '#fff3b0', stroke: false, ph: 3.1 },
  ];
  const tx = e.hp.x;
  const apex = `${mx} ${my}`;
  layers.forEach((ly, li) => {
    const sp = spread * ly.k;
    const L = mx - tx;
    const top: Pt[] = [];
    const bot: Pt[] = [];
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = mx - u * L;
      const h = sp * (0.1 + 0.9 * Math.pow(u, 0.85));
      top.push({ x, y: my - h * (1 + 0.16 * Math.sin(u * 17 + ly.ph)) });
      bot.push({ x, y: my + h * (1 + 0.16 * Math.sin(u * 15 + ly.ph + 1.3)) });
    }
    const hEnd = (top[n].y - my) * -1;
    const cap: Pt[] = [];
    for (let k = 1; k <= 8; k++) {
      const v = k / 9;
      cap.push({ x: tx - 8 * Math.sin(Math.PI * v) * (0.7 + 0.3 * Math.cos(Math.PI * v * 3 + ly.ph)), y: my - hEnd + 2 * hEnd * v });
    }
    const all = [...top, ...cap, ...bot.reverse()];
    const d = 'M' + all.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L') + 'Z';
    const el = c.svg('path', { d, fill: ly.fill, opacity: 0, ...(ly.stroke ? { stroke: INK, 'stroke-width': 1.4, 'stroke-linejoin': 'round' } : {}) });
    const peak = li === 0 ? (c.boss ? 1 : 0.92) : 0.95;
    tl.fromTo(el, { opacity: peak, scaleX: 0.05, svgOrigin: apex }, { scaleX: 1, duration: hit - wind, ease: 'power2.out', immediateRender: false }, wind);
    // flicker: the layers breathe out of step
    tl.to(el, { scaleY: li === 1 ? 0.84 : 1.14, duration: 0.04, yoyo: true, repeat: 5, ease: 'sine.inOut', svgOrigin: apex }, wind + li * 0.013);
    tl.to(el, { opacity: 0, duration: 0.18 }, hit + 0.02);
  });
  const n = 9;
  for (let i = 0; i < n; i++) {
    tl.call(() => c.burst({ x: mx, y: my, count: 3 * S * (c.boss && big ? 1.6 : 1), kind: i % 3 ? 'dot' : 'spark', color: [C.ember, C.gold, C.emberDeep], speed: [260, 400], angle: [168, 192], life: [0.16, 0.28], size: [2, 3.6], gravity: 30, drag: 0.9 }), [], wind + (i * (hit - wind - 0.02)) / n);
  }
  // the loading spinner at the hero
  const sp = c.svg('g', { opacity: 0 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.svg('circle', { cx: Math.cos(a) * 9, cy: Math.sin(a) * 9, r: 2.2, fill: '#fff', stroke: INK, 'stroke-width': 1, opacity: 0.2 + 0.8 * (i / 7) }, undefined, sp);
  }
  gsap.set(sp, { x: e.hp.x + 2, y: e.hp.y, scale: big ? 1.5 : 1, opacity: 0 });
  tl.to(sp, { opacity: 1, duration: 0.05 }, hit - 0.1);
  tl.to(sp, { rotation: 540, duration: 0.32, ease: 'power1.out' }, hit - 0.1);
  tl.to(sp, { opacity: 0, duration: 0.12 }, hit + 0.2);
  tl.call(() => c.burst({ x: e.hp.x, y: e.hp.y, count: 6 * S, kind: 'dot', color: [C.ember, C.gold], speed: [60, 150], angle: [-180, 0], life: [0.25, 0.4], size: [1.6, 2.8], gravity: 220 }), [], hit);
  goHome(e, (at) => {
    // the jaw closes, the wings fold, the neck settles
    R(e, at + 0.02, Math.max(0.2, e.end - at - 0.06), 'power2.inOut');
    ret(e, at + 0.04, Math.max(0.1, e.end - at - 0.04));
  });
}

function imp(e: Env) {
  const { c, tl, mon, wind, hit, S } = e;
  const release = wind - 0.02;
  // anticipation: the throwing arm cocks back, the body leans away, the wings and tail whip up
  P(e, { armNU: -62, armNL: 24, torso: 9, head: 8, wingF: 22, wingN: 22, tail1: 16, tail2: 22, legFU: 8, legNU: -8 }, 0, wind);
  // the throw: the arm and the body come through together
  const thrown: Rot = { armNU: 40, armNL: -14, torso: -12, head: -9, wingF: -4, wingN: -4, tail1: -10, tail2: -16 };
  P(e, thrown, release - 0.04, 0.08, 'power3.in');
  tl.to(mon, { x: lunge(e, 0.12), duration: 0.1, ease: 'power2.out' }, release - 0.04);
  // a quick step into the throw: the back leg comes through, the front plants
  P(e, { legFU: 22, legNU: -20, legFL: 10, legNL: 10 }, release - 0.04, 0.08, 'power2.out', 1);
  // the fork leaves the hand: a copy flies the loop to the hero and back, the real one is hidden meanwhile
  const forkEl = e.a.parts.get('fork');
  const P0 = at_(e, thrown, 'projectile');
  const P1: Pt = { x: e.hp.x + 4, y: e.hp.y - 2 };
  const restHand = monAt(e.fam, c.boss, 'projectile');
  const outer = c.svg('g', { opacity: 0 }, 'front');
  const scaleK = 1;
  clonePart(e.a, 'fork', 'projectile', outer, restHand);
  if (forkEl) {
    const R_ = 7 * S;
    const prox = { t: 0 };
    const flight = hit - release;
    const place = () => {
      const t = prox.t;
      const lt = Math.min(1, Math.max(0, (t - 0.28) / 0.44));
      const th = lt * Math.PI * 2;
      const x = lerp(P0.x, P1.x, t) + R_ * Math.sin(th);
      const y = lerp(P0.y, P1.y, t) - R_ * (1 - Math.cos(th)) * 0.9;
      gsap.set(outer, { x, y, rotation: -720 * t - 20, scale: scaleK });
      if (lt > 0 && lt < 1 && Math.random() < 0.8) c.burst({ x, y, count: 1, kind: 'dot', color: [C.gold, '#fff'], speed: [0, 12], angle: [0, 360], life: [0.18, 0.3], size: [1, 2] });
    };
    tl.set(forkEl, { display: 'none' }, release);
    tl.set(outer, { opacity: 1, x: P0.x, y: P0.y, rotation: -20, scale: scaleK }, release);
    tl.to(prox, { t: 1, duration: flight, ease: 'power1.in', onUpdate: place }, release);
    tl.call(() => c.burst({ x: lerp(P0.x, P1.x, 0.5), y: lerp(P0.y, P1.y, 0.5) - R_, count: 1, kind: 'text', text: '∞', color: c.tint, speed: [0, 4], angle: [-90, -90], life: [0.3, 0.4], size: [11 * S, 12 * S] }), [], release + flight * 0.5);
    // after the freeze the fork returns to the hand (the loop of a boomerang), the hand catches it
    const back = e.end - 0.12 - (hit + e.stop + 0.04);
    tl.to(prox, { t: 0, duration: Math.max(0.15, back), ease: 'power1.inOut', onUpdate: () => {
      const t = lerp(0, 1, prox.t);
      gsap.set(outer, { x: lerp(restHand.x, P1.x, t), y: lerp(restHand.y, P1.y, t) - Math.sin(t * Math.PI) * 14, rotation: 360 * t });
    } }, hit + e.stop + 0.04);
    tl.set(forkEl, { display: '' }, e.end - 0.1);
    tl.set(outer, { opacity: 0 }, e.end - 0.1);
  }
  tl.call(() => c.burst({ x: e.hp.x + 4, y: e.hp.y, count: 6 * S, kind: 'spark', color: [C.gold, '#fff'], speed: [80, 180], angle: [-200, -100], life: [0.2, 0.32], size: [3, 5] }), [], hit);
  goHome(e, (at) => {
    // the empty hand opens, the arm comes back to catch
    P(e, { armNU: 20, armNL: -6, torso: -3 }, at, 0.08, 'power2.out');
    R(e, at + 0.1, Math.max(0.15, e.end - at - 0.12));
    ret(e, at + 0.1);
  });
}

function wraith(e: Env) {
  const { c, tl, mon, wind, hit, S } = e;
  // anticipation: the lantern arm draws back, the chain swings away, the body rises and the lantern flares
  const back: Rot = { armNU: -48, armNL: -16, chain: -42, lantern: -16, body: 3, hood: 8, armFU: -26, stripA: 8, stripC: -8 };
  const thrown: Rot = { armNU: 44, armNL: 10, chain: 38, lantern: 22, body: -5, hood: -8, armFU: 20, stripA: -10, stripC: 12 };
  P(e, back, 0, wind);
  tl.to(mon, { y: -8, scaleY: 1.06, duration: wind, ease: 'power2.out' }, 0);
  const L0 = at_(e, back, 'projectile');
  glow(c, tl, 0.02, { x: L0.x, y: L0.y - 8, rx: 14 * S, ry: 14 * S, tone: 'ember', peak: 0.95, dur: wind + 0.1, from: 0.4, to: 1.1 });
  // the swing: the whole arm and the lantern swing through and the bolt is let go at the top of it
  P(e, thrown, wind - 0.04, 0.06, 'power3.in');
  const L = at_(e, thrown, 'projectile');
  const Ly = L.y - 8;
  const stale: Pt = { x: 124, y: 46 };
  const P3: Pt = { x: e.hp.x + 2, y: e.hp.y - 4 };
  const mark = c.svg('circle', { cx: stale.x, cy: stale.y, r: 7, fill: 'none', stroke: '#fff', 'stroke-width': 1.2, 'stroke-dasharray': '3 2', opacity: 0 });
  tl.to(mark, { opacity: 0.7, duration: 0.05 }, wind);
  tl.to(mark, { opacity: 0, duration: 0.1 }, hit - 0.08);
  const orb = c.svg('g', { opacity: 0 }, 'front');
  c.svg('circle', { r: 10 * S, fill: C.ember, opacity: 0.35 }, undefined, orb);
  c.svg('circle', { r: 6.4 * S, fill: C.ember, stroke: INK, 'stroke-width': 1.6 }, undefined, orb);
  c.svg('circle', { r: 3 * S, fill: '#fff' }, undefined, orb);
  gsap.set(orb, { x: L.x, y: Ly, opacity: 0 });
  tl.set(orb, { opacity: 1 }, wind + 0.02);
  const P1: Pt = { x: 152, y: 42 };
  const P2: Pt = { x: 120, y: 54 };
  const prox = { t: 0 };
  tl.to(prox, {
    t: 1,
    duration: hit - wind - 0.02,
    ease: 'power2.in',
    onUpdate: () => {
      const t = prox.t;
      const u = 1 - t;
      const x = u * u * u * L.x + 3 * u * u * t * P1.x + 3 * u * t * t * P2.x + t * t * t * P3.x;
      const y = u * u * u * Ly + 3 * u * u * t * P1.y + 3 * u * t * t * P2.y + t * t * t * P3.y;
      gsap.set(orb, { x, y });
      if (Math.random() < 0.85) c.burst({ x, y, count: 1, kind: 'dot', color: [C.ember, C.gold], speed: [0, 14], angle: [0, 360], life: [0.15, 0.26], size: [1, 2.2] });
    },
  }, wind + 0.02);
  tl.to(orb, { opacity: 0, scale: 1.8, duration: 0.1 }, hit + 0.01);
  tl.call(() => c.burst({ x: P3.x, y: P3.y, count: 8 * S, kind: 'spark', color: [C.ember, C.gold, '#fff'], speed: [80, 190], angle: [0, 360], life: [0.2, 0.34], size: [3, 5] }), [], hit);
  goHome(e, (at) => {
    // the lantern is left swinging on its chain as the arm settles
    P(e, { lantern: 22, chain: 10 }, at, 0.06, 'power2.out');
    R(e, at + 0.06, Math.max(0.2, e.end - at - 0.09), 'elastic.out(1, 0.6)');
    ret(e, at + 0.03);
  });
}

const MOVES: Record<Family, (e: Env) => void> = { slime, specter, golem, hydra, mimic, drake, imp, wraith };

/* ------------------------------------------------------------------ */
/* the second attacks of the three quiz-boss families (attacks.ts)     */
/* ------------------------------------------------------------------ */

/** where a point of a part sits under a pose, wrapper at the origin; the fallback is used where SVG matrices don't exist */
const spot = (e: Env, d: Rot, part: string, local: Pt, fallback: Pt): Pt => {
  const p = pointInPose(e.a, abs(e.a, d, e.G), part, local);
  return p ? { x: p.x, y: p.y } : fallback;
};

/** a quadratic arc sampled into points (for the trails) */
const arc = (p0: Pt, p1: Pt, p2: Pt, n = 7): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    return { x: (1 - u) * (1 - u) * p0.x + 2 * u * (1 - u) * p1.x + u * u * p2.x, y: (1 - u) * (1 - u) * p0.y + 2 * u * (1 - u) * p1.y + u * u * p2.y };
  });

/**
 * DRAKE, "Tail Call" (body). It coils low with the tail raised, steps in and turns its back on the hero, and the tail
 * cracks across him from the tip inward: each tail joint snaps a hair after the one before. A dust arc runs along the ground.
 */
function drakeTail(e: Env) {
  const { c, tl, mon, wind, hit, big, S } = e;
  const coil: Rot = { body: 7, neckA: 12, neckB: 10, head: 8, jaw: -8, wingF: -20, wingFTip: -18, wingN: -20, wingNTip: -18, tail1: -54, tail2: -42, tail3: -30, tail4: -22 };
  const strike: Rot = { body: -6, neckA: 4, neckB: 6, head: 6, jaw: -4, wingF: -20, wingFTip: -18, wingN: -20, wingNTip: -18, tail1: -30, tail2: -14, tail3: -2, tail4: 14 };
  const droop: Rot = { ...strike, tail1: -18, tail2: 4, tail3: 16, tail4: 26 };
  // the tail tip when whipped straight, turned round (the turn mirrors the model about its own x)
  const tipRest = spot(e, strike, 'tail4', { x: 18, y: 0 }, { x: MON.x + 20, y: e.cen.y + 6 });
  const tipCoil = spot(e, coil, 'tail4', { x: 18, y: 0 }, { x: MON.x + 40, y: e.cen.y - 40 });
  const mirror = (p: Pt): Pt => ({ x: 2 * MON.x - p.x, y: p.y });
  const X = Math.min(0, e.hp.x - mirror(tipRest).x) + (e.blocked ? 10 : 0);
  e.dx = X;
  const tip = { x: mirror(tipRest).x + X, y: mirror(tipRest).y };
  // the turn takes the middle of the wind-up and the step; the crack is the last 90 ms
  const crack = hit - 0.09;
  const turn = Math.max(0.07, crack - wind);
  // anticipation: crouch, the tail rises behind and curls, the wings flare
  P(e, coil, 0, wind);
  tl.to(mon, { x: 8, y: 2, scaleY: 0.94, rotation: 2, duration: wind, ease: 'power2.out' }, 0);
  // the step in and the turn: a hop, the body spins through its thin edge, lands facing away
  tl.to(mon, { scaleX: -1, scaleY: 1, rotation: 0, duration: turn, ease: 'power2.inOut' }, wind);
  tl.to(mon, { x: X, duration: hit - wind, ease: 'power2.out' }, wind);
  tl.to(mon, { y: -9 * (big ? 1.2 : 1), duration: turn * 0.5, ease: 'power2.out' }, wind);
  tl.to(mon, { y: 0, duration: turn * 0.5, ease: 'power2.in' }, wind + turn * 0.5);
  const land = MON.x + X - 10;
  ring(c, tl, wind + turn, { x: land, y: GROUND_Y + 3, r: 4, ry: 1.6, to: 26 * S, color: '#e8dcc4', dur: 0.22 });
  tl.call(() => dust(c, land, GROUND_Y + 2, 5 * S, '#d8cdb4'), [], wind + turn);
  // the crack: the body straightens first, then the tail joints one after the other, tip last
  P(e, { body: strike.body!, neckA: strike.neckA!, neckB: strike.neckB!, head: strike.head!, jaw: strike.jaw!, wingF: strike.wingF!, wingFTip: strike.wingFTip!, wingN: strike.wingN!, wingNTip: strike.wingNTip! }, crack - 0.02, 0.1, 'power2.out');
  const lag = [0, 0.012, 0.024, 0.036];
  (['tail1', 'tail2', 'tail3', 'tail4'] as const).forEach((n, i) => P(e, { [n]: strike[n]! }, crack + lag[i] - 0.01, hit - crack - lag[i] + 0.01, 'power2.in'));
  // the tail path as a streak, and the dust arc along the ground (reveals left to right, thickest at the hero)
  const start: Pt = { x: tipCoil.x < MON.x ? tipCoil.x + X : mirror(tipCoil).x + X, y: mirror(tipCoil).y };
  trail(c, tl, crack, { pts: arc(start, { x: tip.x + 34, y: Math.min(start.y, tip.y) - 22 }, tip), width: big ? 4.6 : 3.2, color: '#fff7e0', edge: '#e0c890', reveal: hit - crack, hold: 0.03, fade: 0.14 });
  const gy = GROUND_Y - 1;
  trail(c, tl, crack - 0.01, { pts: arc({ x: land + 20, y: gy }, { x: (land + tip.x) / 2, y: gy + 5 }, { x: tip.x - 4, y: gy - 1 }, 6), width: big ? 4.6 : 3.4, color: '#efe4cc', edge: '#bfa878', reveal: hit - crack + 0.02, hold: 0.1, fade: 0.28 });
  for (let i = 0; i < 4; i++) {
    const x = land - 6 - (i * (land - tip.x)) / 3.4;
    tl.call(() => dust(c, x, GROUND_Y + 2, (big ? 5 : 3) + (i === 3 ? 2 : 0), '#d8cdb4'), [], crack + i * 0.022);
  }
  ring(c, tl, hit, { x: tip.x - 2, y: GROUND_Y + 3, r: 5, ry: 1.8, to: (big ? 34 : 26), color: '#e8dcc4', dur: 0.26 });
  // after the freeze the tail droops through the dust, then it turns back round and settles
  goHome(e, (at) => {
    P(e, droop, at, 0.06, 'power2.out');
    R(e, at + 0.08, Math.max(0.2, e.end - at - 0.12));
    ret(e, at + 0.06, Math.max(0.2, e.end - at - 0.08));
  });
}

/**
 * GOLEM, "Force Push" (body). Both arms are drawn back, one heavy step lands, then both fists shove straight in with the whole
 * torso behind them. A "--force" flag runs ahead of the fists; the hero skids back (see `shove`).
 */
function golemPush(e: Env) {
  const { c, tl, mon, hit, big, S } = e;
  const T = big ? 0.14 : 0.11;
  const thrust = hit - T;
  const wind = Math.min(e.wind, thrust - 0.06);
  const pull: Rot = { torso: 14, head: 8, armFU: -62, armNU: -70, armFL: 34, armNL: 38, legFU: 18, legNU: -10, footF: -6 };
  const stepPose: Rot = { ...pull, torso: 4, legFU: 26, legNU: -16, footF: -12 };
  const shove: Rot = { torso: -15, head: -10, armFU: 74, armNU: 82, armFL: -4, armNL: -2, fistF: -8, fistN: -8, legFU: 22, legNU: -14, footF: -14 };
  // the near fist leads: it is the one that meets the hero
  const fistEnd = spot(e, shove, 'fistN', { x: 0, y: 8 }, monAt(e.fam, c.boss, 'front'));
  const X = Math.min(0, e.hp.x - fistEnd.x + 3) + (e.blocked ? 12 : 0);
  e.dx = X;
  e.shove = (big ? 34 : 24) * (e.blocked ? 0.3 : 1);
  // anticipation: rock back, both arms drawn back, weight on the rear foot
  P(e, pull, 0, wind);
  tl.to(mon, { y: c.boss ? -5 : -9, rotation: -4, scaleY: 1.03, x: 6, duration: wind, ease: 'power2.out' }, 0);
  // the heavy step: the lead leg comes down and the body drops onto it
  const land = thrust - 0.02;
  P(e, stepPose, wind, Math.max(0.04, land - wind), 'power3.in');
  tl.to(mon, { x: X * 0.5, y: 0, rotation: 1, scaleY: 0.95, duration: Math.max(0.04, land - wind), ease: 'power3.in' }, wind);
  const foot = MON.x + X * 0.5 + monAt(e.fam, c.boss, 'front').x - MON.x;
  ring(c, tl, land, { x: foot, y: GROUND_Y + 3, r: 4, ry: 1.6, to: 30 * S, color: '#e8dcc4', dur: 0.24 });
  tl.call(() => dust(c, foot, GROUND_Y + 2, 6 * S, '#d8cdb4'), [], land);
  // the shove: arms straight out, torso and head behind them, the body drives the last of the distance
  // the fists are drawn over the hero for the shove (put back when the effect ends)
  tl.call(() => c.monsterInFront(true), [], thrust);
  P(e, shove, thrust, T, 'power3.in');
  tl.to(mon, { x: X, rotation: 3, scaleY: 1, duration: T, ease: 'power2.in' }, thrust);
  const fy = fistEnd.y;
  [-7, 7].forEach((dy) => slash(c, tl, thrust + 0.01, { x: fistEnd.x + X + 34, y: fy + dy, angle: 0, len: 22 * (big ? 1.3 : 1), width: 2.2, color: '#eaf0ff', reveal: 0.04, hold: 0.03, fade: 0.08 }));
  tl.call(() => {
    const size = big ? 17 : 13;
    const x0 = e.hp.x + 74;
    const v = (x0 - e.hp.x) / T;
    c.burst({ x: x0, y: fy - 18, count: 1, kind: 'text', text: '--force', color: C.gold, speed: [v, v], angle: [180, 180], life: [T, T], size: [size, size] });
  }, [], thrust);
  // the impact: a tall shockwave in front of the fists
  ring(c, tl, hit, { x: e.hp.x + 6, y: e.hp.y, r: 5, ry: 18, to: big ? 20 : 15, color: '#eaf0ff', dur: 0.24, width: 2.8 });
  tl.call(() => dust(c, e.hp.x + 6, GROUND_Y, 5 * S, '#d8cdb4'), [], hit);
  goHome(e);
}

/** a ghost orb: the real one is solid with a dark outline, the false ones are thin and see-through */
function ghostOrb(c: FxContext, p: Pt, r: number, real: boolean): SVGGElement {
  const g = c.svg('g', { opacity: 0, 'data-orb': real ? 'real' : 'fake' }, 'front');
  c.svg('circle', { r: r * 1.9, fill: real ? 'rgba(207,230,255,0.5)' : 'rgba(207,230,255,0.18)' }, undefined, g);
  c.svg('circle', real ? { r, fill: '#f4f9ff', stroke: INK, 'stroke-width': 1.7 } : { r, fill: 'rgba(240,247,255,0.4)', stroke: 'rgba(200,225,255,0.9)', 'stroke-width': 1, 'stroke-dasharray': '3 2' }, undefined, g);
  if (real) c.svg('circle', { r: r * 0.45, fill: '#ffffff' }, undefined, g);
  gsap.set(g, { x: p.x, y: p.y });
  return g;
}

/** a pale copy of the whole specter, its own joints, drawn as a free prop (removed with the effect's other props) */
function ghostCopy(e: Env, off: Pt, k: number): { a: Actor; outer: SVGGElement } {
  const outer = e.c.svg('g', { opacity: 0, 'data-ghost': 1 }, 'front');
  // a pale glow behind it keeps the see-through body from looking dark on the dark stage
  const b = e.a.rig.bounds;
  e.c.svg('ellipse', { cx: MON.x + (b.x0 + b.x1) / 2, cy: MON.feetY + (b.y0 + b.y1) / 2, rx: (b.x1 - b.x0) * 0.46, ry: (b.y1 - b.y0) * 0.5, fill: 'url(#gx-g-blue)' }, undefined, outer);
  const node = e.a.root.cloneNode(true) as SVGGElement;
  node.removeAttribute('data-variant');
  node.removeAttribute('style');
  node.removeAttribute('display');
  outer.appendChild(node);
  const a = bindActor(outer, node, e.a.rig);
  node.querySelectorAll('[data-part="shadow"]').forEach((s) => s.setAttribute('display', 'none'));
  // the clone is a picture, not a model: nothing may find it as a part
  node.querySelectorAll('[data-part],[data-slot],[data-face]').forEach((n) => {
    n.removeAttribute('data-part');
    n.removeAttribute('data-slot');
  });
  gsap.set(outer, { x: off.x, y: off.y, scale: k, svgOrigin: `${MON.x} ${MON.feetY}`, opacity: 0 });
  return { a, outer };
}

/**
 * SPECTER, "Hallucination" (ranged). It raises both hands and an orb gathers between them; two pale false copies flicker in
 * beside it; all three throw. Only the real orb reaches the hero: the copies' orbs thin out and vanish before contact.
 */
function specterHallucination(e: Env) {
  const { c, tl, mon, hit, big, S } = e;
  const T = big ? 0.15 : 0.11;
  const launch = hit - T;
  const toss = 0.05;
  const wind = Math.min(e.wind, launch - toss - 0.04);
  // it never moves toward the hero: a blocked orb only rocks it back a few units
  e.dx = -38 * S + 5;
  const raise: Rot = { body: 8, hood: 12, armFU: 100, armNU: 106, armFL: 10, armNL: 12, clawF: -10, clawN: -10, tail1: 12, tail2: 14, tail3: 16 };
  const throwP: Rot = { body: -14, hood: -10, armFU: 58, armNU: 66, armFL: -6, armNL: -4, clawF: -20, clawN: -20, tail1: -12, tail2: -16, tail3: -18 };
  const rise = big ? -12 : -8;
  // anticipation: it floats up, leans back, both hands lift
  P(e, raise, 0, wind);
  tl.to(mon, { y: rise, rotation: 2, duration: wind, ease: 'power2.out' }, 0);
  const pr = spot(e, raise, 'clawF', { x: 0, y: 10 }, { x: e.cen.x - 24, y: e.cen.y - 40 });
  const pt = spot(e, throwP, 'clawF', { x: 0, y: 10 }, { x: e.cen.x - 44, y: e.cen.y - 10 });
  const target: Pt = { x: e.hp.x + 2, y: e.hp.y };
  const r = (big ? 7.5 : 6) * (c.boss ? 1.15 : 1);
  // two smaller copies stand in front of it, a step apart, their hands at their own heights
  const copies: Array<{ off: Pt; k: number; at: number; aim: number }> = [
    { off: { x: -62, y: 0 }, k: 0.8, at: Math.max(0.05, wind - 0.1), aim: 14 },
    { off: { x: -98, y: 0 }, k: 0.66, at: Math.max(0.07, wind - 0.06), aim: -14 },
  ];
  // where a point of the real specter ends up on a copy
  const onCopy = (p: Pt, cp: { off: Pt; k: number }): Pt => ({ x: MON.x + (p.x - MON.x) * cp.k + cp.off.x, y: MON.feetY + (p.y - MON.feetY) * cp.k + cp.off.y });
  const orbs: Array<{ g: SVGGElement; from: Pt; real: boolean; aim: number; hand: Pt }> = [];
  const real = ghostOrb(c, pr, r, true);
  orbs.push({ g: real, from: pt, real: true, aim: 0, hand: pr });
  copies.forEach((cp) => {
    const ghost = ghostCopy(e, cp.off, cp.k);
    // the copy raises its hands where it stands, flickers in (three steps, low contrast), throws with the others and thins out
    poseTo(tl, ghost.a, { rot: abs(ghost.a, raise, e.G) }, 0, wind, 'power2.out');
    poseTo(tl, ghost.a, { rot: abs(ghost.a, throwP, e.G) }, launch - toss, toss, 'power2.in');
    tl.set(ghost.outer, { opacity: 0.55 }, cp.at);
    tl.set(ghost.outer, { opacity: 0.16 }, cp.at + 0.03);
    tl.set(ghost.outer, { opacity: 0.5 }, cp.at + 0.06);
    // the copies go with their orbs, one flicker and gone just before the real orb lands
    tl.set(ghost.outer, { opacity: 0.3 }, hit - 0.09);
    tl.to(ghost.outer, { opacity: 0, duration: 0.06, ease: 'power1.in' }, hit - 0.075);
    const go = ghostOrb(c, onCopy(pr, cp), r * 0.8, false);
    orbs.push({ g: go, from: onCopy(pt, cp), real: false, aim: cp.aim, hand: onCopy(pr, cp) });
  });
  // the throw: the arms swing through, the body leans in, and every orb follows its hand then flies
  P(e, throwP, launch - toss, toss, 'power2.in');
  tl.to(mon, { y: rise * 0.5, rotation: -3, x: -6, duration: toss, ease: 'power2.in' }, launch - toss);
  glow(c, tl, 0.02, { x: pr.x, y: pr.y, rx: 14 * (big ? 1.3 : 1), ry: 14 * (big ? 1.3 : 1), tone: 'blue', peak: 0.7, dur: wind + 0.08, from: 0.3, to: 1 });
  orbs.forEach((o) => {
    tl.fromTo(o.g, { opacity: 0, scale: 0.2 }, { opacity: o.real ? 1 : 0.8, scale: 1, duration: Math.max(0.05, wind - 0.02), ease: 'power2.out', immediateRender: false }, 0.02);
    tl.to(o.g, { x: o.from.x, y: o.from.y, duration: toss, ease: 'power2.in' }, launch - toss);
    const to: Pt = { x: target.x, y: target.y + o.aim };
    tl.to(o.g, { x: to.x, y: to.y, duration: T, ease: 'power1.in' }, launch);
    if (o.real) {
      tl.set(o.g, { opacity: 0 }, hit);
    } else {
      // the false orbs thin out in flight and are gone 45 ms before contact, a good third of the way short of the hero
      const gone = hit - 0.045;
      const fadeAt = launch + T * 0.1;
      const along = (gone - launch) / T;
      tl.to(o.g, { opacity: 0, scale: 0.5, duration: gone - fadeAt, ease: 'power1.in' }, fadeAt);
      tl.call(() => c.burst({ x: o.from.x + (to.x - o.from.x) * along, y: o.from.y + (to.y - o.from.y) * along, count: 2, kind: 'text', text: '?', color: '#e8f0ff', speed: [10, 28], angle: [-120, -60], life: [0.2, 0.3], size: [9, 11] }), [], gone);
    }
  });
  tl.call(() => c.burst({ x: e.hp.x, y: e.hp.y, count: big ? 8 : 4, kind: 'dot', color: ['#eaf4ff', '#bcd8ff', '#ffffff'], speed: [60, 150], angle: [-200, -100], life: [0.2, 0.34], size: [2, 3.6], gravity: 60 }), [], hit);
  ring(c, tl, hit, { x: e.hp.x, y: e.hp.y, r: 4, to: (big ? 26 : 18) * S / 1.2, color: '#eaf4ff', dur: 0.22 });
  goHome(e);
}

const MOVES2: Partial<Record<Family, (e: Env) => void>> = { drake: drakeTail, golem: golemPush, specter: specterHallucination };

/* ------------------------------------------------------------------ */
/* the shared impact                                                   */
/* ------------------------------------------------------------------ */

function hurtImpact(e: Env, o: EnemyOpts) {
  const { c, tl, hit, stop, big } = e;
  const from = c.bars.value('hero');
  const dmg = o.amount ?? (big ? (c.boss ? 25 : 20) : 14);
  const to = o.ko ? 0 : Math.max(0, from - dmg);
  if (!o.noDamage) tl.call(() => c.bars.setText('hero', to), [], 0);
  tl.call(() => {
    c.sound(big ? 'enemyCrit' : 'hurt');
    if (o.noDamage) c.pop('No damage', HERO_NUM, { kind: 'block' });
    else {
      c.bars.setBar('hero', to, true);
      c.pop(`-${o.ko ? dmg : Math.min(dmg, from)}`, big ? CRIT_NUM.hero : HERO_NUM, { kind: 'hurt', big, ...(o.final ? { life: 0.12 } : {}) });
      if (big && !o.final) c.shout(critWord('hero'));
    }
    c.burst({ x: e.hp.x, y: e.hp.y, count: big ? 14 : 6, kind: 'spark', color: [C.hurt, C.gold, '#fff'], speed: [90, 220], angle: [-200, -100], life: [0.18, 0.32], size: [3, 5], gravity: 160 });
  }, [], hit);
  hitStop(c, tl, hit, stop * 1000);
  glow(c, tl, hit, { x: HERO_CHEST.x + 4, y: HERO_CHEST.y, rx: 26, ry: 36, tone: 'hurt', peak: 0.9, dur: 0.22 });
  star(c, tl, hit, { x: e.hp.x, y: e.hp.y, size: big ? 15 : 9, color: '#fff3b0' });
  if (o.ko) {
    heroFall(c, tl, hit, stop, e.shove ?? 0);
    tl.call(() => dust(c, HERO.x - 6, GROUND_Y + 4, 8, '#e8dcc4'), [], hit + stop + 0.4);
  } else heroHurt(c, tl, hit, big, stop, e.shove ?? 0);
  if (big) shake(c, tl, hit + stop, 6, 0.2);
}

function blockImpact(e: Env) {
  const { c, tl, hit, stop, big } = e;
  const spots = tileSpots();
  const tiles = spots.map((p) => {
    const { g, flare } = firewallTile(c);
    gsap.set(g, { x: p.x, y: p.y, opacity: 0 });
    return { g, flare, p };
  });
  tl.call(() => {
    c.sound('deflect');
    c.state.shield = false;
    c.pop('Deflected!', HERO_NUM, { kind: 'block', life: 0.5 });
  }, [], hit);
  tl.set(c.refs.shieldRing, { opacity: 0 }, hit);
  tiles.forEach(({ g, flare }) => {
    tl.set(g, { opacity: 1 }, hit);
    tl.fromTo(g, { scale: 1.2 }, { scale: 1, duration: 0.07, ease: 'power2.out', immediateRender: false }, hit);
    tl.fromTo(flare, { opacity: 0.5 }, { opacity: 0, duration: stop + 0.06, ease: 'power1.in', immediateRender: false }, hit);
  });
  hitStop(c, tl, hit, stop * 1000);
  glow(c, tl, hit, { x: e.hp.x, y: HERO_CHEST.y, rx: 28, ry: 40, tone: 'blue', peak: 0.95, dur: 0.25 });
  star(c, tl, hit, { x: e.hp.x + 2, y: e.hp.y, size: big ? 14 : 9, color: '#e8f6ff' });
  // the shatter
  const s0 = hit + stop;
  tiles.forEach(({ g, p }, i) => {
    const dx = p.x - HERO.x;
    const dy = p.y - HERO_CHEST.y;
    const d = Math.hypot(dx, dy) || 1;
    const far = (big ? 40 : 26) + (i % 2) * 8;
    tl.to(g, { x: p.x + (dx / d) * far, y: p.y + (dy / d) * far + 6, rotation: (i % 2 ? 1 : -1) * (100 + i * 20), scale: 0.45, opacity: 0, duration: big ? 0.38 : 0.3, ease: 'power2.out' }, s0 + i * 0.02);
  });
  tl.call(() => {
    spots.forEach((p) => c.burst({ x: p.x, y: p.y, count: big ? 4 : 2, kind: 'shard', color: [C.ice, C.blue, '#fff'], speed: [60, big ? 190 : 130], angle: [0, 360], life: [0.35, 0.55], size: [2.5, big ? 5.5 : 4], gravity: 200, spin: [-420, 420] }));
  }, [], s0);
  // the hero braces behind the wall and is pushed a hair, nothing more
  heroBrace(c, tl, hit, big, stop, e.shove ?? 0);
  if (big) shake(c, tl, s0, 3.5, 0.18);
}

/* ------------------------------------------------------------------ */

/** the second (of effect time) at which this attack lands */
function impactAt(fam: Family, big: boolean, attack: AttackIndex): number {
  return (attack === 1 ? (big ? IMPACT_CRIT_2 : IMPACT_NORMAL_2)[fam] : undefined) ?? (big ? IMPACT_CRIT : IMPACT_NORMAL)[fam];
}
/** the second attack only exists for a boss of drake, golem or specter; anything else plays its one attack */
const attackOf = (c: FxContext, attack?: AttackIndex): AttackIndex => (attack === 1 && attackCount(c.family, c.boss) === 2 ? 1 : 0);

export function buildEnemy(c: FxContext, o: EnemyOpts): TL {
  const tl = gsap.timeline({ paused: true });
  prime(c);
  const big = o.big;
  const fam = c.family;
  const wind = big ? 0.22 : 0.14;
  const attack = attackOf(c, o.attack);
  const hit = impactAt(fam, big, attack);
  const stop = o.blocked ? (big ? 0.1 : 0.07) : big ? 0.1 : 0.05;
  const end = o.blocked ? (big ? 1.0 : 0.7) : big ? 1.0 : 0.6;
  const blockShift = o.blocked ? 12 : 0;
  const hp: Pt = o.blocked ? { x: 122, y: HERO_CHEST.y + 4 } : { x: 94, y: HERO_CHEST.y + 4 };
  const front = monFront(fam, c.boss);
  const e: Env = {
    c, tl, fam, big, blocked: o.blocked, wind, hit, stop, end,
    dx: Math.min(0, hp.x - front.x) + blockShift,
    hp,
    S: big ? 1.5 : 1,
    G: big ? (c.boss ? 1.1 : 1.3) : 1,
    mon: c.refs.monster,
    cen: monCentre(fam, c.boss),
    a: c.mon,
    attack,
  };

  // an enemy critical comes out of a charge: the aura winds up with the monster and is spent at the hit
  if (big && c.state.charging) {
    tl.to(c.refs.chargeAura, { scale: 1.3, opacity: 1, duration: wind, ease: 'power2.in', svgOrigin: `${e.cen.x} ${e.cen.y}` }, 0);
    tl.to(c.refs.chargeAura, { opacity: 0, scale: 0.7, duration: 0.16, ease: 'power2.out' }, hit);
    tl.call(() => c.endCharge(), [], hit);
  }

  (attack === 1 ? MOVES2[fam] ?? MOVES[fam] : MOVES[fam])(e);
  if (o.blocked) blockImpact(e);
  else hurtImpact(e, o);

  if (o.ko) tl.to({}, { duration: 0.001 }, 0.95);
  // exact length: a hair past the last tween so the end state always renders
  tl.to({}, { duration: 0.001 }, Math.max(end, tl.duration()) - 0.001);
  return tl;
}

/* ------------------------------------------------------------------ */
/* the two ends of a lost battle                                       */
/* ------------------------------------------------------------------ */

/** seconds the monster gathers its strength before the finishing blow's strike starts */
const GATHER = 0.75;

/**
 * The enemy's finishing blow: the stage darkens, the monster draws itself up in a burning aura while the worn-out hero
 * raises his guard, then its own critical attack (every family has one) knocks him out and the words slam in over him.
 */
export function enemyFinish(c: FxContext, o: { amount?: number; attack?: AttackIndex }): TL {
  const tl = gsap.timeline({ paused: true });
  prime(c);
  const mon = c.refs.monster;
  const cen = monCentre(c.family, c.boss);
  const at = `${cen.x} ${cen.y}`;
  // the wind-up: a rising hum, the aura swells, embers are drawn up, the body trembles harder and harder
  tl.call(() => c.sound('charge'), [], 0.02);
  tl.to(c.refs.dim, { opacity: 0.6, duration: 0.3, ease: 'power1.out' }, 0);
  tl.fromTo(c.refs.chargeAura, { opacity: 0, scale: 0.6, svgOrigin: at }, { opacity: 1, scale: 1.1, duration: GATHER - 0.1, ease: 'power2.out' }, 0);
  glow(c, tl, 0.05, { x: cen.x, y: cen.y, rx: 60, ry: 72, tone: 'hurt', peak: 0.9, dur: GATHER + 0.2, from: 0.4, to: 1.1, layer: 'back' });
  monStance(c, tl, 0.05, 0.3);
  for (let i = 0; i < 14; i++) tl.to(mon, { x: (i % 2 ? 1 : -1) * (0.6 + i * 0.13), duration: 0.03, ease: 'none' }, 0.28 + i * 0.03);
  tl.to(mon, { x: 0, duration: 0.02 }, GATHER - 0.04);
  for (let i = 0; i < 5; i++) tl.call(() => c.burst({ x: cen.x, y: GROUND_Y + 4, count: 5, kind: 'dot', color: [C.hurt, C.ember, C.gold], speed: [50, 110], angle: [-100, -80], life: [0.35, 0.6], size: [1.6, 3], jitter: 34 }), [], 0.08 + i * 0.12);
  tl.to(c.refs.cam, { scale: 1.05, duration: GATHER, ease: 'sine.inOut' }, 0);
  faceAt(c, tl, 0.12, 'hurt');
  full(tl, c, HP.guard, 0.12, 0.2, 'power2.out');

  // the strike itself
  const attack = attackOf(c, o.attack);
  const hit = GATHER + impactAt(c.family, true, attack);
  tl.add(buildEnemy(c, { big: true, blocked: false, ko: true, final: true, amount: o.amount, attack }).paused(false), GATHER);
  const flash = c.svg('rect', { x: -600, y: -60, width: 1500, height: 280, fill: '#ffffff', opacity: 0 }, 'front');
  tl.set(flash, { opacity: 0.45 }, hit);
  tl.to(flash, { opacity: 0, duration: 0.14, ease: 'power1.out' }, hit + 0.02);
  star(c, tl, hit, { x: HERO_CHEST.x + 6, y: HERO_CHEST.y, size: 30, color: C.goldPale, dur: 0.34 });
  tl.call(() => c.sound('cut', { weight: 'huge' }), [], hit);
  const go = hit + 0.1; // the end of the strike's own freeze
  ring(c, tl, go, { x: HERO_CHEST.x, y: HERO_CHEST.y, r: 10, ry: 14, to: 86, color: C.hurt, dur: 0.32, width: 4 });
  ring(c, tl, go + 0.05, { x: HERO_CHEST.x, y: HERO_CHEST.y, r: 9, ry: 12, to: 60, color: C.ember, dur: 0.28, width: 3 });
  tl.call(() => c.burst({ x: HERO_CHEST.x, y: HERO_CHEST.y, count: 24, kind: 'spark', color: [C.hurt, C.gold, '#ffffff'], speed: [150, 360], angle: [120, 330], life: [0.3, 0.55], size: [4, 7], gravity: 140 }), [], go);
  // after the strike's own shake
  shake(c, tl, go + 0.23, 7, 0.2);
  tl.to(c.refs.cam, { scale: 1, duration: 0.16, ease: 'power2.inOut' }, go);
  // the words, once the hero is falling
  const words = hit + 0.44;
  const end = words + 0.95;
  tl.call(() => c.shout({ ...ENEMY_FINISH_WORDS, life: end - words - 0.02 }), [], words);
  shake(c, tl, words + 0.24, 6, 0.18);
  tl.to(c.refs.dim, { opacity: 0, duration: 0.2, ease: 'power1.inOut' }, end - 0.2);
  tl.to({}, { duration: 0.001 }, end - 0.001);
  return tl;
}

/** how each family leaves a battle it has won on points: ghosts fade away, the rest turn and hop, walk or fly off */
type Exit = { how: 'vanish' } | { how: 'hop' | 'walk' | 'fly'; steps: number; dur: number };
const EXIT: Record<Family, Exit> = {
  specter: { how: 'vanish' },
  wraith: { how: 'vanish' },
  slime: { how: 'hop', steps: 4, dur: 0.95 },
  mimic: { how: 'hop', steps: 5, dur: 0.9 },
  imp: { how: 'walk', steps: 8, dur: 0.8 },
  hydra: { how: 'walk', steps: 6, dur: 1.15 },
  golem: { how: 'walk', steps: 5, dur: 1.3 },
  drake: { how: 'fly', steps: 5, dur: 1.15 },
};

/** The monster has had enough: one last threat, then it vanishes or flees off the right edge. The hero is left standing. */
export function enemyLeave(c: FxContext): TL {
  const tl = gsap.timeline({ paused: true });
  prime(c);
  const mon = c.refs.monster;
  const a = c.mon;
  const cen = monCentre(c.family, c.boss);
  const exit = EXIT[c.family];
  const gone = () => {
    c.state.monsterGone = true;
  };
  full(tl, c, HP.guard, 0, 0.16, 'power2.out');
  monGesture(c, tl, 0.05, 0.42);
  let end: number;
  if (exit.how === 'vanish') {
    const t = 0.55;
    end = t + 0.75;
    poseTo(tl, a, { rot: abs(a, STANCE[c.family], 1.2) }, t - 0.05, 0.3, 'power2.out');
    glow(c, tl, t, { x: cen.x, y: cen.y, rx: 44, ry: 58, tone: 'blue', peak: 0.7, dur: 0.6 });
    tl.call(() => c.sound('swish', { dir: 'up', len: 0.5 }), [], t);
    tl.to(mon, { y: -16, scaleX: 0.7, scaleY: 1.18, duration: 0.6, ease: 'power2.in' }, t);
    tl.to(mon, { opacity: 0, duration: 0.55, ease: 'steps(7)' }, t + 0.05);
    for (let i = 0; i < 3; i++) tl.call(() => c.burst({ x: cen.x, y: cen.y + 24 - i * 24, count: 10, kind: 'dot', color: [c.tint, '#ffffff', '#bcd8ff'], speed: [8, 36], angle: [-125, -55], life: [0.5, 0.9], size: [1.2, 2.6], gravity: -14, drag: 0.6, jitter: 18 }), [], t + 0.12 + i * 0.13);
    tl.call(gone, [], t + 0.6);
  } else {
    // turn round in a little hop, then go until the whole body is past the stage's right edge, however wide the stage is
    const TURN = 0.5;
    const go = TURN + 0.18;
    const b = a.rig.bounds;
    const edge = 150 + c.refs.stage.clientWidth / 2 / c.px();
    const X = edge - MON.x + Math.max(b.x1, -b.x0) + 8;
    const step = exit.dur / exit.steps;
    const heavy = c.family === 'golem' || c.boss;
    end = go + exit.dur + 0.1;
    tl.to(mon, { scaleX: -1, duration: 0.16, ease: 'power2.inOut' }, TURN);
    tl.to(mon, { y: -8, duration: 0.08, ease: 'power2.out' }, TURN);
    tl.to(mon, { y: 0, duration: 0.08, ease: 'power2.in' }, TURN + 0.08);
    tl.call(() => dust(c, MON.x, GROUND_Y + 6, 6), [], go);
    tl.call(() => c.sound('swish', { dir: 'up', len: exit.dur * 0.7 }), [], go);
    tl.to(mon, { x: X, duration: exit.dur, ease: 'power1.in' }, go);
    if (exit.how === 'fly') {
      tl.to(mon, { y: -46, rotation: -8, duration: exit.dur, ease: 'power1.in' }, go);
      // the ground shadow is part of the model: it must not fly along
      const shadow = a.parts.get('shadow');
      if (shadow) tl.to(shadow, { opacity: 0, duration: 0.25 }, go);
    }
    for (let i = 0; i < exit.steps; i++) {
      const t = go + i * step;
      const k = i % 2 ? 1 : -1;
      if (exit.how === 'fly') {
        poseTo(tl, a, { rot: abs(a, { wingF: 52, wingFTip: 34, wingN: 52, wingNTip: 34, neckA: -8, tail1: 8 }) }, t, step / 2, 'power2.out');
        poseTo(tl, a, { rot: abs(a, { wingF: -24, wingFTip: -20, wingN: -24, wingNTip: -20, neckA: -4, tail1: -6 }) }, t + step / 2, step / 2, 'power2.in');
        continue;
      }
      const up = exit.how === 'hop' ? 18 : heavy ? 3 : 5;
      tl.to(mon, { y: -up, ...(exit.how === 'hop' ? { scaleY: 1.12 } : {}), duration: step / 2, ease: 'power2.out' }, t);
      tl.to(mon, { y: 0, ...(exit.how === 'hop' ? { scaleY: 0.86 } : {}), duration: step / 2, ease: 'power2.in' }, t + step / 2);
      // whatever legs and loose parts the family has swing with the steps
      poseTo(tl, a, { rot: abs(a, { legFU: 26 * k, legNU: -26 * k, armFU: -20 * k, armNU: 20 * k, tail1: 8 * k, wingF: 18 * k, wingN: 18 * k, lid: i % 2 ? 18 : 4, dropA: 14 * k, dropB: -14 * k }) }, t, step, 'sine.inOut');
      const x = MON.x + X * ((i + 1) / exit.steps) ** 2;
      tl.call(() => dust(c, x, GROUND_Y + 6, heavy ? 7 : 4), [], t + step);
    }
    tl.set(mon, { opacity: 0 }, go + exit.dur);
    tl.call(gone, [], go + exit.dur);
  }
  // the hero is too worn out to follow
  faceAt(c, tl, end - 0.5, 'hurt');
  heroHome(c, tl, end + 0.15, 0.25);
  tl.to({}, { duration: 0.001 }, end + 0.449);
  return tl;
}
