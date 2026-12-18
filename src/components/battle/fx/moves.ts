/**
 * The hero's motion library: named poses from the model folder (poses.ts) plus the extra poses the attacks need, and
 * helpers that play a sequence of poses on the jointed hero.
 *
 * Upper body and legs are keyed separately so the legs can take one long dash step while the arm swings
 * from wind-up to cut. The pelvis and torso lead, the arm follows, the cape and hair lag behind.
 */
import { HERO_POSES } from '../models/poses';
import { HERO_RIG } from '../models/rig';
import { poseTo, setActorFace, type PoseSpec, type Rot } from './rigs';
import { GROUND_Y, HERO } from './geometry';
import { dust } from './fxkit';
import type { FxContext, TL } from './types';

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

/**
 * The sword swings. Each is a wind-up, a point part-way, the cut (where the blow lands) and a follow-through. The ARM makes
 * the full swing, and its angles run one way through all four, so it never takes the short way through the body:
 *   down: behind the back, over the head, down in front
 *   rise: low behind the hip, under, up in front, over the head
 * The BLADE is keyed on its own. `blade` is where it points on screen (0 = up, 90 = level, to the right), torso lean included.
 * `arc` is the path of the slash the swing leaves (its leading edge at the four points).
 * The down cut ends where the rising cut starts, so criticals and the finishing blow chain the two.
 */
const armed = (base: PoseSpec, upper: number, lower: number, blade: number, rot: Rot, pelvis: [number, number]): PoseSpec => ({
  rot: { ...base.rot, upperArmR: upper, lowerArmR: lower, sword: sw(blade, rot.torso ?? base.rot?.torso ?? 0, upper, lower), ...rot },
  pos: { pelvis },
});
export interface Swing { wind: PoseSpec; mid: PoseSpec; cut: PoseSpec; end: PoseSpec; arc: [number, number, number, number] }

/**
 * The downward cut: at rest 45 degrees up and forward, 165 degrees back over the
 * shoulder in the wind-up (100 ms), then 270 degrees over the top to point down and forward (450 ms). In the `blade`
 * convention that is 45, -120, 150. It never goes on past the knees.
 */
export const DOWN_START = 45;
const DOWN: Swing = {
  arc: [-120, -38, 100, 160],
  wind: armed(WIND, -190, -66, -120, { torso: -14, head: -4, upperArmL: -70, lowerArmL: -30, cape: -8, capeTail: -16 }, [-6, 5]),
  mid: armed(WIND, -162, -42, -34, { torso: 12, head: -6, upperArmL: -30, lowerArmL: -30, cape: 34, capeTail: 46 }, [4, 11]),
  cut: armed(SLASH_DOWN, -92, -6, 102, { torso: 18 }, [9, 6]),
  end: armed(SLASH_DOWN, -34, -8, 150, { torso: 22, head: 2, upperArmL: 58, lowerArmL: 20, cape: 32, capeTail: 44 }, [10, 6]),
};
/**
 * The rising cut: from rest to down and forward (150 ms), 75 degrees up into the monster, held through the hit-stop
 * (350 ms), then 120 degrees on over the head and behind the shoulder (450 ms). `blade`: 135, 60, -60.
 */
const RISE: Swing = {
  arc: [215, 165, 78, -60],
  wind: armed(WIND, 74, -34, 135, { torso: 14, head: -8, upperArmL: -50, lowerArmL: -50, cape: 6, capeTail: 4 }, [-5, 7]),
  mid: armed(WIND, 20, -34, 110, { torso: 16, head: -8, upperArmL: -20, lowerArmL: -40, cape: 34, capeTail: 46 }, [4, 11]),
  cut: armed(SLASH_UP, -76, -12, 60, { torso: 10, upperArmL: 36, lowerArmL: 26 }, [6, 3]),
  end: armed(SLASH_UP, -190, -46, -60, { torso: -6, head: -8, upperArmL: 56, lowerArmL: 20, cape: 26, capeTail: 40 }, [6, 1]),
};
/** the rising cut on its own drifts a little further back before the arm comes home */
export const RISE_SETTLE: PoseSpec = armed(SLASH_UP, -193, -49, -70, { torso: -7, head: -8, upperArmL: 56, lowerArmL: 20, cape: 22, capeTail: 34 }, [6, 1]);

/** turn the blade to `blade` at once, the arm as it is in the idle pose */
export function setBlade(c: FxContext, tl: TL, blade: number, at: number): void {
  const r = IDLE.rot;
  const el = c.hero.parts.get('sword');
  if (el) tl.set(el, { rotation: sw(blade, r?.torso ?? 0, r?.upperArmR ?? 0, r?.lowerArmR ?? 0) }, at);
}

/** more weight for criticals and the finishing blow: the torso coils further back and the legs brace wider */
const heavy = (s: Swing, coil: number): Swing => ({
  ...s,
  wind: { rot: { ...s.wind.rot, torso: (s.wind.rot?.torso ?? 0) - coil, sword: (s.wind.rot?.sword ?? 0) + coil, thighR: -4, shinR: 46, footR: -42, thighL: 26, shinL: 28, footL: -54 }, pos: { pelvis: [-8, 8] } },
});
/** the dash: ONE long low step. The front leg reaches, the back leg pushes off and stays stretched out behind; no running */
const DASH_STEP: PoseSpec = { rot: { thighR: -70, shinR: 48, footR: 8, thighL: 60, shinL: 4, footL: -16 } };
/** the way back: the same idea in reverse, a short glide on the back foot with the front leg trailing */
const BACK_STEP: PoseSpec = { rot: { thighR: -42, shinR: 16, footR: 16, thighL: 20, shinL: 34, footL: -50 } };
/** legs tucked under a short jump, for the finishing blow's last cut */
const AIRBORNE: PoseSpec = pick(P('leap'), true);
const KNEEL: PoseSpec = {
  rot: { ...GUARD.rot, thighR: -70, shinR: 110, footR: -40, thighL: 25, shinL: 100, footL: -125, torso: 22, head: 12, upperArmL: 30, lowerArmL: 20, upperArmR: 40, lowerArmR: 30, sword: sw(125, 40, 30), cape: 30, capeTail: 40 },
  pos: { pelvis: [4, 13] },
};

/** the victory pose with the sword arm raised in front, the way the rising cut leaves it */
const TRIUMPH: PoseSpec = armed(P('victory'), -196, -8, 67, {}, [0, 0]);

export const HP = {
  idle: IDLE, guard: GUARD, airborne: AIRBORNE, dashStep: DASH_STEP, backStep: BACK_STEP,
  hit: P('hit'), drinking: P('drinking'), victory: P('victory'), triumph: TRIUMPH, knockedOut: P('knockedOut'), kneel: KNEEL,
};
export const SWINGS = { down: DOWN, rise: RISE, critDown: heavy(DOWN, 5), finishDown: heavy(DOWN, 8) };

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

/** share of the swing's time and how far round the arc the arm is when it passes `mid` */
const MID = 0.45;
/** the sword arm's swing from its wind-up to the cut: it gathers speed over the first part and arrives at full speed */
export function swing(tl: TL, c: FxContext, s: Swing, at: number, dur: number): void {
  body(tl, c, s.mid, at, dur * MID, 'power1.in');
  body(tl, c, s.cut, at + dur * MID, dur * (1 - MID), 'none');
}
/** the slash's leading edge at progress `p` (0 to 1) of that swing, in step with the arm */
export function arcAt(s: Swing, p: number): number {
  const [a, b, d] = s.arc;
  return p < MID ? a + (b - a) * (p / MID) ** 2 : b + ((d - b) * (Math.min(1, p) - MID)) / (1 - MID);
}

/** the attack's dash: the legs snap into one long step, hold it while the body glides, then plant as the blow lands */
export function dashStep(c: FxContext, tl: TL, plant: PoseSpec, at: number, hit: number, dx: number): void {
  legs(tl, c, HP.dashStep, at, 0.06, 'power3.out');
  legs(tl, c, plant, hit - 0.04, 0.05, 'power2.out');
  // a kick of dust where the back foot pushed off, and a skid where the front foot stops
  tl.call(() => dust(c, HERO.x - 12, GROUND_Y + 2, 6), [], at + 0.02);
  tl.call(() => dust(c, HERO.x + dx + 22, GROUND_Y + 2, 4), [], hit);
  // speed lines: they shoot out behind the body as it goes and shrink after it
  const len = hit - at;
  [70, 88, 104, 118].forEach((y, i) => {
    const x0 = HERO.x - 22 + (i % 2) * 10;
    const x1 = HERO.x + dx - 24 - (i % 2) * 8;
    const l = c.svg('line', { x1: x0, y1: y, x2: x0, y2: y, stroke: '#ffffff', 'stroke-width': i % 2 ? 1.4 : 2.4, 'stroke-linecap': 'round', opacity: 0 }, 'back');
    tl.set(l, { opacity: 0.8 }, at + len * 0.3);
    tl.to(l, { attr: { x2: x1 }, duration: len * 0.7, ease: 'power1.out' }, at + len * 0.3);
    tl.to(l, { attr: { x1: x1 }, duration: 0.12, ease: 'power2.in' }, hit - 0.02);
    tl.to(l, { opacity: 0, duration: 0.05 }, hit + 0.06);
  });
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
