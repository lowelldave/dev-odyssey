/**
 * Runtime for the jointed models (../models): binds an actor to its rig and moves its parts.
 *
 * A part is <g data-slot=NAME transform="translate(joint)"><g data-part=NAME>...</g></g>. We rotate the inner group
 * about its own origin (the joint) with GSAP `rotation` + `svgOrigin: '0 0'`. Angles are absolute degrees. An offset
 * of the joint (the hero's pelvis drop) is the inner group's x/y.
 */
import { gsap } from 'gsap';
import type { ModelRig } from '../models/rig';
import { HERO_POSES } from '../models/poses';
import type { TL } from './types';

export type Rot = Record<string, number>;
export interface PoseSpec {
  rot?: Rot;
  pos?: Record<string, [number, number]>;
  scl?: Record<string, [number, number]>;
}

export interface Actor {
  /** the wrapper group the effects translate (stage units) */
  wrap: Element;
  /** the model's own group (holds the parts and the [data-face] expressions) */
  root: Element;
  rig: ModelRig;
  parts: Map<string, SVGGElement>;
  rest: Rot;
  /** per-part rest offset of the joint (the hero's pelvis drop is part of its rest pose) */
  restPos: Record<string, [number, number]>;
}

const ORIGIN = '0 0';

/** find every part of a model inside `root` */
export function bindActor(wrap: Element, root: Element, rig: ModelRig, restPos: Actor['restPos'] = {}): Actor {
  const parts = new Map<string, SVGGElement>();
  const rest: Rot = {};
  for (const name of Object.keys(rig.parts)) {
    const el = root.querySelector<SVGGElement>(`[data-part="${name}"]`);
    if (!el) continue;
    // tell GSAP the joint is the pivot BEFORE it first parses the part's own rotate(): otherwise it assumes the box centre
    // and invents compensating offsets that would drag the part off its joint
    el.setAttribute('data-svg-origin', ORIGIN);
    gsap.set(el, { svgOrigin: ORIGIN, x: 0, y: 0, rotation: rig.parts[name].rest });
    parts.set(name, el);
    rest[name] = rig.parts[name].rest;
  }
  return { wrap, root, rig, parts, rest, restPos };
}

/** the hero's rest offsets (the idle pose's pelvis drop) */
export const HERO_REST_POS = (HERO_POSES.idle.pos ?? {}) as Actor['restPos'];

/**
 * The hero's free (far) arm is drawn behind the body. While drinking it has to pass in front of the face, so its slot is moved
 * to just below the sword arm and put back afterwards. restoreActor always puts it back, so a cut or reset cannot leave it there.
 */
export function freeArmInFront(a: Actor, front: boolean): void {
  const arm = a.parts.get('upperArmL')?.parentElement;
  const torso = arm?.parentElement;
  const before = front ? a.parts.get('upperArmR')?.parentElement : a.parts.get('cape')?.parentElement?.nextElementSibling;
  if (!arm || !torso || !before || before === arm || arm.nextElementSibling === before) return;
  torso.insertBefore(arm, before);
}

/**
 * Put one part on its joint at an angle with GSAP's cache wiped. GSAP keeps a per-element cache (origin + xOffset/yOffset) and, for
 * a rotated SVG part, re-derives a compensating offset every time the origin is re-applied. Re-setting x:0 y:0 svgOrigin on a
 * part that was last rotated by a pose (knockedOut: pelvis 82 deg) therefore left a leftover translation that grew with every
 * restore. Clearing the cache and the stale origin attribute first makes the restore start from a clean, known state.
 */
function seedPart(el: SVGGElement, rotation: number): void {
  gsap.set(el, { clearProps: 'transform' });
  el.removeAttribute('transform');
  el.setAttribute('data-svg-origin', ORIGIN);
  gsap.set(el, { svgOrigin: ORIGIN, x: 0, y: 0, scaleX: 1, scaleY: 1, rotation });
}

/** put every part at its rest angle, immediately (no tween) */
export function restoreActor(a: Actor): void {
  freeArmInFront(a, false);
  for (const [name, el] of a.parts) {
    gsap.killTweensOf(el);
    seedPart(el, a.rest[name]);
    (el as unknown as SVGElement).style.removeProperty('display');
  }
  setActorFace(a, 'normal');
}

/** show one expression of a model (hero: normal, hurt, ko, happy, closed, effort; monsters: normal, hurt) */
export function setActorFace(a: Actor, face: string): void {
  a.root.querySelectorAll('[data-face]').forEach((f) => {
    if (f.getAttribute('data-face') === face) f.removeAttribute('display');
    else f.setAttribute('display', 'none');
  });
}

/** the expression currently shown ('' if the model has none) */
export function actorFace(a: Actor): string {
  const on = [...a.root.querySelectorAll('[data-face]')].find((f) => f.getAttribute('display') !== 'none');
  return on?.getAttribute('data-face') ?? '';
}

/** every part's current angle, for tests */
export function angles(a: Actor): Rot {
  const out: Rot = {};
  for (const [name, el] of a.parts) out[name] = Number(Number(gsap.getProperty(el, 'rotation')).toFixed(2));
  return out;
}

export type Ease = string;

/**
 * Tween the listed parts to the given angles (absolute) starting at `at`, over `dur`. Parts that are not listed keep
 * their value. `pos` moves joints (relative to the rest offset), `scl` scales a part about its joint.
 */
export function poseTo(tl: TL, a: Actor, pose: PoseSpec, at: number, dur: number, ease: Ease = 'power2.inOut'): void {
  const touched = new Set<string>();
  const add = (name: string, vars: gsap.TweenVars) => {
    const el = a.parts.get(name);
    if (!el) return;
    touched.add(name);
    tl.to(el, { ...vars, duration: dur, ease }, at);
  };
  for (const [n, v] of Object.entries(pose.rot ?? {})) add(n, { rotation: v });
  for (const [n, p] of Object.entries(pose.pos ?? {})) {
    const r = a.restPos[n] ?? [0, 0];
    const el = a.parts.get(n);
    if (el) tl.to(el, { x: p[0] - r[0], y: p[1] - r[1], duration: dur, ease }, at);
  }
  for (const [n, s] of Object.entries(pose.scl ?? {})) {
    const el = a.parts.get(n);
    if (el) tl.to(el, { scaleX: s[0], scaleY: s[1], duration: dur, ease }, at);
  }
}

/** a pose written as deltas from rest: `delta(a, { armNU: 40 })` -> absolute angles */
export function delta(a: Actor, d: Rot): Rot {
  const out: Rot = {};
  for (const [n, v] of Object.entries(d)) out[n] = (a.rest[n] ?? 0) + v;
  return out;
}

/** the rest pose of an actor as a PoseSpec (angles, no offsets) */
export function restPose(a: Actor): PoseSpec {
  return { rot: { ...a.rest }, pos: Object.fromEntries(Object.keys(a.restPos).map((k) => [k, a.restPos[k]])), scl: {} };
}

/** swap left and right legs of a pose: the other half of a stride */
export function mirrorLegs(p: Rot): Rot {
  const o = { ...p };
  for (const k of ['thigh', 'shin', 'foot']) {
    const l = p[`${k}L`];
    const r = p[`${k}R`];
    if (l !== undefined) o[`${k}R`] = l;
    if (r !== undefined) o[`${k}L`] = r;
  }
  return o;
}

/** make a tweenable "return everything to rest" for every part touched by a list of poses (a final keyframe) */
export function restTo(tl: TL, a: Actor, at: number, dur: number, ease: Ease = 'power2.inOut'): void {
  const rot: Rot = { ...a.rest };
  const pos: Record<string, [number, number]> = {};
  for (const k of Object.keys(a.restPos)) pos[k] = a.restPos[k];
  // scale and offsets of every part go back too
  for (const [n, el] of a.parts) tl.to(el, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: rot[n], duration: dur, ease }, at);
  void pos;
}

/**
 * Where an anchor of the model would be (stage units) if the given absolute angles were applied. The pose is applied
 * and then undone immediately, so nothing is drawn. Without SVG matrices (a test DOM) it falls back to the rest position.
 */
export function probe(a: Actor, rot: Rot, anchor: string, fallback: { x: number; y: number }): { x: number; y: number } {
  const def = a.rig.anchors[anchor];
  const el = def ? a.parts.get(def.part) : undefined;
  if (!def || !el || typeof (el as SVGGraphicsElement).getScreenCTM !== 'function') return fallback;
  const saved: Array<[SVGGElement, number]> = [];
  for (const [n, v] of Object.entries(rot)) {
    const p = a.parts.get(n);
    if (!p) continue;
    saved.push([p, Number(gsap.getProperty(p, 'rotation'))]);
    gsap.set(p, { rotation: v });
  }
  let out = fallback;
  try {
    const m = toStage(el as SVGGraphicsElement);
    if (m) out = { x: m.a * def.x + m.c * def.y + m.e, y: m.b * def.x + m.d * def.y + m.f };
  } catch {
    /* keep the fallback */
  }
  for (const [p, v] of saved) gsap.set(p, { rotation: v });
  return out;
}

/** a copy of a part's drawing as a free prop: its anchor sits at the prop's origin, drawn as it is now */
export function clonePart(a: Actor, part: string, anchor: string, outer: SVGGElement, fallback: { x: number; y: number }): { x: number; y: number } {
  const el = a.parts.get(part);
  const def = a.rig.anchors[anchor];
  const NS = 'http://www.w3.org/2000/svg';
  const inner = document.createElementNS(NS, 'g');
  outer.appendChild(inner);
  let at = fallback;
  if (el && def && typeof (el as SVGGraphicsElement).getScreenCTM === 'function') {
    const m = toStage(el as SVGGraphicsElement);
    if (m) {
      at = { x: m.a * def.x + m.c * def.y + m.e, y: m.b * def.x + m.d * def.y + m.f };
      inner.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e - at.x} ${m.f - at.y})`);
    }
  }
  if (el) inner.appendChild(el.cloneNode(true));
  gsap.set(outer, { x: at.x, y: at.y, opacity: 0 });
  return at;
}

/** the absolute angle of a part under a pose: the sum of its own and every ancestor's angle (unlisted parts at rest) */
export function chainAngle(a: Actor, rot: Rot, part: string): number {
  let sum = 0;
  let n: string | null = part;
  while (n) {
    sum += rot[n] ?? a.rest[n] ?? 0;
    n = a.rig.parts[n]?.parent ?? null;
  }
  return sum;
}

/** where a point of a part would be (stage units) under the given angles, without drawing it. Null without SVG matrices. */
export function pointInPose(a: Actor, rot: Rot, part: string, local: { x: number; y: number }): { x: number; y: number; m: DOMMatrix } | null {
  const el = a.parts.get(part);
  if (!el || typeof (el as SVGGraphicsElement).getScreenCTM !== 'function') return null;
  const saved: Array<[SVGGElement, number]> = [];
  for (const [n, v] of Object.entries(rot)) {
    const p = a.parts.get(n);
    if (!p) continue;
    saved.push([p, Number(gsap.getProperty(p, 'rotation'))]);
    gsap.set(p, { rotation: v });
  }
  let out: { x: number; y: number; m: DOMMatrix } | null = null;
  try {
    const m = toStage(el as SVGGraphicsElement);
    if (m) out = { x: m.a * local.x + m.c * local.y + m.e, y: m.b * local.x + m.d * local.y + m.f, m };
  } catch {
    out = null;
  }
  for (const [p, v] of saved) gsap.set(p, { rotation: v });
  return out;
}

/**
 * Two-joint reach: the two angles of a limb (e.g. upperArmL, lowerArmL) that put a point of the limb's last part on a stage
 * target, found by damped least squares on the rig's own joints and limits. Starts from the angles in `rot` (the designer's
 * pose), so the result stays close to it. Without SVG matrices it returns the start angles.
 */
export function reachWith(a: Actor, rot: Rot, upper: string, lower: string, end: string, local: { x: number; y: number }, target: { x: number; y: number }): { upper: number; lower: number } {
  const lim = (n: string, v: number) => Math.max(a.rig.parts[n]?.min ?? -180, Math.min(a.rig.parts[n]?.max ?? 180, v));
  let u = rot[upper] ?? a.rest[upper] ?? 0;
  let l = rot[lower] ?? a.rest[lower] ?? 0;
  const at = (uu: number, ll: number) => pointInPose(a, { ...rot, [upper]: uu, [lower]: ll }, end, local);
  if (!at(u, l)) return { upper: u, lower: l };
  const h = 0.5;
  for (let i = 0; i < 24; i++) {
    const p = at(u, l);
    if (!p) break;
    const ex = target.x - p.x;
    const ey = target.y - p.y;
    if (Math.hypot(ex, ey) < 0.15) break;
    const pu = at(u + h, l);
    const pl = at(u, l + h);
    if (!pu || !pl) break;
    const j11 = (pu.x - p.x) / h, j21 = (pu.y - p.y) / h, j12 = (pl.x - p.x) / h, j22 = (pl.y - p.y) / h;
    const lam = 0.5;
    // (J^T J + lam I) d = J^T e
    const a11 = j11 * j11 + j21 * j21 + lam, a12 = j11 * j12 + j21 * j22, a22 = j12 * j12 + j22 * j22 + lam;
    const b1 = j11 * ex + j21 * ey, b2 = j12 * ex + j22 * ey;
    const det = a11 * a22 - a12 * a12 || 1;
    u = lim(upper, u + (a22 * b1 - a12 * b2) / det);
    l = lim(lower, l + (-a12 * b1 + a11 * b2) / det);
  }
  return { upper: u, lower: l };
}

/** element space -> stage units (the root svg's viewBox space), whatever the CSS size of the stage is */
function toStage(el: SVGGraphicsElement): DOMMatrix | null {
  const root = el.ownerSVGElement;
  const a = el.getScreenCTM();
  const b = root?.getScreenCTM();
  return a && b ? b.inverse().multiply(a) : null;
}
