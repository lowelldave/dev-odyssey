/**
 * The lazily loaded battle engine: GSAP, the effect timelines, the particle layer, the intro and the models' rig tables.
 * Nothing in the main bundle imports this file except through `import('./engine')` in useBattleFx.ts, so the map and the
 * lessons never download it. It is loaded when a battle (or the prep panel) asks for `preloadBattleFx()`.
 */
import { BattleFx } from './controller';
import { collectRefs } from './refs';
import { createParticleLayer } from './particles';
import { playIntro, INTRO_MS, INTRO_REDUCED_MS, type IntroArt, type IntroHandle } from './intro';
import { HERO_POSE_BOUNDS, MONSTER_RIGS } from '../models/rig';
import type { Family } from './types';

export { BattleFx, collectRefs, createParticleLayer, playIntro, INTRO_MS, INTRO_REDUCED_MS };
export type { IntroHandle };

type Box = { x0: number; y0: number; x1: number; y1: number };
const box = (b: Box) => `${b.x0 - 6} ${b.y0 - 6} ${b.x1 - b.x0 + 12} ${b.y1 - b.y0 + 12}`;

/**
 * The intro's portraits: the hero in its guard stance (cropped at the waist so the face is big) and the monster at rest.
 * They are copied from the hidden templates BattleStage renders (`data-fx="art-hero"` / `art-monster`), so the intro always
 * shows exactly the models the battle uses.
 */
export function introArt(stage: HTMLElement, family: Family, boss: boolean): { hero: IntroArt; enemy: IntroArt } {
  const html = (name: string) => stage.querySelector(`[data-fx="${name}"]`)?.innerHTML ?? '';
  const hb = HERO_POSE_BOUNDS.guard;
  const heroBox = { ...hb, y1: hb.y0 + (hb.y1 - hb.y0) * 0.72 };
  const mb = MONSTER_RIGS[family][boss ? 'boss' : 'minion'].bounds;
  return {
    hero: { svg: `<svg viewBox="${box(heroBox)}" preserveAspectRatio="xMidYMax meet">${html('art-hero')}</svg>` },
    enemy: { svg: `<svg viewBox="${box(mb)}" preserveAspectRatio="xMidYMax meet">${html('art-monster')}</svg>` },
  };
}
