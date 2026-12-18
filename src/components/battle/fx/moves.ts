/**
 * The hero's motion library: named poses from the model folder (poses.ts) plus the extra poses the attacks need, and
 * helpers that play a sequence of poses on the jointed hero.
 *
 * Upper body and legs are keyed separately so the legs can step (alternating stride poses) while the arm swings
 * from wind-up to cut. The pelvis and torso lead, the arm follows, the cape and hair lag behind.
 */
import { HERO_POSES } from '../models/poses';
import { HERO_RIG } from '../models/rig';
import { mirrorLegs, poseTo, setActorFace, type PoseSpec, type Rot } from './rigs';
import { probe } from './rigs';
import { GROUND_Y, HERO, heroAt } from './geometry';
import { dust } from './fxkit';
import { HERO_REST_POS } from './rigs';
import type { FxContext, Pt, TL } from './types';

const sw = (abs: number, ...chain: number[]) => abs - chain.reduce((a, b) => a + b, 0);
const P = (n: keyof typeof HERO_POSES): Required<Pick<PoseSpec, 'rot'>> & PoseSpec => ({ rot: { ...(HERO_POSES[n].rot ?? {}) }, pos: { ...(HERO_POSES[n].pos ?? {}) } });

export const LEG = /^(thigh|shin|foot)[LR]$/;
export const pick = (p: PoseSpec, legs: boolean): PoseSpec => ({
  rot: Object.fromEntries(Object.entries(p.rot ?? {}).filter(([k]) => LEG.test(k) === legs)),
  pos: legs ? {} : p.pos,
});

const IDLE = P('idle');
const GUARD = P('guard');
const WIND = P('windUp');
const SLASH_DOWN = P('slashDown');
const SLASH_UP = P('slashUp');
const DASH = P('dash');
const LEAP = P('leap');

/** low wind-up for the up cut: blade swept back and down, body crouched behind it */
const LOW_WIND: PoseSpec = {
  rot: { ...WIND.rot, upperArmR: 30, lowerArmR: 18, sword: sw(155, 30, 18), torso: -4, head: -2, upperArmL: -20, lowerArmL: -60 },
  pos: { pelvis: [-5, 5] },
};
/** a deeper, longer wind-up for the critical: weight on the back leg, torso leaning away, blade high behind the head */
const CRIT_WIND: PoseSpec = {
  rot: { ...WIND.rot, torso: -16, head: -8, pelvis: -3, upperArmR: 165, lowerArmR: 55, sword: sw(-125, 165, 55), thighR: -4, shinR: 46, footR: -42, thighL: 26, shinL: 28, footL: -54, cape: -12, capeTail: -22 },
  pos: { pelvis: [-7, 7] },
};
/** the finishing blow's gather: even deeper, both arms behind */
const FINISH_WIND: PoseSpec = {
  rot: { ...CRIT_WIND.rot, torso: -20, pelvis: -5, upperArmL: -80, lowerArmL: -30, cape: -16, capeTail: -28 },
  pos: { pelvis: [-9, 9] },
};
/** the heavy up cut of the critical: long reach, big torso turn */
const CRIT_UP: PoseSpec = {
  rot: { ...SLASH_UP.rot, torso: 16, head: 4, pelvis: 4, upperArmR: -50, lowerArmR: -25, sword: sw(58, -50, -25), thighR: -52, shinR: 58, footR: -6, thighL: 34, shinL: 26, footL: -60, cape: 28, capeTail: 42 },
  pos: { pelvis: [10, 6] },
};
const STRIDE_A: PoseSpec = pick(DASH, true);
const STRIDE_B: PoseSpec = { rot: mirrorLegs(pick(DASH, true).rot as Rot) };
const KNEEL: PoseSpec = {
  rot: { ...GUARD.rot, thighR: -70, shinR: 110, footR: -40, thighL: 25, shinL: 100, footL: -125, torso: 22, head: 12, upperArmL: 30, lowerArmL: 20, upperArmR: 40, lowerArmR: 30, sword: sw(125, 40, 30), cape: 30, capeTail: 40 },
  pos: { pelvis: [4, 13] },
};

export const HP = {
  idle: IDLE, guard: GUARD, wind: WIND, lowWind: LOW_WIND, critWind: CRIT_WIND, finishWind: FINISH_WIND,
  slashDown: SLASH_DOWN, slashUp: SLASH_UP, critUp: CRIT_UP, dash: DASH, leap: LEAP, strideA: STRIDE_A, strideB: STRIDE_B,
  hit: P('hit'), drinking: P('drinking'), victory: P('victory'), knockedOut: P('knockedOut'), kneel: KNEEL,
};

/**
 * The models' poses are complete: a part a pose does not list is at 0 degrees, and the pelvis offset defaults to none.
 * Every pose goes through this so that a move never leaves a part where the previous one put it.
 */
export function norm(p: PoseSpec): PoseSpec {
  const rot: Rot = {};
  for (const n of Object.keys(HERO_RIG.parts)) if (n !== 'shadow' && n !== 'root') rot[n] = p.rot?.[n] ?? 0;
  return { rot, pos: { pelvis: [0, 0], ...(p.pos ?? {}) } };
}

/** key the upper body and the legs separately: `legs` may be one pose or two to alternate */
export function body(tl: TL, c: FxContext, pose: PoseSpec, at: number, dur: number, ease = 'power2.inOut'): void {
  poseTo(tl, c.hero, pick(norm(pose), false), at, dur, ease);
}
export function legs(tl: TL, c: FxContext, pose: PoseSpec, at: number, dur: number, ease = 'power2.inOut'): void {
  poseTo(tl, c.hero, pick(norm(pose), true), at, dur, ease);
}
export function full(tl: TL, c: FxContext, pose: PoseSpec, at: number, dur: number, ease = 'power2.inOut'): void {
  poseTo(tl, c.hero, norm(pose), at, dur, ease);
}

/** expression swap (display attribute on the [data-face] groups) */
export function setFace(c: FxContext, face: string): void {
  setActorFace(c.hero, face);
}
export function faceAt(c: FxContext, tl: TL, at: number, face: string): void {
  tl.call(() => setFace(c, face), [], at);
}

/** the hero's whole-body move (stage units): the wrapper travels while the legs step */
export function travel(c: FxContext, tl: TL, vars: gsap.TweenVars, at: number, dur: number, ease = 'power2.inOut'): void {
  tl.to(c.refs.hero, { ...vars, duration: dur, ease }, at);
}

/** everything on the hero goes back to the idle pose and the wrapper to the origin. Always the last keyframe. */
export function heroHome(c: FxContext, tl: TL, at: number, dur: number, ease = 'power2.inOut'): void {
  full(tl, c, { rot: { ...IDLE.rot }, pos: { ...IDLE.pos } }, at, dur, ease);
  tl.to(c.refs.hero, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: dur, ease }, at);
  faceAt(c, tl, at + dur, 'normal');
}

/**
 * The hero is hit. The face changes on the impact frame; after the freeze the body snaps back (hips, head and hair
 * whip), then recovers through the guard into the idle pose.
 */
export function heroHurt(c: FxContext, tl: TL, hit: number, big: boolean, stop: number, push = 0): void {
  faceAt(c, tl, hit, 'hurt');
  const r0 = hit + stop;
  if (push > 0) {
    // shoved a short way (the golem's Force Push): he skids back, dust at his heels, then walks back to his mark
    travel(c, tl, { x: -push }, r0, 0.09, 'power3.out');
    tl.call(() => dust(c, HERO.x - push * 0.6, GROUND_Y + 4, big ? 6 : 4, '#e8dcc4'), [], r0 + 0.02);
    full(tl, c, HP.guard, r0 + 0.1, big ? 0.14 : 0.1, 'power2.out');
    travel(c, tl, { x: 0 }, r0 + 0.12, big ? 0.24 : 0.2, 'power2.out');
    heroHome(c, tl, r0 + (big ? 0.3 : 0.24), 0.12, 'power2.out');
    return;
  }
  full(tl, c, HP.hit, r0, 0.05, 'power2.out');
  travel(c, tl, { x: big ? -16 : -8 }, r0, 0.06, 'power2.out');
  full(tl, c, HP.guard, r0 + 0.07, big ? 0.14 : 0.1, 'power2.out');
  travel(c, tl, { x: 0 }, r0 + 0.06, big ? 0.2 : 0.14, 'power2.out');
  heroHome(c, tl, r0 + (big ? 0.26 : 0.2), 0.12, 'power2.out');
}

/** the shield brace: the hero ducks behind the wall and the blow pushes him back a hair */
export function heroBrace(c: FxContext, tl: TL, hit: number, big: boolean, stop: number, push = 0): void {
  const r0 = hit + stop;
  full(tl, c, { rot: { ...HP.guard.rot, torso: 14, head: 4, upperArmL: -75, lowerArmL: -55, cape: 22, capeTail: 30 }, pos: { pelvis: [-3, 6] } }, hit - 0.06, 0.06, 'power2.out');
  travel(c, tl, { x: -3 - push }, r0, 0.05, 'power2.out');
  travel(c, tl, { x: 0 }, r0 + 0.05, 0.14 + push * 0.01, 'power2.out');
  heroHome(c, tl, r0 + (big ? 0.3 : 0.18), 0.16, 'power2.inOut');
}

/** the staged knockout fall: hit, buckle to a kneel, topple, lie. It ends in the knocked-out pose (the battle is over). */
export function heroFall(c: FxContext, tl: TL, hit: number, stop: number, push = 0): void {
  faceAt(c, tl, hit, 'hurt');
  const r0 = hit + stop;
  full(tl, c, HP.hit, r0, 0.05, 'power2.out');
  travel(c, tl, { x: -12 - push * 0.5 }, r0, 0.08, 'power2.out');
  const k = r0 + 0.06;
  full(tl, c, HP.kneel, k, 0.18, 'power2.in');
  faceAt(c, tl, k + 0.1, 'ko');
  full(tl, c, HP.knockedOut, k + 0.2, 0.28, 'power2.in');
  // he lies on the ground the monster stands on (its feet are 8 units lower than the hero's standing feet)
  travel(c, tl, { x: -22 - push * 0.5, y: 8 }, k + 0.2, 0.28, 'power2.out');
  tl.call(() => {
    c.state.heroKo = true;
  }, [], k + 0.2);
}

/**
 * Where the blade tip travels in a cut, in stage units: the pose is blended from `from` to `to` while the hero's wrapper
 * moves from x0 to x1 (the dash), and the model's swordTip anchor is read at each step. Used for the curved sword trail.
 */
export function tipPath(c: FxContext, from: PoseSpec, to: PoseSpec, x0: number, x1: number, s0 = 0.4, n = 7): Pt[] {
  const a = norm(from);
  const b = norm(to);
  const out: Pt[] = [];
  const fb = heroAt('swordTip');
  for (let i = 0; i < n; i++) {
    const s = s0 + ((1 - s0) * i) / (n - 1);
    const rot: Rot = {};
    for (const k of Object.keys(a.rot ?? {})) rot[k] = (a.rot![k] ?? 0) + ((b.rot![k] ?? 0) - (a.rot![k] ?? 0)) * s;
    const pa = a.pos?.pelvis ?? [0, 0];
    const pb = b.pos?.pelvis ?? [0, 0];
    const rp = HERO_REST_POS.pelvis ?? [0, 0];
    const dx = pa[0] + (pb[0] - pa[0]) * s - rp[0];
    const dy = pa[1] + (pb[1] - pa[1]) * s - rp[1];
    const t = probe(c.hero, rot, 'swordTip', fb);
    out.push({ x: t.x + dx + x0 + (x1 - x0) * s, y: t.y + dy });
  }
  return out;
}
