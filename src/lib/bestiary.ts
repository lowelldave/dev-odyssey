import { ISLANDS } from '../data';
import { type Family, monstersOf } from '../data/monsters';
import type { Island } from '../types';
import { type Completed, isIslandUnlocked, questKey } from './game';

export type Rank = 'minion' | 'boss';
export const defeatKey = (islandId: string, rank: Rank) => `${islandId}:${rank}`;

/** Defeats implied by history: cleared quests are a floor, passed attempts and submissions can raise it. */
export function deriveDefeats(
  completed: Completed,
  quizAttempts: { key: string; passed: boolean }[],
  submissions: { key: string; passed: boolean }[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const island of ISLANDS) {
    const normal = new Set(island.quests.filter((q) => !q.boss).map((q) => questKey(island.id, q.id)));
    const bossKeys = new Set(island.quests.filter((q) => q.boss).map((q) => questKey(island.id, q.id)));
    const cleared = [...normal].filter((k) => completed[k]).length;
    const passedQuizzes = quizAttempts.filter((a) => a.passed && normal.has(a.key)).length;
    const minion = Math.max(cleared, passedQuizzes);
    const bossCleared = [...bossKeys].some((k) => completed[k]) ? 1 : 0;
    // a boss is beaten by a passed project review or a passed quiz battle
    const bossPassed = [...submissions, ...quizAttempts].filter((a) => a.passed && bossKeys.has(a.key)).length;
    const boss = Math.max(bossCleared, bossPassed);
    if (minion > 0) out[defeatKey(island.id, 'minion')] = minion;
    if (boss > 0) out[defeatKey(island.id, 'boss')] = boss;
  }
  return out;
}

const KNOWN = new Set(ISLANDS.map((i) => i.id));

export function parseDefeats(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out;
  for (const [k, n] of Object.entries(v)) {
    const m = /^([\w-]+):(minion|boss)$/.exec(k);
    if (m && KNOWN.has(m[1]) && typeof n === 'number' && Number.isFinite(n) && n >= 0) out[k] = Math.floor(n);
  }
  return out;
}

export const FAMILY_LABEL: Record<Family, string> = {
  slime: 'Slime',
  specter: 'Specter',
  golem: 'Golem',
  hydra: 'Hydra',
  mimic: 'Mimic',
  drake: 'Drake',
  imp: 'Imp',
  wraith: 'Wraith',
};

export const FAMILY_LORE: Record<Family, { minion: string; boss: string }> = {
  slime: { minion: 'Oozes into every gap in your code and slows everything it touches.', boss: 'A towering mass of sludge that swallows whole projects.' },
  specter: { minion: 'A faint shape that haunts the places nobody checks.', boss: 'An old ghost that rewrites reality behind your back.' },
  golem: { minion: 'Slow and heavy, built from chunks of rigid habit.', boss: 'A colossus of stone that crushes anything that will not bend.' },
  hydra: { minion: 'Cut off one problem and two more grow back.', boss: 'Many heads, one nest: every fix spawns a new fault.' },
  mimic: { minion: 'Looks like a working feature until you open it.', boss: 'A treasure that is a trap, and a trap that passes every check.' },
  drake: { minion: 'A small wyrm that breathes sparks at anything slow.', boss: 'A storm-winged beast that turns small delays into outages.' },
  imp: { minion: 'A mischievous pest that breaks things for fun.', boss: 'The ringleader of a whole gang of tiny troubles.' },
  wraith: { minion: 'A cold shadow that feeds on carelessness.', boss: 'A hooded terror that waits for the one mistake you missed.' },
};

/** Hand-written lines for single monsters, keyed by defeatKey. Empty for now: the family lines are used. */
export const LORE_OVERRIDE: Partial<Record<string, string>> = {};

export interface BestiaryEntry {
  island: Island;
  rank: Rank;
  name: string;
  family: Family;
  state: 'unseen' | 'seen' | 'defeated';
  defeats: number;
  firstAt?: string;
  lore: string;
}

export function bestiaryEntries(completed: Completed, defeats: Record<string, number>): BestiaryEntry[] {
  const out: BestiaryEntry[] = [];
  for (const island of ISLANDS) {
    const mons = monstersOf(island.id);
    const unlocked = isIslandUnlocked(completed, island);
    for (const rank of ['minion', 'boss'] as const) {
      const quests = island.quests.filter((q) => !!q.boss === (rank === 'boss'));
      const clearedAt = quests.map((q) => completed[questKey(island.id, q.id)]?.at).filter((a): a is string => !!a);
      const key = defeatKey(island.id, rank);
      // the stored count may lag behind the map (dev helpers, odd imports): cleared quests are a floor
      const count = Math.max(defeats[key] ?? 0, clearedAt.length);
      out.push({
        island,
        rank,
        name: mons[rank].name,
        family: mons[rank].family,
        state: count > 0 ? 'defeated' : unlocked ? 'seen' : 'unseen',
        defeats: count,
        firstAt: clearedAt.length ? [...clearedAt].sort()[0] : undefined,
        lore: LORE_OVERRIDE[key] ?? FAMILY_LORE[mons[rank].family][rank],
      });
    }
  }
  return out;
}
