import { forwardRef, memo } from 'react';
import { BattleBackdrop, PotionIcon, ShieldAura, ShieldIcon, type BackdropKind } from '../art';
import { BattleHero } from './models/BattleHero';
import { BattleMonster } from './models/BattleMonster';
import FxDefs from './fx/FxDefs';
import { HERO, MON, RING } from './fx/stageConsts';
import type { Family } from './fx/types';

/** the standing hero never changes, so React never touches its nodes while the effects move them */
const StandingHero = memo(BattleHero);

export interface BattleStageProps {
  backdrop: BackdropKind;
  family: Family;
  boss: boolean;
  /** the area colour (island.color); the monster model shades it itself */
  color: string;
  className?: string;
}

/**
 * The battle stage the effects (useBattleFx) drive: backdrop, the jointed hero and monster, the shield ring, the layers
 * for props and particles, the floating numbers and the finishing banner. Decorative and aria-hidden.
 *
 * Memoised on purpose, and its props must stay stable during a fight (do not pass a fresh object or change `color` mid-battle):
 * the effects move parts of these nodes directly (GSAP transforms, the free arm and the monster change their draw order while
 * an effect runs). React must not re-render this subtree mid-effect. Put it where it keeps its place in the tree and give
 * it a `key` per battle (a new monster means a new stage mount).
 *
 * The `data-fx` attributes are the contract with `collectRefs` in fx/refs.ts.
 */
function BattleStageImpl({ backdrop, family, boss, color, className }: BattleStageProps, ref: React.ForwardedRef<HTMLDivElement>) {
  const variant = `${family}-${boss ? 'boss' : 'minion'}`;
  return (
    <div ref={ref} className={`jr-battle-stage battle-stage${className ? ` ${className}` : ''}`} data-fx="stage" aria-hidden="true">
      <div className="gx-cam" data-fx="cam">
        <div className="gx-shake" data-fx="shake">
          <BattleBackdrop kind={backdrop} />
          <div className="gx-dim" data-fx="dim" />
          <svg className="battle-svg" viewBox="0 0 300 150" preserveAspectRatio="xMidYMax meet" data-fx="svg">
            <FxDefs />
            <g data-fx="back" />
            <g data-fx="monster">
              <g data-fx="charge-aura" opacity="0" />
              <g key={variant} data-variant={variant} transform={`translate(${MON.x} ${MON.feetY})`}>
                <g data-actor="monster">
                  <BattleMonster family={family} color={color} boss={boss} />
                </g>
              </g>
            </g>
            <g data-fx="hero">
              <g data-fx="hero-stand" transform={`translate(${HERO.x} ${HERO.feetY})`}>
                <g data-actor="hero">
                  <StandingHero pose="idle" />
                </g>
              </g>
              <g data-fx="hero-ko" display="none" />
            </g>
            <g data-fx="shield-ring" opacity="0">
              <ShieldAura x={RING.x} y={RING.y} r={RING.r} />
            </g>
            <g data-fx="front" />
          </svg>
        </div>
        <canvas className="gx-canvas" data-fx="canvas" aria-hidden="true" />
        <div className="gx-numbers" data-fx="numbers" aria-hidden="true" />
        <span className="finish-banner gx-banner" data-fx="banner" aria-hidden="true">
          Finishing blow!
        </span>
      </div>
      {/* never shown: the intro copies its two portraits from here, and the effects copy the flask and shield icons */}
      <svg className="gx-art-src" aria-hidden="true" focusable="false">
        <g data-fx="art-hero">
          <BattleHero pose="guard" />
        </g>
        <g data-fx="art-monster">
          <BattleMonster family={family} color={color} boss={boss} />
        </g>
        <g data-fx="asset-potion">
          <PotionIcon size={26} />
        </g>
        <g data-fx="asset-ether">
          <PotionIcon size={26} tone="ether" />
        </g>
        <g data-fx="asset-shield">
          <ShieldIcon size={26} />
        </g>
      </svg>
    </div>
  );
}

export const BattleStage = memo(forwardRef(BattleStageImpl));
export default BattleStage;
