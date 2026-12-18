/**
 * Timelines for the hero's side and the shared effects, on the jointed models. Each builder returns a paused GSAP
 * timeline of an exact length. Beats: anticipation, strike, impact (hit-stop), follow-through, recovery.
 *
 *  - the hero is keyed pose by pose (moves.ts): hips and torso lead, the arm and the blade follow, cape and hair lag,
 *    the legs step while the wrapper travels, and the last keyframe is always the idle pose (no part is left bent)
 *  - the bar, sound, number and recoil land on the impact frame
 *  - side effects (sound, particles, numbers) go through the context, which drops them while skipping
 */
import { gsap } from 'gsap';
import { HERO, HERO_CHEST, HERO_NUM, RING, auraSize, heroAt, heroDash, monCentre, monFront, monNum } from './geometry';
import { buildEnemy, monDefeat, monHurt, monStance } from './enemy';
import { C, INK, WALL, firewallTile, glow, hitStop, prime, ring, shake, trail, star, tileSpots } from './fxkit';
import { chainAngle, freeArmInFront, pointInPose, reachWith } from './rigs';
import { HP, body, norm, faceAt, full, heroHome, heroHurt, legs, tipPath, travel } from './moves';
import type { Rot } from './rigs';
import type { EffectId, FxContext, PlayOpts, TL } from './types';

const newTl = () => gsap.timeline({ paused: true });
/** make the timeline exactly `end` seconds long */
const padTo = (tl: TL, end: number) => {
  tl.to({}, { duration: 0.001 }, Math.max(end, tl.duration()) - 0.001);
};

/** the bar and its text, shared by hero normal, critical and the finishing blow */
function monsterHit(c: FxContext, tl: TL, o: PlayOpts, amount: number, at: number, textAt = 0): number {
  const from = c.bars.value('monster');
  const to = o.monsterTo ?? Math.max(0, from - amount);
  tl.call(() => c.bars.setText('monster', to), [], textAt);
  tl.call(() => c.bars.setBar('monster', to), [], at);
  return to;
}

/* ------------------------------------------------------------------ */
/* 1. Hero normal: Commit Cut                                          */
/* ------------------------------------------------------------------ */

export function heroNormal(c: FxContext, o: PlayOpts): TL {
  const tl = newTl();
  prime(c);
  const dir = o.cut ?? 'down';
  const mf = monFront(c.family, c.boss);
  const amount = o.amount ?? 10;
  const dx = heroDash(c.family, c.boss);
  const HIT = 0.22;
  const STOP = 0.05;
  const cut = dir === 'down' ? HP.slashDown : HP.slashUp;

  // 0-90 anticipation: crouch and load the blade behind
  full(tl, c, dir === 'down' ? HP.wind : HP.lowWind, 0, 0.09, 'power2.out');
  faceAt(c, tl, 0.09, 'effort');
  travel(c, tl, { x: -5 }, 0, 0.09, 'power2.out');
  // 90-220 dash: the legs take two steps while the body drives the arm through the cut
  legs(tl, c, HP.strideA, 0.09, 0.06, 'power1.out');
  legs(tl, c, HP.strideB, 0.15, 0.05, 'power1.inOut');
  legs(tl, c, cut, 0.2, 0.02, 'power2.out');
  body(tl, c, cut, 0.09, 0.13, 'power3.in');
  travel(c, tl, { x: dx, y: -2 }, 0.09, 0.13, 'power2.in');
  tl.call(() => c.sound('swing', { dir, weight: 'light', len: HIT - 0.09 }), [], 0.09);
  tl.call(() => c.burst({ x: HERO.x + 30, y: 124, count: 3, kind: 'spark', color: '#ffffff', speed: [60, 120], angle: [170, 190], life: [0.1, 0.16], size: [6, 9] }), [], 0.14);
  trail(c, tl, 0.1, { pts: tipPath(c, dir === 'down' ? HP.wind : HP.lowWind, cut, -5, dx, 0.5), width: 7.5, reveal: HIT - 0.1, hold: 0.02, fade: 0.1 });

  // 220-270 impact: freeze, spark burst
  monsterHit(c, tl, o, amount, HIT);
  tl.call(() => {
    c.sound('cut', { dir, weight: 'light' });
    c.burst({ x: mf.x, y: mf.y, count: 7, kind: 'spark', color: ['#ffffff', C.gold], speed: [100, 230], angle: [-110, 70], life: [0.18, 0.3], size: [3, 5], gravity: 120 });
    c.pop(`-${amount}`, monNum(c.family, c.boss), { kind: 'hit' });
  }, [], HIT);
  hitStop(c, tl, HIT, STOP * 1000);
  star(c, tl, HIT, { x: mf.x + 2, y: mf.y, size: 10 });
  glow(c, tl, HIT, { x: mf.x + 4, y: mf.y, rx: 22, ry: 30, tone: 'white', peak: 0.85, dur: 0.2 });
  monHurt(c, tl, HIT, { big: false, stop: STOP });

  // charge broken: the aura shatters as the blow lands
  if (o.breaksCharge && c.state.charging) {
    const a = auraSize(c.family, c.boss);
    tl.to(c.refs.chargeAura, { opacity: 0, scale: 1.45, duration: 0.14, ease: 'power2.out', svgOrigin: `${a.cx} ${a.cy}` }, HIT);
    ring(c, tl, HIT, { x: a.cx, y: a.cy, r: 14, ry: 18, to: 60, color: C.ember, dur: 0.32, width: 3 });
    tl.call(() => {
      c.sound('deflect');
      c.endCharge();
      c.burst({ x: a.cx, y: a.cy, count: 16, kind: 'shard', color: [C.ember, C.emberDeep, C.gold], speed: [90, 210], angle: [0, 360], life: [0.35, 0.55], size: [2.5, 5], gravity: 220, spin: [-400, 400] });
    }, [], HIT);
  }

  // 270-360 the cut is held: the pose stays through the follow-through, the body pushes on a hair
  travel(c, tl, { x: dx + 3 }, HIT + STOP, 0.09, 'power1.out');
  // 360-560 a hop back, landing in the idle pose
  full(tl, c, HP.leap, 0.36, 0.09, 'power2.out');
  travel(c, tl, { y: -5 }, 0.36, 0.09, 'power2.out');
  travel(c, tl, { y: 0 }, 0.45, 0.09, 'power2.in');
  travel(c, tl, { x: 0 }, 0.36, 0.18, 'power2.inOut');
  faceAt(c, tl, 0.45, 'normal');
  heroHome(c, tl, 0.45, 0.11, 'power2.out');
  padTo(tl, 0.56);
  return tl;
}

/* ------------------------------------------------------------------ */
/* 2. Hero critical: Force Push                                        */
/* ------------------------------------------------------------------ */

export function heroCrit(c: FxContext, o: PlayOpts): TL {
  const tl = newTl();
  prime(c);
  const mf = monFront(c.family, c.boss);
  const amount = o.amount ?? 20;
  const dx = heroDash(c.family, c.boss);
  const tip = heroAt('swordTip');
  const T = { tap: 0.3, hit: 0.42, stop: 0.11 };

  // 0-180 gleam, the stage dims 25%, a deep wind-up with the weight on the back leg
  tl.to(c.refs.dim, { opacity: 0.25, duration: 0.18, ease: 'power1.out' }, 0);
  star(c, tl, 0.03, { x: tip.x, y: tip.y - 18, size: 12, color: C.goldPale, dur: 0.2, spin: 45 });
  glow(c, tl, 0, { x: HERO.x + 6, y: HERO_CHEST.y, rx: 40, ry: 66, tone: 'gold', peak: 0.55, dur: 0.34, from: 0.7, to: 1 });
  full(tl, c, HP.critWind, 0, 0.16, 'power2.out');
  faceAt(c, tl, 0.18, 'effort');
  travel(c, tl, { x: -8 }, 0, 0.16, 'power2.out');
  // 180-300 a long leap-dash into the first cut
  legs(tl, c, HP.leap, 0.18, 0.05, 'power1.out');
  legs(tl, c, HP.strideB, 0.23, 0.05, 'power1.inOut');
  legs(tl, c, HP.slashDown, 0.28, 0.02, 'power2.out');
  body(tl, c, HP.slashDown, 0.18, 0.12, 'power3.in');
  travel(c, tl, { x: dx * 0.94, y: -6 }, 0.18, 0.12, 'power2.in');
  tl.call(() => c.sound('swing', { dir: 'down', weight: 'light', len: T.tap - 0.18 }), [], 0.18);
  tl.call(() => c.burst({ x: HERO.x + 36, y: 122, count: 5, kind: 'spark', color: [C.gold, '#ffffff'], speed: [80, 170], angle: [168, 192], life: [0.12, 0.2], size: [6, 10] }), [], 0.22);
  // 300-420 first cut: a light tap, then the blade is swept back low
  trail(c, tl, 0.2, { pts: tipPath(c, HP.critWind, HP.slashDown, -8, dx * 0.94, 0.5), width: 8, color: '#ffffff', reveal: T.tap - 0.2, hold: 0.02, fade: 0.1 });
  tl.call(() => {
    c.sound('cut', { dir: 'down', weight: 'light' });
    c.burst({ x: mf.x, y: mf.y, count: 3, kind: 'spark', color: '#ffffff', speed: [70, 140], angle: [-110, 70], life: [0.14, 0.22], size: [3, 4] });
  }, [], T.tap);
  tl.to(c.refs.monster, { x: 2, duration: 0.04, ease: 'power2.out' }, T.tap);
  tl.to(c.refs.monster, { x: 0, duration: 0.06 }, T.tap + 0.04);
  tl.call(() => c.sound('swing', { dir: 'up', weight: 'heavy', len: T.hit - 0.36 }), [], 0.36);
  body(tl, c, HP.lowWind, T.tap, 0.06, 'power2.out');
  // 420-530 impact: the heavy up cut crosses the first, long freeze
  full(tl, c, HP.critUp, 0.36, 0.06, 'power3.in');
  travel(c, tl, { x: dx * 0.94 + 9 }, 0.36, 0.06, 'power2.in');
  trail(c, tl, 0.37, { pts: tipPath(c, HP.lowWind, HP.critUp, dx * 0.94, dx * 0.94 + 9, 0.5), width: 9.5, color: C.goldPale, edge: C.gold, reveal: T.hit - 0.37, hold: 0.04, fade: 0.14 });
  monsterHit(c, tl, o, amount, T.hit);
  tl.call(() => {
    c.sound('cut', { dir: 'up', weight: 'heavy' });
    c.burst({ x: mf.x, y: mf.y, count: 6, kind: 'spark', color: '#ffffff', speed: [60, 120], angle: [-110, 70], life: [0.2, 0.3], size: [4, 6] });
  }, [], T.hit);
  hitStop(c, tl, T.hit, T.stop * 1000);
  star(c, tl, T.hit, { x: mf.x + 2, y: mf.y, size: 17, color: C.goldPale, dur: 0.3, spin: 30 });
  glow(c, tl, T.hit, { x: mf.x + 4, y: mf.y, rx: 34, ry: 46, tone: 'gold', peak: 0.95, dur: 0.34 });
  // 530-750 gold burst, 6 px shake, big number, the monster is thrown back
  const R0 = T.hit + T.stop;
  tl.call(() => {
    c.burst({ x: mf.x + 2, y: mf.y, count: 18, kind: 'spark', color: [C.gold, '#ffffff', C.goldPale], speed: [120, 300], angle: [-120, 100], life: [0.25, 0.45], size: [3.5, 6], gravity: 160 });
    c.burst({ x: mf.x + 2, y: mf.y, count: 6, kind: 'dot', color: C.gold, speed: [40, 110], angle: [-180, 0], life: [0.4, 0.6], size: [1.6, 2.6], gravity: 120 });
    c.pop(String(amount), monNum(c.family, c.boss), { kind: 'crit', big: true, tag: 'CRITICAL!', life: 0.5 });
  }, [], R0 + 0.01);
  ring(c, tl, R0, { x: mf.x + 2, y: mf.y, r: 8, ry: 12, to: 52, color: C.gold, dur: 0.3, width: 3 });
  shake(c, tl, R0, 6, 0.2);
  monHurt(c, tl, T.hit, { big: true, stop: T.stop });
  if (o.breaksCharge && c.state.charging) {
    const a = auraSize(c.family, c.boss);
    tl.to(c.refs.chargeAura, { opacity: 0, scale: 1.45, duration: 0.14, ease: 'power2.out', svgOrigin: `${a.cx} ${a.cy}` }, T.hit);
    tl.call(() => {
      c.sound('deflect');
      c.endCharge();
    }, [], T.hit);
  }
  // the arm follows through, then the blade settles into the guard
  body(tl, c, HP.guard, R0 + 0.08, 0.15, 'power2.out');
  legs(tl, c, HP.guard, R0 + 0.08, 0.15, 'power2.out');
  // 750-1100 return, the stage brightens
  tl.to(c.refs.dim, { opacity: 0, duration: 0.35, ease: 'power1.inOut' }, 0.75);
  travel(c, tl, { y: -6 }, 0.75, 0.15, 'power2.out');
  travel(c, tl, { y: 0 }, 0.9, 0.15, 'power2.in');
  travel(c, tl, { x: 0 }, 0.75, 0.3, 'power2.inOut');
  full(tl, c, HP.leap, 0.75, 0.12, 'power2.out');
  faceAt(c, tl, 0.88, 'normal');
  heroHome(c, tl, 0.88, 0.22, 'power2.out');
  padTo(tl, 1.1);
  return tl;
}

/* ------------------------------------------------------------------ */
/* 4. Charge: the telegraph (the monster gathers itself)               */
/* ------------------------------------------------------------------ */

export function charge(c: FxContext): TL {
  const tl = newTl();
  prime(c);
  const aura = c.refs.chargeAura;
  const a = auraSize(c.family, c.boss);
  const org = `${a.cx} ${a.cy}`;
  tl.call(() => {
    c.state.charging = true;
    c.sound('charge');
  }, [], 0);
  tl.fromTo(aura, { opacity: 0, scale: 0.5, svgOrigin: org }, { opacity: 0.8, scale: 1, duration: 0.35, ease: 'power2.out', immediateRender: false }, 0);
  ring(c, tl, 0, { x: a.cx, y: a.cy, r: a.rx * 1.5, ry: a.ry * 1.5, to: a.rx, color: C.ember, dur: 0.35, width: 3 });
  monStance(c, tl, 0, 0.35);
  tl.call(() => c.burst({ x: a.cx, y: a.cy + a.ry * 0.5, count: 8, kind: 'dot', color: [C.ember, C.gold], speed: [30, 70], angle: [-130, -50], life: [0.4, 0.6], size: [1.4, 2.4], jitter: 20 }), [], 0.2);
  // the pulse, held by the battle until the charge is broken or released
  const loop = gsap.timeline({ paused: true, repeat: -1 });
  loop.to(aura, { scale: 1.08, opacity: 0.95, duration: 0.6, ease: 'sine.inOut', svgOrigin: org }, 0);
  loop.to(aura, { scale: 1, opacity: 0.6, duration: 0.6, ease: 'sine.inOut' }, 0.6);
  loop.to(c.refs.monster, { y: -1.5, duration: 0.6, ease: 'sine.inOut' }, 0);
  loop.to(c.refs.monster, { y: 0, duration: 0.6, ease: 'sine.inOut' }, 0.6);
  for (const t of [0.3, 0.9]) loop.call(() => c.burst({ x: a.cx, y: a.cy + a.ry * 0.6, count: 2, kind: 'dot', color: [C.ember, C.gold], speed: [20, 50], angle: [-120, -60], life: [0.5, 0.8], size: [1.2, 2.2], jitter: 22 }), [], t);
  c.hold(loop);
  tl.call(() => {
    loop.timeScale(c.speed);
    loop.play(0);
  }, [], 0.35);
  padTo(tl, 0.35);
  return tl;
}

/* ------------------------------------------------------------------ */
/* 5. Shield: Firewall                                                 */
/* ------------------------------------------------------------------ */

export function shieldDeploy(c: FxContext): TL {
  const tl = newTl();
  prime(c);
  const spots = tileSpots();
  const ringEl = c.refs.shieldRing;
  const tiles = spots.map((p, i) => {
    const a = ((-76 + (152 / 5) * i) * Math.PI) / 180;
    const { g, flare } = firewallTile(c);
    // they fly in sideways, so no tile leaves the stage on the 104 px phone boss stage
    gsap.set(g, { x: p.x + Math.cos(a) * 46, y: p.y, rotation: 60, scale: 1.2, opacity: 0 });
    return { g, flare, p };
  });
  // the hero braces and raises the free hand to call the wall
  full(tl, c, { rot: { ...HP.guard.rot, upperArmL: -105, lowerArmL: -35, torso: 4 }, pos: { ...HP.guard.pos } }, 0, 0.2, 'power2.out');
  // 0-360 tiles fly in, 60 ms apart
  tiles.forEach(({ g, p }, i) => {
    tl.to(g, { x: p.x, y: p.y, rotation: 0, scale: 1, opacity: 1, duration: 0.18, ease: 'power3.out' }, i * 0.06);
  });
  tl.call(() => c.sound('shieldUp'), [], 0.24);
  tiles.forEach(({ flare }) => {
    tl.fromTo(flare, { opacity: 0.4 }, { opacity: 0, duration: 0.1, ease: 'power1.in', immediateRender: false }, 0.36);
  });
  glow(c, tl, 0.36, { x: WALL.x, y: WALL.y, rx: 40, ry: 54, tone: 'blue', peak: 0.6, dur: 0.3, from: 0.8, to: 1.05 });
  tl.fromTo(ringEl, { opacity: 0, scale: 1.25, svgOrigin: `${RING.x} ${RING.y}` }, { opacity: 1, scale: 1, duration: 0.1, ease: 'power2.out', immediateRender: false }, 0.36);
  tiles.forEach(({ g }) => {
    tl.to(g, { opacity: 0, scale: 0.8, duration: 0.24, ease: 'power1.in' }, 0.46);
  });
  tl.call(() => {
    c.state.shield = true;
  }, [], 0.36);
  // the arm comes down as the wall settles
  heroHome(c, tl, 0.46, 0.24, 'power2.inOut');
  padTo(tl, 0.7);
  return tl;
}

/* ------------------------------------------------------------------ */
/* 6. Potion and Ether: Drink and glow                                 */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Drinking: the bottle is a child of the free hand's part                */
/* ------------------------------------------------------------------ */

/** the flask icon is a 20 x 20 drawing: held on its body, opening (the cap) at the top */
const FLASK = { size: 26, scale: 0.9, gripX: 0.5, gripY: 0.625, neck: 0.555, bodyTop: 3, bodyEmpty: 13 };
let flaskId = 0;

interface HeldBottle {
  /** the bottle's own group: a child of the hand part, origin at the grip */
  bg: SVGGElement;
  /** the empty (glass) part of the flask, revealed from the cap downward as the level drops */
  level: SVGRectElement | null;
  /** hand-local rest position of the grip and the hand's own angle at the start */
  grip: { x: number; y: number };
}

/**
 * A flask held by the free hand (rig part handL). The grip is the centre of the hand's own drawing (read from the
 * part), so a different hand drawing or different limb lengths need no change here.
 */
function holdBottle(c: FxContext, ether: boolean): HeldBottle | null {
  const markup = ether ? c.assets.ether : c.assets.potion;
  const hand = c.hero.parts.get('handL');
  if (!markup || !hand) return null;
  let grip = { x: 0, y: 4 };
  try {
    const b = (hand as SVGGraphicsElement).getBBox();
    if (b.width > 0 || b.height > 0) grip = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  } catch {
    /* no layout (test DOM): the hand's joint plus a little */
  }
  const bg = c.svgMarkupIn(markup, hand);
  const inner = bg.querySelector('svg');
  let level: SVGRectElement | null = null;
  if (inner) {
    inner.setAttribute('x', String(-FLASK.size * FLASK.gripX));
    inner.setAttribute('y', String(-FLASK.size * FLASK.gripY));
    inner.setAttribute('width', String(FLASK.size));
    inner.setAttribute('height', String(FLASK.size));
    inner.setAttribute('overflow', 'visible');
    // the level: a glass-coloured copy of the flask body, clipped to the part above the liquid
    const body = inner.querySelector('path');
    const cap = inner.querySelector('rect');
    if (body) {
      const NS = 'http://www.w3.org/2000/svg';
      const id = `gx-lvl-${++flaskId}`;
      const cp = document.createElementNS(NS, 'clipPath');
      cp.setAttribute('id', id);
      level = document.createElementNS(NS, 'rect');
      level.setAttribute('x', '0');
      level.setAttribute('y', '0');
      level.setAttribute('width', '20');
      level.setAttribute('height', String(FLASK.bodyTop));
      cp.appendChild(level);
      inner.appendChild(cp);
      const glass = body.cloneNode(false) as SVGPathElement;
      glass.setAttribute('fill', '#f2fbff');
      glass.setAttribute('fill-opacity', '0.85');
      glass.setAttribute('stroke', 'none');
      glass.removeAttribute('stroke-dasharray');
      glass.setAttribute('clip-path', `url(#${id})`);
      inner.insertBefore(glass, cap);
    }
  }
  return { bg, level, grip };
}

/** the flask held still in the hand (reduced motion): upright in the resting hand, no pose change */
function holdStill(c: FxContext, tl: TL, ether: boolean): void {
  const hb = holdBottle(c, ether);
  if (!hb) return;
  const h = chainAngle(c.hero, c.hero.rest, 'handL');
  gsap.set(hb.bg, { x: hb.grip.x, y: hb.grip.y, rotation: -h, scale: FLASK.scale, opacity: 0 });
  tl.set(hb.bg, { opacity: 1 }, 0);
  tl.set(hb.bg, { opacity: 0 }, 1);
}

export function drink(c: FxContext, o: PlayOpts, ether: boolean): TL {
  const tl = newTl();
  prime(c);
  const part = ether ? 'mp' : 'hero';
  const from = c.bars.value(part);
  const max = c.bars.max(part);
  const amount = o.amount ?? (ether ? 20 : 30);
  const to = Math.min(max, from + amount);
  const tone = ether ? 'ether' : 'green';
  const mainColor = ether ? C.ether : C.green;

  tl.call(() => c.bars.setText(part, to), [], 0);
  // 0-250 the free hand brings the bottle up, the head tips back, eyes close (the sword arm stays low: the pose keeps it so)
  const pose = norm(HP.drinking);
  const poseRot: Rot = pose.rot ?? {};
  const HEAD_EXTRA = -7;
  const hb = holdBottle(c, ether);
  // the flask's final tilt (global, 0 = upright, negative = anticlockwise): the cap swings toward the face
  const TIP = -102;
  const TIP_END = TIP - 12;
  let drinkRot: Rot = { ...poseRot, head: (poseRot.head ?? 0) + HEAD_EXTRA };
  if (hb) {
    // free-arm reach: the grip goes where the flask's cap (neck length along its final tilt) meets the mouth anchor
    const mDef = c.hero.rig.anchors.mouth;
    const m = pointInPose(c.hero, drinkRot, mDef.part, { x: mDef.x, y: mDef.y });
    if (m) {
      const neckLen = FLASK.neck * FLASK.size * FLASK.scale;
      const a = (TIP_END * Math.PI) / 180;
      const target = { x: m.x - Math.sin(a) * neckLen, y: m.y + Math.cos(a) * neckLen };
      const arm = reachWith(c.hero, drinkRot, 'upperArmL', 'lowerArmL', 'handL', hb.grip, target);
      drinkRot = { ...drinkRot, upperArmL: arm.upper, lowerArmL: arm.lower };
    }
  }
  full(tl, c, { ...pose, rot: drinkRot }, 0, 0.25, 'power2.out');
  faceAt(c, tl, 0.18, 'closed');
  if (hb) {
    // the arm is drawn behind the body: bring it in front of the face while the flask is at the lips
    tl.call(() => freeArmInFront(c.hero, true), [], 0.1);
    tl.call(() => freeArmInFront(c.hero, false), [], 0.66);
    const hStart = chainAngle(c.hero, norm(HP.idle).rot ?? {}, 'handL');
    const hEnd = chainAngle(c.hero, drinkRot, 'handL');
    gsap.set(hb.bg, { x: hb.grip.x, y: hb.grip.y, scale: 0.55, rotation: -hStart, opacity: 0 });
    // the flask stays upright in the hand as the arm comes up (same ease as the arm, so the two cancel), then tips
    tl.to(hb.bg, { opacity: 1, scale: FLASK.scale, rotation: -hEnd, duration: 0.25, ease: 'power2.out' }, 0);
    tl.to(hb.bg, { rotation: TIP - hEnd, duration: 0.14, ease: 'power2.inOut' }, 0.2);
    // the base keeps rising while the level drops
    tl.to(hb.bg, { rotation: TIP_END - hEnd, duration: 0.18, ease: 'sine.inOut' }, 0.34);
    if (hb.level) tl.to(hb.level, { attr: { height: FLASK.bodyEmpty }, duration: 0.22, ease: 'power1.inOut' }, 0.3);
    // the hand lowers (heroHome) and carries the flask down; it shrinks away in the hand
    tl.to(hb.bg, { rotation: -hStart, duration: 0.2, ease: 'power2.inOut' }, 0.52);
    tl.to(hb.bg, { opacity: 0, scale: 0.55, duration: 0.12, ease: 'power1.in' }, 0.6);
  }
  tl.call(() => {
    c.sound('potion');
    c.bars.setBar(part, to);
    c.pop(`+${to - from}`, HERO_NUM, { kind: ether ? 'mana' : 'heal' });
    for (let i = 0; i < 6; i++) {
      const x = HERO.x - 22 + Math.random() * 44;
      c.burst({
        x,
        y: 118 - Math.random() * 20,
        count: 1,
        kind: ether ? 'text' : 'plus',
        text: ether ? (i % 2 ? '}' : '{') : '',
        color: mainColor,
        speed: [55, 110],
        angle: [-92, -88],
        life: [0.45, 0.65],
        size: ether ? [8, 10] : [2.4, 3.6],
        stagger: 0.2,
      });
    }
  }, [], 0.3);
  const col = c.svg('rect', { x: HERO.x - 24, y: HERO.feetY - 118, width: 48, height: 118, fill: `url(#gx-v-${tone})`, opacity: 0 }, 'back');
  tl.fromTo(col, { opacity: 0.0, scaleY: 0.1, svgOrigin: `${HERO.x} ${HERO.feetY}` }, { opacity: 0.85, scaleY: 1, duration: 0.12, ease: 'power2.out', immediateRender: false }, 0.3);
  tl.to(col, { opacity: 0, duration: 0.38, ease: 'power1.in' }, 0.42);
  glow(c, tl, 0.3, { x: HERO.x, y: HERO_CHEST.y + 4, rx: 36, ry: 62, tone, peak: 0.7, dur: 0.45, from: 0.8, to: 1.05 });
  travel(c, tl, { y: -3 }, 0.3, 0.1, 'power2.out');
  travel(c, tl, { y: 0 }, 0.4, 0.14, 'power2.in');
  heroHome(c, tl, 0.5, 0.3, 'power2.inOut');
  padTo(tl, 0.8);
  return tl;
}

/* ------------------------------------------------------------------ */
/* Victory pose                                                        */
/* ------------------------------------------------------------------ */

export function victory(c: FxContext): TL {
  const tl = newTl();
  prime(c);
  faceAt(c, tl, 0, 'happy');
  full(tl, c, HP.victory, 0, 0.25, 'back.out(1.6)');
  travel(c, tl, { y: -3 }, 0, 0.12, 'power2.out');
  travel(c, tl, { y: 0 }, 0.12, 0.12, 'bounce.out');
  const tip = heroAt('swordTip');
  star(c, tl, 0.3, { x: tip.x, y: tip.y - 10, size: 11, color: C.goldPale, dur: 0.25, spin: 40 });
  heroHome(c, tl, 0.75, 0.25, 'power2.inOut');
  padTo(tl, 1);
  return tl;
}

/* ------------------------------------------------------------------ */
/* 7. Finishing blow: Ship It                                          */
/* ------------------------------------------------------------------ */

export function finish(c: FxContext, o: PlayOpts): TL {
  const tl = newTl();
  prime(c);
  const cen = monCentre(c.family, c.boss);
  const mf = monFront(c.family, c.boss);
  const mon = c.refs.monster;
  const dx = heroDash(c.family, c.boss);
  const T = { push: 0.25, hit1: 0.52, stop1: 0.12, hit2: 0.64, still: 0.76, still2: 0.88, end: 1.5 };

  // 0-250 the stage darkens, the monster cracks with light
  tl.to(c.refs.dim, { opacity: 0.45, duration: 0.25, ease: 'power1.out' }, 0);
  const cracks = [
    `M${cen.x - 4} ${cen.y - 34} l5 10 l-6 9 l7 11 l-4 12`,
    `M${cen.x + 8} ${cen.y - 20} l-10 6 l4 8 l-9 6`,
    `M${cen.x - 14} ${cen.y + 4} l9 -3 l2 8 l9 -2`,
  ];
  cracks.forEach((d, i) => {
    const g = c.svg('g', { opacity: 0 }, 'front');
    c.svg('path', { d, fill: 'none', stroke: C.gold, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.45 }, undefined, g);
    c.svg('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, undefined, g);
    tl.fromTo(g, { opacity: 0, scale: 0.7, svgOrigin: `${cen.x} ${cen.y}` }, { opacity: 1, scale: 1, duration: 0.1, ease: 'power2.out', immediateRender: false }, 0.04 + i * 0.07);
    tl.to(g, { opacity: 0, duration: 0.12 }, T.hit1 + 0.06);
  });
  glow(c, tl, 0.04, { x: cen.x, y: cen.y, rx: 40, ry: 52, tone: 'gold', peak: 0.55, dur: 0.5, from: 0.6, to: 1 });
  for (let i = 0; i < 6; i++) tl.to(mon, { x: i % 2 ? 1.6 : -1.6, duration: 0.03, ease: 'none' }, 0.06 + i * 0.03);
  tl.to(mon, { x: 0, duration: 0.02 }, 0.24);
  monStance(c, tl, 0.04, 0.2);
  // 250-520 push in, the hero gathers and dashes
  tl.to(c.refs.cam, { scale: 1.06, duration: 0.27, ease: 'power2.inOut' }, T.push);
  full(tl, c, HP.finishWind, T.push, 0.1, 'power2.out');
  faceAt(c, tl, 0.37, 'effort');
  travel(c, tl, { x: -6 }, T.push, 0.1, 'power2.out');
  tl.call(() => c.sound('swing', { dir: 'down', weight: 'huge', len: T.hit1 - 0.37 }), [], 0.37);
  legs(tl, c, HP.strideA, 0.37, 0.07, 'power1.out');
  legs(tl, c, HP.strideB, 0.44, 0.06, 'power1.inOut');
  legs(tl, c, HP.slashDown, 0.5, 0.02, 'power2.out');
  body(tl, c, HP.slashDown, 0.37, 0.15, 'power3.in');
  travel(c, tl, { x: dx, y: -4 }, 0.37, 0.15, 'power2.in');
  tl.call(() => c.burst({ x: HERO.x + 36, y: 122, count: 5, kind: 'spark', color: [C.gold, '#ffffff'], speed: [80, 170], angle: [168, 192], life: [0.12, 0.2], size: [6, 10] }), [], 0.42);
  trail(c, tl, 0.4, { pts: tipPath(c, HP.finishWind, HP.slashDown, -6, dx, 0.5), width: 9, color: '#ffffff', reveal: T.hit1 - 0.4, hold: 0.04, fade: 0.14 });
  // 520-640 impact 1, a 120 ms freeze
  monsterHit(c, tl, { ...o, monsterTo: o.monsterTo ?? 0 }, o.amount ?? 10, T.hit1);
  tl.call(() => {
    c.sound('cut', { dir: 'down', weight: 'huge' });
    c.burst({ x: mf.x, y: mf.y, count: 8, kind: 'spark', color: ['#ffffff', C.gold], speed: [90, 200], angle: [-110, 70], life: [0.2, 0.32], size: [4, 6] });
  }, [], T.hit1);
  hitStop(c, tl, T.hit1, T.stop1 * 1000);
  star(c, tl, T.hit1, { x: mf.x + 2, y: mf.y, size: 18, color: C.goldPale, dur: 0.3 });
  glow(c, tl, T.hit1, { x: cen.x, y: cen.y, rx: 48, ry: 62, tone: 'gold', peak: 0.95, dur: 0.4 });
  monHurt(c, tl, T.hit1, { big: true, stop: T.stop1, until: 1.4 });
  // 640-880 impact 2 (the heavy up cut), then stillness
  tl.call(() => c.sound('swing', { dir: 'up', weight: 'huge', len: 0.07 }), [], T.hit2 - 0.07);
  full(tl, c, HP.critUp, T.hit2 - 0.07, 0.07, 'power3.in');
  travel(c, tl, { x: dx + 8 }, T.hit2 - 0.07, 0.07, 'power2.in');
  trail(c, tl, T.hit2 - 0.07, { pts: tipPath(c, HP.slashDown, HP.critUp, dx, dx + 8, 0.5), width: 10, color: C.goldPale, edge: C.gold, reveal: 0.07, hold: 0.03, fade: 0.12 });
  tl.call(() => {
    c.sound('cut', { dir: 'up', weight: 'huge' });
    c.burst({ x: mf.x, y: mf.y, count: 16, kind: 'spark', color: [C.gold, '#ffffff', C.goldPale], speed: [120, 280], angle: [-120, 100], life: [0.25, 0.4], size: [3.5, 6], gravity: 160 });
    c.pop(String(o.amount ?? 10), monNum(c.family, c.boss), { kind: 'crit', big: true, life: 0.35 });
  }, [], T.hit2);
  ring(c, tl, T.hit2, { x: cen.x, y: cen.y, r: 10, ry: 14, to: 64, color: C.gold, dur: 0.12, width: 3 });
  shake(c, tl, T.hit2, 4, 0.1);
  monDefeat(c, tl, T.hit2, T.still2);
  // 760-880 stillness and silence: nothing moves, nothing sounds
  hitStop(c, tl, T.still, (T.still2 - T.still) * 1000);
  tl.call(() => c.sound('finish'), [], T.still2);
  // 880-1300 the monster breaks into drifting motes
  tl.call(() => {
    const colors = [c.tint, '#ffffff', C.gold];
    for (let i = 0; i < 3; i++) {
      c.burst({ x: cen.x, y: cen.y - 22 + i * 22, count: 12, kind: 'dot', color: colors, speed: [8, 36], angle: [-125, -55], life: [0.7, 1.1], size: [1.2, 2.6], gravity: -14, drag: 0.6, jitter: 18, stagger: 0.25 });
    }
    c.state.monsterGone = true;
  }, [], T.still2);
  tl.to(mon, { opacity: 0, duration: 0.3, ease: 'steps(5)' }, T.still2);
  if (c.refs.banner) {
    tl.fromTo(c.refs.banner, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.14, ease: 'back.out(2)', immediateRender: false }, T.still2 + 0.02);
    tl.to(c.refs.banner, { opacity: 0, duration: 0.12 }, T.end - 0.12);
  }
  // 950-1300 the victory pose, held; then back to the idle stance
  faceAt(c, tl, 0.95, 'happy');
  full(tl, c, HP.victory, 0.95, 0.25, 'back.out(1.5)');
  travel(c, tl, { x: 0, y: -4 }, 0.95, 0.15, 'power2.out');
  travel(c, tl, { y: 0 }, 1.1, 0.15, 'bounce.out');
  heroHome(c, tl, 1.3, 0.2, 'power2.inOut');
  // 1300-1500 the stage brightens
  tl.to(c.refs.dim, { opacity: 0, duration: 0.2, ease: 'power1.inOut' }, 1.3);
  tl.to(c.refs.cam, { scale: 1, duration: 0.2, ease: 'power2.inOut' }, 1.3);
  padTo(tl, T.end);
  return tl;
}

/* ------------------------------------------------------------------ */
/* The two flinches on their own (both are also part of the real attacks) */
/* ------------------------------------------------------------------ */

export function monHit(c: FxContext): TL {
  const tl = newTl();
  prime(c);
  const mf = monFront(c.family, c.boss);
  tl.call(() => {
    c.sound('cut', { dir: 'down', weight: 'light' });
    c.burst({ x: mf.x, y: mf.y, count: 7, kind: 'spark', color: ['#ffffff', C.gold], speed: [100, 230], angle: [-110, 70], life: [0.18, 0.3], size: [3, 5], gravity: 120 });
  }, [], 0.05);
  hitStop(c, tl, 0.05, 50);
  star(c, tl, 0.05, { x: mf.x + 2, y: mf.y, size: 10 });
  glow(c, tl, 0.05, { x: mf.x + 4, y: mf.y, rx: 22, ry: 30, tone: 'white', peak: 0.85, dur: 0.2 });
  monHurt(c, tl, 0.05, { big: false, stop: 0.05, until: 0.5 });
  padTo(tl, 0.5);
  return tl;
}

export function heroHit(c: FxContext): TL {
  const tl = newTl();
  prime(c);
  tl.call(() => {
    c.sound('hurt');
    c.burst({ x: 94, y: HERO_CHEST.y + 4, count: 6, kind: 'spark', color: [C.hurt, C.gold, '#fff'], speed: [90, 220], angle: [-200, -100], life: [0.18, 0.32], size: [3, 5], gravity: 160 });
  }, [], 0.05);
  hitStop(c, tl, 0.05, 50);
  glow(c, tl, 0.05, { x: HERO_CHEST.x + 4, y: HERO_CHEST.y, rx: 26, ry: 36, tone: 'hurt', peak: 0.9, dur: 0.22 });
  heroHurt(c, tl, 0.05, false, 0.05);
  padTo(tl, 0.5);
  return tl;
}

/* ------------------------------------------------------------------ */
/* Reduced motion: a still icon, the number and the text for 1 s       */
/* ------------------------------------------------------------------ */

function icon(c: FxContext, kind: 'cut' | 'cutGold' | 'burst' | 'ring', x: number, y: number): SVGGElement {
  const g = c.svg('g', { opacity: 0 }, 'front');
  if (kind === 'cut' || kind === 'cutGold') {
    c.svg('path', { d: 'M-14 12 L14 -12', stroke: INK, 'stroke-width': 8, 'stroke-linecap': 'round' }, undefined, g);
    c.svg('path', { d: 'M-14 12 L14 -12', stroke: kind === 'cutGold' ? C.gold : '#ffffff', 'stroke-width': 4, 'stroke-linecap': 'round' }, undefined, g);
  } else if (kind === 'burst') {
    const d = Array.from({ length: 16 }, (_, i) => {
      const r = i % 2 ? 6 : 14;
      const a = (i / 16) * Math.PI * 2;
      return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
    }).join(' ') + 'Z';
    c.svg('path', { d, fill: C.hurt, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, undefined, g);
  } else {
    c.svg('circle', { r: 13, fill: 'none', stroke: C.emberDeep, 'stroke-width': 3, 'stroke-dasharray': '5 3' }, undefined, g);
  }
  gsap.set(g, { x, y });
  return g;
}

/** reduced motion: end the charge loop and take the aura down at once (the animated paths fade it themselves) */
const spendCharge = (c: FxContext) => {
  c.endCharge();
  gsap.set(c.refs.chargeAura, { opacity: 0 });
};

export function reduced(c: FxContext, id: EffectId, o: PlayOpts): TL {
  const tl = newTl();
  prime(c);
  const mf = monFront(c.family, c.boss);
  const show = (el: Element) => {
    tl.set(el, { opacity: 1 }, 0);
    tl.set(el, { opacity: 0 }, 1);
  };
  const monsterTo = (amount: number) => {
    const to = o.monsterTo ?? Math.max(0, c.bars.value('monster') - amount);
    tl.call(() => {
      c.bars.setText('monster', to);
      c.bars.setBar('monster', to);
    }, [], 0);
    return to;
  };
  const heroTo = (v: number) => tl.call(() => {
    c.bars.setText('hero', v);
    c.bars.setBar('hero', v, true);
  }, [], 0);
  switch (id) {
    case 'heroNormal': {
      const amount = o.amount ?? 10;
      monsterTo(amount);
      show(icon(c, 'cut', mf.x + 4, mf.y));
      tl.call(() => {
        if (o.breaksCharge && c.state.charging) spendCharge(c);
        c.pop(`-${amount}`, monNum(c.family, c.boss), { kind: 'hit', still: true });
      }, [], 0);
      break;
    }
    case 'heroCrit': {
      const amount = o.amount ?? 20;
      monsterTo(amount);
      show(icon(c, 'cutGold', mf.x + 4, mf.y));
      tl.call(() => c.pop(String(amount), monNum(c.family, c.boss), { kind: 'crit', big: true, tag: 'CRITICAL!', still: true }), [], 0);
      break;
    }
    case 'enemyNormal':
    case 'enemyCrit': {
      const big = id === 'enemyCrit';
      const dmg = o.amount ?? (big ? (c.boss ? 25 : 20) : 14);
      if (!o.noDamage) heroTo(Math.max(0, c.bars.value('hero') - dmg));
      show(icon(c, 'burst', HERO_CHEST.x + 8, HERO_CHEST.y));
      tl.call(() => {
        if (big) spendCharge(c);
        if (o.noDamage) c.pop('No damage', HERO_NUM, { kind: 'block', still: true });
        else c.pop(`-${dmg}`, HERO_NUM, { kind: 'hurt', big, tag: big ? 'CRITICAL!' : undefined, still: true });
      }, [], 0);
      break;
    }
    case 'victory': {
      // no pose change: a happy face and a still glint for a second
      faceAt(c, tl, 0, 'happy');
      faceAt(c, tl, 0.95, 'normal');
      show(icon(c, 'cutGold', HERO.x + 30, HERO_CHEST.y - 30));
      break;
    }
    case 'monHit':
    case 'heroHit': {
      show(icon(c, id === 'monHit' ? 'cut' : 'burst', id === 'monHit' ? mf.x + 4 : HERO_CHEST.x + 8, id === 'monHit' ? mf.y : HERO_CHEST.y));
      break;
    }
    case 'charge': {
      const aura = c.refs.chargeAura;
      tl.set(aura, { opacity: 1, scale: 1 }, 0);
      tl.call(() => {
        c.state.charging = true;
      }, [], 0);
      break;
    }
    case 'shieldDeploy':
    case 'shieldBlock':
    case 'shieldBlockCrit': {
      const g = c.svgMarkup(c.assets.shield ?? '<svg viewBox="0 0 20 20"></svg>', 'front');
      const inner = g.querySelector('svg');
      if (inner) {
        inner.setAttribute('x', '-14');
        inner.setAttribute('y', '-14');
        inner.setAttribute('width', '28');
        inner.setAttribute('height', '28');
      }
      gsap.set(g, { x: HERO.x + 22, y: HERO_CHEST.y - 4, opacity: 0 });
      show(g);
      if (id === 'shieldDeploy') {
        tl.set(c.refs.shieldRing, { opacity: 1 }, 0);
        tl.call(() => {
          c.state.shield = true;
        }, [], 0);
      } else {
        tl.set(c.refs.shieldRing, { opacity: 0 }, 0);
        tl.call(() => {
          c.state.shield = false;
          if (id === 'shieldBlockCrit') spendCharge(c);
          c.pop('Deflected!', HERO_NUM, { kind: 'block', still: true, big: id === 'shieldBlockCrit' });
        }, [], 0);
      }
      break;
    }
    case 'potion':
    case 'ether': {
      const ether = id === 'ether';
      const part = ether ? 'mp' : 'hero';
      const before = c.bars.value(part);
      const to = Math.min(c.bars.max(part), before + (o.amount ?? (ether ? 20 : 30)));
      holdStill(c, tl, ether);
      tl.call(() => {
        c.bars.setText(part, to);
        c.bars.setBar(part, to);
        c.pop(`+${to - before}`, HERO_NUM, { kind: ether ? 'mana' : 'heal', still: true });
      }, [], 0);
      break;
    }
    case 'finish': {
      monsterTo(o.amount ?? 10);
      show(icon(c, 'cutGold', mf.x + 4, mf.y));
      tl.set(c.refs.monster, { opacity: 0.15 }, 0);
      tl.call(() => {
        c.state.monsterGone = true;
        c.pop(String(o.amount ?? 10), monNum(c.family, c.boss), { kind: 'crit', big: true, still: true });
      }, [], 0);
      if (c.refs.banner) {
        tl.set(c.refs.banner, { opacity: 1 }, 0);
        tl.set(c.refs.banner, { opacity: 0 }, 1);
      }
      break;
    }
    case 'heroKo': {
      const dmg = o.amount ?? c.bars.value('hero');
      heroTo(0);
      show(icon(c, 'burst', HERO_CHEST.x + 8, HERO_CHEST.y));
      full(tl, c, HP.knockedOut, 0, 0.001);
      tl.set(c.refs.hero, { x: -22, y: 8 }, 0);
      faceAt(c, tl, 0, 'ko');
      tl.call(() => {
        c.state.heroKo = true;
        if (o.big) spendCharge(c);
        c.pop(`-${dmg}`, HERO_NUM, { kind: 'hurt', big: !!o.big, tag: o.big ? 'CRITICAL!' : undefined, still: true });
      }, [], 0);
      break;
    }
  }
  padTo(tl, id === 'charge' ? 0.05 : 1);
  return tl;
}

/* ------------------------------------------------------------------ */

export function build(c: FxContext, id: EffectId, o: PlayOpts, reducedMotion: boolean): TL {
  if (reducedMotion) return reduced(c, id, o);
  switch (id) {
    case 'heroNormal':
      return heroNormal(c, o);
    case 'heroCrit':
      return heroCrit(c, o);
    case 'enemyNormal':
      return buildEnemy(c, { big: false, blocked: false, amount: o.amount, noDamage: o.noDamage, attack: o.attack });
    case 'enemyCrit':
      return buildEnemy(c, { big: true, blocked: false, amount: o.amount, attack: o.attack });
    case 'charge':
      return charge(c);
    case 'shieldDeploy':
      return shieldDeploy(c);
    case 'shieldBlock':
      return buildEnemy(c, { big: false, blocked: true, attack: o.attack });
    case 'shieldBlockCrit':
      return buildEnemy(c, { big: true, blocked: true, attack: o.attack });
    case 'potion':
      return drink(c, o, false);
    case 'ether':
      return drink(c, o, true);
    case 'finish':
      return finish(c, o);
    case 'heroKo':
      return buildEnemy(c, { big: !!o.big, blocked: false, ko: true, amount: o.amount, attack: o.attack });
    case 'victory':
      return victory(c);
    case 'monHit':
      return monHit(c);
    case 'heroHit':
      return heroHit(c);
  }
}

