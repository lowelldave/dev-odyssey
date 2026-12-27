import { BattleHero } from '../battle/models/BattleHero';
import { HeroCondition } from './HeroCondition';

/**
 * The hero knocked out: the battle model in its fallen pose (head to the RIGHT, sword flung ahead), drawn small.
 * Drawn around ground point (0,0), body resting on y = 0. Local box: x -27..27, y -21..1.
 */
export function HeroDefeated({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`} className="hero-ko" aria-label="Defeated">
      {/* flat ground shadow */}
      <ellipse cx="0" cy="1.5" rx="25" ry="3" fill="rgba(0,0,0,0.26)" />
      <ellipse cx="0" cy="1.5" rx="13" ry="1.8" fill="rgba(0,0,0,0.2)" />
      {/* dust puff (fades out, motion only) */}
      <g className="jr-ko-dust" fill="#e8dcc4">
        <circle cx="-24" cy="-2" r="2.2" opacity="0.7" />
        <circle cx="-21" cy="-5" r="1.6" opacity="0.55" />
        <circle cx="24" cy="-1.5" r="1.6" opacity="0.5" />
      </g>
      <g className="jr-ko-breathe">
        <g transform="translate(-14.4 0) scale(0.3)" data-hp={3}>
          <BattleHero pose="knockedOut" shadow={false} />
        </g>
      </g>
      {/* dizzy stars above the head */}
      <g className="jr-ko-stars" fill="#ffd34d" transform="translate(-12 -4)">
        <path d="M13,-19 l1,2.2 2.3,.3 -1.7,1.5 .5,2.3 -2.1,-1.2 -2.1,1.2 .5,-2.3 -1.7,-1.5 2.3,-.3z" transform="translate(3 -7) scale(0.7)" />
        <circle cx="21" cy="-18" r="1.2" />
        <circle cx="8" cy="-17.5" r="1" />
      </g>
    </g>
  );
}

/** Standalone wrapper for the defeat modal. `standing`: beaten, but still on his feet (the enemy got away). */
export function HeroDefeatedArt({ size = 120, standing = false }: { size?: number; standing?: boolean }) {
  if (standing) {
    return (
      <svg width={size} height={size * (36 / 56)} viewBox="-28 -34 56 36" role="img" aria-label="The hero, worn out" style={{ overflow: 'visible' }}>
        <ellipse cx="0" cy="0.5" rx="15" ry="2.2" fill="rgba(0,0,0,0.26)" />
        <g transform="scale(0.3)">
          <HeroCondition>
            <BattleHero pose="hit" shadow={false} />
          </HeroCondition>
        </g>
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size * (28 / 56)}
      viewBox="-28 -24 56 28"
      role="img"
      aria-label="The hero lies defeated"
      style={{ overflow: 'visible' }}
    >
      <HeroDefeated x={0} y={0} />
    </svg>
  );
}
