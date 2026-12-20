import type { Landmark } from '../Overworld';
import camp from '../../assets/backdrops/camp.webp';
import castle from '../../assets/backdrops/castle.webp';
import cave from '../../assets/backdrops/cave.webp';
import dungeon from '../../assets/backdrops/dungeon.webp';
import forge from '../../assets/backdrops/forge.webp';
import peak from '../../assets/backdrops/peak.webp';
import shrine from '../../assets/backdrops/shrine.webp';
import tower from '../../assets/backdrops/tower.webp';
import town from '../../assets/backdrops/town.webp';
import village from '../../assets/backdrops/village.webp';

/** the painted place behind a battle: one picture per landmark kind (1440 px wide, the ground in the lower 45%) */
const PICTURES: Record<Landmark, string> = { camp, castle, cave, dungeon, forge, peak, shrine, tower, town, village };

/** fetch an area's picture before its battle starts */
export function preloadBackdrop(place: Landmark) {
  new Image().src = PICTURES[place];
}

/** The area's own place; for a boss the same place, dark and ember-lit. The plain colours behind it show until it has loaded. */
export function Backdrop({ place, boss }: { place: Landmark; boss: boolean }) {
  return (
    <div className={`battle-place${boss ? ' is-boss' : ''}`}>
      <div style={{ backgroundImage: `url(${PICTURES[place]})` }} />
    </div>
  );
}
