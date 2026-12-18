import { ISLAND_MAP } from '../data';
import { useStore } from '../store';
import type { Island } from '../types';
import { type Completed, isIslandComplete, islandState } from './game';
import { sfx } from './sound';

const unclearedBefore = (c: Completed, island: Island): Island[] => island.requires.map((id) => ISLAND_MAP[id]).filter((i) => i && !isIslandComplete(c, i));

/** The nearest area the player can enter now on the way to a sealed one. */
function firstOpenBefore(c: Completed, island: Island): Island | undefined {
  const queue = unclearedBefore(c, island);
  for (const i of queue) {
    if (islandState(c, i) !== 'locked') return i;
    for (const before of unclearedBefore(c, i)) if (!queue.includes(before)) queue.push(before);
  }
  return undefined;
}

/** What to clear before a sealed area opens, or null when the player may enter it. */
export function sealedNotice(c: Completed, island: Island): string | null {
  if (islandState(c, island) !== 'locked') return null;
  const missing = unclearedBefore(c, island);
  const names = missing.map((i) => i.name);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  // when everything on that list is sealed too, also say where to begin
  const start = missing.every((i) => islandState(c, i) === 'locked') ? firstOpenBefore(c, island) : undefined;
  return `🔒 This area is sealed. Complete ${list} to unlock it.${start ? ` Start with ${start.name}.` : ''}`;
}

/** Ask before opening an area: true when it is open; otherwise says what to clear first and returns false. */
export function mayEnter(island: Island): boolean {
  const { completed, showToast } = useStore.getState();
  const notice = sealedNotice(completed, island);
  if (!notice) return true;
  sfx('error');
  showToast(notice);
  return false;
}
