/**
 * Which enemy attack plays. A pure function with no dependencies, so the battle can call it for every enemy turn.
 *
 * Boss fights of the three quiz-boss families (drake, golem, specter) have two normal attacks: attack 0 is the one the family
 * always had, attack 1 is the new one. They alternate, starting with attack 0, and never by chance: the n-th enemy attack
 * of a battle (n counts from 0 and includes charged, blocked, knockout and training attacks) is attack `n % 2`.
 * Minions and every other family (slime, hydra, mimic, imp, wraith) have one attack, so the result is always 0.
 */
import type { Family } from './types';

export type AttackIndex = 0 | 1;

/** the families whose boss has a second attack, and the names of the two attacks */
export const ATTACK_NAMES: Partial<Record<Family, readonly [string, string]>> = {
  drake: ['Timeout', 'Tail Call'],
  golem: ['Merge Conflict', 'Force Push'],
  specter: ['Null Stare', 'Hallucination'],
};

/** how many different normal attacks this monster has (2 for a boss of drake, golem or specter, else 1) */
export const attackCount = (family: Family, boss: boolean): 1 | 2 => (boss && ATTACK_NAMES[family] ? 2 : 1);

/** the attack for the n-th enemy attack of a battle (n = 0, 1, 2, ...): alternates 0, 1, 0, 1 ... for two-attack bosses */
export function attackFor(family: Family, boss: boolean, n: number): AttackIndex {
  if (attackCount(family, boss) < 2) return 0;
  return (Math.abs(Math.trunc(n)) % 2) as AttackIndex;
}
