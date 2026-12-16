/**
 * Finds the stage parts BattleStage renders, by their data-fx attribute.
 */
import type { StageRefs } from './types';

export function collectRefs(root: HTMLElement): StageRefs {
  const q = <T extends Element>(name: string): T => {
    const el = root.querySelector<T>(`[data-fx="${name}"]`);
    if (!el) throw new Error(`stage part missing: ${name}`);
    return el;
  };
  const hero = q<SVGGElement>('hero');
  const monster = q<SVGGElement>('monster');
  return {
    stage: root,
    cam: q<HTMLElement>('cam'),
    shake: q<HTMLElement>('shake'),
    dim: q<HTMLElement>('dim'),
    svg: q<SVGSVGElement>('svg'),
    hero,
    heroKo: q<SVGGElement>('hero-ko'),
    heroStand: q<SVGGElement>('hero-stand'),
    monster,
    shieldRing: q<SVGGElement>('shield-ring'),
    chargeAura: q<SVGGElement>('charge-aura'),
    back: q<SVGGElement>('back'),
    front: q<SVGGElement>('front'),
    numbers: q<HTMLElement>('numbers'),
    banner: root.querySelector<HTMLElement>('[data-fx="banner"]'),
    canvas: root.querySelector<HTMLCanvasElement>('[data-fx="canvas"]'),
  };
}
