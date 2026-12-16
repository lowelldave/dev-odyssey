import { BattleMonster } from './models/BattleMonster';
import type { Family } from './fx/types';

/**
 * A battle monster drawn small, for the prep panel and the Bestiary. The viewBox is fixed per rank (the largest monster of
 * each rank fits it) so the rig tables stay out of the main bundle; the container keeps a 3:2 ratio.
 */
export default function MonsterPortrait({ family, color, boss, label }: { family: Family; color: string; boss: boolean; label?: string }) {
  return (
    <svg
      viewBox={boss ? '-105 -128 210 140' : '-88 -105 172 115'}
      className="monster-preview"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <BattleMonster family={family} color={color} boss={boss} />
    </svg>
  );
}
