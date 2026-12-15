import type { ItemId } from '../lib/game';
import { PotionIcon, ShieldIcon, TentIcon } from './art';

/** The shop sprite for an item, at any size. Decorative: the item name is always written next to it. */
export default function ItemIcon({ id, size = 20 }: { id: ItemId; size?: number }) {
  switch (id) {
    case 'potion':
      return <PotionIcon size={size} />;
    case 'ether':
      return <PotionIcon size={size} tone="ether" />;
    case 'shield':
      return <ShieldIcon size={size} />;
    case 'tent':
      return <TentIcon size={size} />;
  }
}
