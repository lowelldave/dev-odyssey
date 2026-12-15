/* Pure battle-economy rules: HP, MP, regeneration and the wayside Inn. The store only applies them. */

export const HP_MAX = 100;
/** HP a knocked-out hero wakes up with when the defeat screen closes. */
export const HP_REVIVE = 25;
export const HINT_COST = 10;
/** One point of HP or MP per real minute. */
export const REGEN_MS = 60_000;
export const INN_CHANCE = 0.25;
export const INN_HP = 50;
export const INN_MP = 30;
export const REST_TOKENS_MAX = 2;

/** Every number that shapes one quiz battle. Regular and boss battles differ only in this object. */
export interface BattleRules {
  /** questions asked per battle */
  draw: number;
  monsterHp: number;
  /** HP lost per wrong answer, inclusive range */
  damage: { min: number; max: number };
  passPercent: number;
  /** own questions a pool is working towards (content check) */
  poolTarget: number;
  /** share of a draw taken from the quest's own questions; the rest is reused from the area */
  ownShare: number;
  /** long fight: progress strip, compact phone layout, warning before a refresh */
  long: boolean;
}

export const REGULAR_BATTLE: BattleRules = { draw: 10, monsterHp: 100, damage: { min: 10, max: 20 }, passPercent: 75, poolTarget: 20, ownShare: 1, long: false };
export const BOSS_BATTLE: BattleRules = { draw: 30, monsterHp: 300, damage: { min: 15, max: 25 }, passPercent: 75, poolTarget: 30, ownShare: 0.5, long: true };

export const maxMp = (level: number) => 100 + 10 * Math.floor(level / 10);

export interface Regen {
  value: number;
  at: number | null;
}

/**
 * Value + timestamp -> current value. `at === null` means paused (in battle).
 * Returns the normalised `at` to store; a partial minute is kept.
 */
export function regenNow(value: number, at: number | null, max: number, now: number): Regen {
  const base = Math.max(0, Math.min(value, max));
  if (at === null) return { value: base, at: null };
  const elapsed = now - at;
  if (!Number.isFinite(elapsed) || elapsed < 0) return { value: base, at: now }; // clock moved back
  const gained = Math.floor(elapsed / REGEN_MS);
  const v = Math.min(max, base + gained);
  return { value: v, at: v >= max ? now : at + gained * REGEN_MS };
}

/** Milliseconds until `value` reaches `target`; null when paused or already there. */
export function msUntil(value: number, at: number | null, target: number, now: number): number | null {
  if (at === null) return null;
  const current = regenNow(value, at, Number.MAX_SAFE_INTEGER, now);
  if (current.value >= target || current.at === null) return null;
  return (target - current.value) * REGEN_MS - (now - current.at);
}

/** Whole-number miss damage, uniform over the inclusive range. */
export const rollMissDamage = (range: BattleRules['damage'], rng: () => number = Math.random) =>
  range.min + Math.floor(rng() * (range.max - range.min + 1));

/** Misses that are guaranteed survivable (the worst case is the maximum damage every time). */
export const safeMisses = (hp: number, maxDamage: number) => Math.max(0, Math.ceil(hp / maxDamage) - 1);

/** Monster HP removed by one correct answer in a draw of `n`. */
export const hitDamage = (rules: BattleRules, n: number) => (n > 0 ? Math.round(rules.monsterHp / n) : 0);

export const rollInn = (rng: () => number = Math.random) => rng() < INN_CHANCE;
