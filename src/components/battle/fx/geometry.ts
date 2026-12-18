/**
 * Stage geometry, in the battle stage's own units (the 300x150 viewBox of BattleQuiz.tsx), taken from the jointed
 * models' rig (rig.ts): hero at translate(62 130), monster at translate(236 138), both carrying their own scale,
 * so one model unit is one stage unit. Anchors come from the rig, never from hand-tuned numbers.
 */
import { HERO_RIG, MONSTER_RIGS, type ModelRig } from '../models/rig';
import type { Family, Pt } from './types';

import { GROUND_Y, HERO, MON, RING, VIEW } from './stageConsts';

export { GROUND_Y, HERO, MON, RING, VIEW };

export const monRig = (family: Family, boss: boolean): ModelRig => MONSTER_RIGS[family][boss ? 'boss' : 'minion'];

/** a rig anchor at rest, in stage units */
export const heroAt = (name: keyof typeof HERO_RIG.anchors | string): Pt => {
  const a = HERO_RIG.anchors[name];
  return { x: HERO.x + a.at[0], y: HERO.feetY + a.at[1] };
};
export const monAt = (family: Family, boss: boolean, name: string): Pt => {
  const a = monRig(family, boss).anchors[name] ?? monRig(family, boss).anchors.hit;
  return { x: MON.x + a.at[0], y: MON.feetY + a.at[1] };
};

/** where the blade meets the monster (the rig's `front` anchor) and the body centre */
export const monFront = (family: Family, boss: boolean): Pt => monAt(family, boss, 'front');
export const monCentre = (family: Family, boss: boolean): Pt => monAt(family, boss, 'core');
export const monHit = (family: Family, boss: boolean): Pt => monAt(family, boss, 'hit');

/** where enemy blows land on the hero (chest) and the point just in front of it */
export const HERO_CHEST: Pt = heroAt('hit');
export const HERO_FRONT: Pt = { x: HERO_CHEST.x + 14, y: HERO_CHEST.y };

/** numbers: beside the hero's head, above the monster's top anchor (the golem's top sits inside its head, so lift it) */
export const HERO_NUM: Pt = { x: 112, y: 34 };
export const monNum = (family: Family, boss: boolean): Pt => {
  const t = monAt(family, boss, 'top');
  const lift = family === 'golem' ? 8 : 2;
  return { x: t.x + 4, y: Math.max(24, t.y - lift) };
};

export const TILE_R = 26;

/** hero stride: how far the hero dashes so the blade tip (about 79 units ahead of the feet in the cut pose) reaches `front` */
export const heroDash = (family: Family, boss: boolean): number => {
  const f = monFront(family, boss);
  return Math.max(30, Math.min(110, Math.round(f.x - 6 - (HERO.x + 79))));
};

/** the charge aura: an ellipse around the drawn bounds plus a margin, clamped to the stage */
export const auraSize = (family: Family, boss: boolean): { cx: number; cy: number; rx: number; ry: number } => {
  const b = monRig(family, boss).bounds;
  const cx = MON.x + (b.x0 + b.x1) / 2;
  const cy = MON.feetY + (b.y0 + b.y1) / 2;
  // the ring (with its 6 px dark edge and the 1.08 pulse) must stay inside the stage, also on the 104 px phone boss stage
  const rx = Math.min((b.x1 - b.x0) / 2 + 10, (VIEW.w - 6 - cx) / 1.08, cx - 100);
  const ry = Math.min((b.y1 - b.y0) / 2 + 10, (cy - 6) / 1.08, (VIEW.h - 4 - cy) / 1.08);
  return { cx, cy, rx: Math.round(rx), ry: Math.round(ry) };
};

/** seconds from the start to the impact, per family. The shared beat sheet is 0.26 (normal) and 0.38 (critical). */
export const IMPACT_NORMAL: Record<Family, number> = { slime: 0.26, specter: 0.26, golem: 0.3, hydra: 0.26, mimic: 0.26, drake: 0.3, imp: 0.4, wraith: 0.3 };
/** the second attacks that need a longer build-up than the family's first one (the specter's Hallucination: raise, copies, throw) */
export const IMPACT_NORMAL_2: Partial<Record<Family, number>> = { specter: 0.32 };
export const IMPACT_CRIT_2: Partial<Record<Family, number>> = { specter: 0.44 };
export const IMPACT_CRIT: Record<Family, number> = { slime: 0.38, specter: 0.38, golem: 0.42, hydra: 0.38, mimic: 0.38, drake: 0.42, imp: 0.52, wraith: 0.42 };
