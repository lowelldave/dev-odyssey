import type { Pose } from './util';

export type HeroPoseName = 'idle' | 'guard' | 'windUp' | 'slashDown' | 'slashUp' | 'dash' | 'leap' | 'hit' | 'drinking' | 'victory' | 'knockedOut';
export const HERO_POSE_NAMES: HeroPoseName[] = ['idle', 'guard', 'windUp', 'slashDown', 'slashUp', 'dash', 'leap', 'hit', 'drinking', 'victory', 'knockedOut'];

/** Leg helper: thigh and shin angles per leg, feet kept flat (foot = -(thigh + shin) + tilt). */
const legs = (tR: number, sR: number, tL: number, sL: number, tiltR = 0, tiltL = 0) => ({
  thighR: tR, shinR: sR, footR: -(tR + sR) + tiltR, thighL: tL, shinL: sL, footL: -(tL + sL) + tiltL,
});
/** how far the pelvis drops so the lowest planted foot stays on the ground (leg = 16 thigh + 15 shin) */
const drop = (t: number, s: number) => 31 - (16 * Math.cos((t * Math.PI) / 180) + 15 * Math.cos(((t + s) * Math.PI) / 180));
/** sword angle that points the blade at `abs` degrees (0 = up, 90 = right) given the arm chain */
const sw = (abs: number, ...chain: number[]) => abs - chain.reduce((a, b) => a + b, 0);

export const HERO_POSES: Record<HeroPoseName, Pose> = {
  idle: {
    rot: { ...legs(-32, 48, 30, -18), upperArmR: -34, lowerArmR: -62, sword: sw(34, -34, -62), upperArmL: 14, lowerArmL: -24, torso: 7, head: -3, cape: 8, capeTail: 12 },
    pos: { pelvis: [0, drop(-32, 48) * 0.5 + drop(30, -18) * 0.5] },
  },
  guard: {
    rot: { ...legs(-36, 56, 20, 18), upperArmR: -50, lowerArmR: -50, sword: sw(10, -50, -50), upperArmL: -40, lowerArmL: -90, torso: 12, head: -6, cape: 12, capeTail: 16 },
    pos: { pelvis: [-2, 4.5] },
    face: 'effort',
  },
  windUp: {
    rot: { ...legs(-10, 38, 22, 20), upperArmR: 150, lowerArmR: 50, sword: sw(-110, 150, 50), upperArmL: -35, lowerArmL: -45, torso: -8, head: -6, cape: -6, capeTail: -12 },
    pos: { pelvis: [-5, 4] },
    face: 'effort',
  },
  slashDown: {
    rot: { ...legs(-44, 52, 34, 24), upperArmR: -100, lowerArmR: -10, sword: sw(125, -100, -10), upperArmL: 40, lowerArmL: 30, torso: 16, head: 6, cape: 24, capeTail: 34 },
    pos: { pelvis: [8, 5] },
    face: 'effort',
  },
  slashUp: {
    rot: { ...legs(-38, 46, 24, 22), upperArmR: -40, lowerArmR: -20, sword: sw(62, -40, -20), upperArmL: 30, lowerArmL: 22, torso: 8, head: -4, cape: 18, capeTail: 28 },
    pos: { pelvis: [5, 4] },
    face: 'effort',
  },
  dash: {
    rot: { thighR: -52, shinR: 30, footR: 20, thighL: 38, shinL: 62, footL: 28, upperArmR: 28, lowerArmR: 18, sword: sw(-100, 28, 18), upperArmL: -50, lowerArmL: -45, torso: 22, head: 6, cape: 40, capeTail: 52 },
    pos: { pelvis: [4, -1] },
    face: 'effort',
  },
  leap: {
    rot: { thighR: -70, shinR: 100, footR: 10, thighL: -20, shinL: 80, footL: 0, upperArmR: 130, lowerArmR: 40, sword: sw(88, 130, 40), upperArmL: -120, lowerArmL: -30, torso: 6, head: -2, cape: 34, capeTail: 44 },
    pos: { pelvis: [0, -2] },
    face: 'effort',
  },
  hit: {
    rot: { ...legs(6, 30, 18, 24), upperArmR: 30, lowerArmR: -8, sword: sw(-118, 30, -8), upperArmL: 52, lowerArmL: 10, torso: -16, head: -12, cape: -18, capeTail: -30, hairLock: 10, hairTuft: 14 },
    pos: { pelvis: [-5, 2] },
    face: 'hurt',
  },
  drinking: {
    rot: { ...legs(-10, 14, 10, 10), upperArmR: 8, lowerArmR: -30, sword: sw(118, 8, -30), upperArmL: -30, lowerArmL: -150, head: -10, torso: -3, cape: 2, capeTail: 5 },
    pos: { pelvis: [0, 1.5] },
    face: 'closed',
  },
  victory: {
    rot: { ...legs(-6, 8, 8, 6), upperArmR: 105, lowerArmR: 75, sword: sw(55, 105, 75), upperArmL: -22, lowerArmL: -112, head: -6, torso: -3, cape: 10, capeTail: 18 },
    pos: { pelvis: [0, 0] },
    face: 'happy',
  },
  knockedOut: {
    // pelvis lies the body down; the sword slot is offset so the blade lies on the ground ahead of the head (flung from the hand)
    rot: { pelvis: 82, ...legs(14, 40, 30, 20), upperArmR: 6, lowerArmR: 8, sword: -4, upperArmL: -150, lowerArmL: -22, torso: -2, head: 14, cape: 26, capeTail: 36, hairLock: 20, hairTuft: 24 },
    pos: { pelvis: [-6, 16.5], sword: [12.5, -91.1] },
    face: 'ko',
  },
};
