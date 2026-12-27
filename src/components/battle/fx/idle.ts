/**
 * Idle motion: each character breathes and sways between effects. Subtle, cheap (about 20 tweens per character,
 * transform only) and stopped when the tab is hidden or an effect starts. Every tween starts and ends at the part's rest
 * angle, so stopping at any moment and restoring rest is invisible.
 *
 * Entry: [part, amplitude in degrees, period in seconds, phase 0..1, kind]. kind 'y' / 'x' moves the joint in units,
 * 'sx' scales the part (breathing), the default rotates it.
 */
import { gsap } from 'gsap';
import type { HeroCondition } from '../../../lib/battle';
import type { Actor, Rot } from './rigs';
import type { Family, TL } from './types';

type Entry = [part: string, amp: number, period: number, phase?: number, kind?: 'rot' | 'y' | 'x' | 'sq'];

const HERO: Entry[] = [
  ['pelvis', 0.9, 2.3, 0, 'y'],
  ['torso', 1.1, 2.3, 0.05],
  ['head', -1.2, 2.3, 0.15],
  ['upperArmL', 1.6, 2.3, 0.1],
  ['lowerArmR', 1.4, 2.3, 0.1],
  ['cape', 2.4, 1.9, 0.2],
  ['capeTail', 5, 1.9, 0.35],
  ['hairTuft', 5, 1.3, 0],
  ['hairLock', 4, 1.6, 0.3],
];

const FAMILY: Record<Family, Entry[]> = {
  slime: [['body', 0.04, 1.3, 0, 'sq'], ['dropA', 9, 1.7, 0], ['dropB', -9, 1.4, 0.3], ['dropC', 10, 1.9, 0.6], ['pseudopod', 6, 1.6, 0.2], ['face', 2, 1.3, 0.1], ['core', 5, 1.5, 0.5]],
  specter: [['body', 3, 2.4, 0, 'y'], ['tail1', 7, 1.8, 0], ['tail2', 9, 1.8, 0.25], ['tail3', 11, 1.8, 0.5], ['armFU', 5, 2.1, 0.1], ['armNU', -5, 2.1, 0.4], ['hood', 2.5, 2.4, 0.2]],
  golem: [['torso', 1.2, 2.8, 0], ['head', -2, 2.8, 0.2], ['armFU', 2, 2.8, 0.1], ['armNU', -2, 2.8, 0.3], ['armFL', 2.5, 2.8, 0.2], ['armNL', -2.5, 2.8, 0.4]],
  hydra: [['neck1a', 8, 2.1, 0], ['neck1b', 6, 2.1, 0.2], ['head1', 7, 2.1, 0.35], ['neck2a', -8, 2.7, 0.3], ['neck2b', -6, 2.7, 0.5], ['head2', -7, 2.7, 0.1], ['neck3a', 7, 1.9, 0.6], ['neck3b', 6, 1.9, 0.8], ['head3', 6, 1.9, 0.2], ['jaw1', 5, 1.4, 0.1], ['jaw2', 5, 1.8, 0.5], ['jaw3', 5, 1.6, 0.9], ['tail1', 6, 2.2, 0], ['tail2', 8, 2.2, 0.3], ['body', 0.8, 2.4, 0.1]],
  mimic: [['lid', 3, 1.5, 0], ['tongue', 8, 1.2, 0.2], ['body', 0.04, 2.0, 0.1, 'sq']],
  drake: [['wingF', 8, 1.8, 0], ['wingFTip', 10, 1.8, 0.2], ['wingN', 8, 1.8, 0.05], ['wingNTip', 10, 1.8, 0.25], ['tail1', 5, 2.2, 0], ['tail2', 7, 2.2, 0.2], ['tail3', 8, 2.2, 0.4], ['tail4', 9, 2.2, 0.6], ['neckA', 3, 2.6, 0.1], ['head', -3, 2.6, 0.3], ['body', 1.2, 1.8, 0.1, 'y']],
  imp: [['torso', 1.8, 1.6, 0], ['head', -3, 1.6, 0.2], ['tail1', 8, 1.4, 0], ['tail2', 12, 1.4, 0.3], ['wingF', 6, 1.1, 0], ['wingN', 6, 1.1, 0.2], ['armNU', 3, 1.6, 0.4], ['fork', 2, 1.6, 0.5]],
  wraith: [['body', 2.4, 2.4, 0, 'y'], ['hood', 2.5, 2.4, 0.2], ['chain', 11, 1.6, 0], ['lantern', 9, 1.6, 0.25], ['stripA', 8, 1.9, 0], ['stripB', -9, 1.9, 0.3], ['stripC', 8, 1.9, 0.6], ['armFU', 3, 2.4, 0.2]],
};

/** what each condition adds to the hero's rest pose: he sags and the sword sinks. Upper body only, so the feet stay planted. */
const SAG: Record<HeroCondition, Rot> = {
  0: {},
  1: {},
  2: { torso: 4, head: 4, upperArmR: 7, lowerArmR: 10, upperArmL: -4 },
  3: { torso: 10, head: 7, upperArmR: 14, lowerArmR: 20, sword: 6, upperArmL: -12, lowerArmL: -8, cape: -6, capeTail: -8 },
};
/** and how he breathes: [depth, seconds] as shares of the calm idle */
const BREATH: Record<HeroCondition, [number, number]> = { 0: [1, 1], 1: [1, 1], 2: [1.4, 0.8], 3: [2.1, 0.55] };

/** the hero's rest angles in this condition */
export const heroRest = (a: Actor, cond: HeroCondition): Rot => Object.fromEntries(Object.entries(a.rest).map(([n, v]) => [n, v + (SAG[cond][n] ?? 0)]));

/** `rest`: the angles to sway around when they are not the model's own; `cond`: the hero's condition */
export function buildIdle(a: Actor, who: 'hero' | Family, rest: Rot = a.rest, cond: HeroCondition = 0): TL {
  const [depth, pace] = BREATH[cond];
  const list = who === 'hero' ? HERO : FAMILY[who];
  const tl = gsap.timeline();
  for (const [part, amp0, period0, phase = 0, kind = 'rot'] of list) {
    const breath = cond > 0 && /^(pelvis|torso|head|upperArm|lowerArm)/.test(part);
    const amp = breath ? amp0 * depth : amp0;
    const period = breath ? period0 * pace : period0;
    const el = a.parts.get(part);
    if (!el) continue;
    const vars: gsap.TweenVars = { duration: period / 2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: phase * period, };
    if (kind === 'y') vars.y = -Math.abs(amp);
    else if (kind === 'x') vars.x = amp;
    else if (kind === 'sq') {
      vars.scaleX = 1 + amp;
      vars.scaleY = 1 - amp;
    } else vars.rotation = (rest[part] ?? 0) + amp;
    tl.to(el, vars, 0);
  }
  return tl;
}
