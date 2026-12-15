import type { QuizQuestion } from '../types';

export const quizScore = (correct: number, n: number) => (n > 0 ? Math.round((correct / n) * 100) : 0);

/** Correct answers needed out of `n` to reach `pass` percent (10 @ 75 -> 8, 5 @ 75 -> 4, 4 @ 75 -> 3). */
// the epsilon keeps float noise (e.g. 4 * 75 / 100) from rounding a whole number up
export const neededToPass = (n: number, pass: number) => Math.ceil((n * pass) / 100 - 1e-9);

/** The single pass test: the battle, the quiz runner and the stored attempt all use it. */
export const quizPasses = (correct: number, n: number, pass: number) =>
  n > 0 && correct >= neededToPass(n, pass);

/** Question text compared case-, spacing- and punctuation-insensitively. */
export const normaliseQuestion = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Stable, content-derived question id: FNV-1a of the normalised text, base36. */
export function questionId(text: string): string {
  let h = 0x811c9dc5;
  const s = normaliseQuestion(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** A question as asked in one attempt: options shuffled, `answer` remapped. */
export interface BattleQuestion {
  /** index into the quest's pool, remembered so a retake can avoid it */
  poolIndex: number;
  /** content-derived id, the key for weak-spot stats */
  qid: string;
  /** home quest of a reused question (`island/quest`); its weak-spot stats live there */
  home?: string;
  /** snapshot at draw time: missed before and not yet mastered */
  weak: boolean;
  question: string;
  options: string[];
  answer: number;
  explain?: string;
  hint?: string;
}

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffle one question's options and remap the answer index. */
export function prepareQuestion(q: QuizQuestion, poolIndex: number, rng: () => number = Math.random, weak = false): BattleQuestion {
  const order = shuffle(
    q.options.map((_, i) => i),
    rng,
  );
  const options = order.map((i) => q.options[i]);
  const answer = order.indexOf(q.answer);
  if (import.meta.env.DEV && options[answer] !== q.options[q.answer]) {
    console.error(`[dev-odyssey] option shuffle lost the answer: "${q.question}"`);
  }
  return { poolIndex, qid: questionId(q.question), home: q.home, weak, question: q.question, options, answer, explain: q.explain, hint: q.hint };
}

export interface DrawOptions {
  /** weak-spot weight of a question (0 = not weak); a reused question is weighed under its home quest */
  weightOf?: (q: QuizQuestion) => number;
  /** most weak questions to include per group (default ceil(quota/2)) */
  weakCap?: number;
  /** include every weak question (training), up to the cap */
  forceWeak?: boolean;
  /** share of the draw taken from the quest's own questions (no `home`); the rest is reused. 1 = one pool. */
  ownShare?: number;
}

/** Chance that a weak question is picked, by weight: w1 .50, w2 .65, w4 .95. */
export const weakChance = (w: number) => Math.min(0.95, 0.35 + 0.15 * w);

/**
 * Pick `m` of `cands`: weak questions first (up to `cap`), then fresh ones, then those in `skip`
 * (the previous attempt), which are used only when there are not enough fresh ones.
 */
function pickIndexes(
  cands: readonly number[],
  m: number,
  weights: readonly number[],
  skip: ReadonlySet<number>,
  cap: number,
  rng: () => number,
  forceWeak: boolean,
): { chosen: number[]; rest: number[] } {
  const weakIdx = cands.filter((i) => weights[i] > 0);
  const fresh = shuffle(
    cands.filter((i) => weights[i] <= 0 && !skip.has(i)),
    rng,
  );
  const stale = shuffle(
    cands.filter((i) => weights[i] <= 0 && skip.has(i)),
    rng,
  );
  const chosen = weakIdx
    .filter((i) => forceWeak || rng() < weakChance(weights[i]))
    // heaviest first; the random tiebreak keeps equal weights from always picking the same ones
    .map((i) => ({ i, w: weights[i], r: rng() }))
    .sort((a, b) => b.w - a.w || a.r - b.r)
    .slice(0, Math.min(cap, m))
    .map((x) => x.i);
  const left = shuffle(
    weakIdx.filter((i) => !chosen.includes(i)),
    rng,
  );
  const rest = [...fresh, ...stale, ...left].slice(0, m - chosen.length);
  return { chosen, rest };
}

/**
 * Draw min(n, pool) distinct questions in random order. Weak questions (weight > 0) are exempt from `avoid`
 * and are included first, up to a cap. The rest come from fresh questions, then from those in `avoid`
 * (the previous attempt), which are used only when there are not enough fresh ones.
 *
 * With `ownShare` < 1 the pool is two groups (own questions, reused questions from the area), each filled to its
 * quota with its own weak cap; a group that is short is topped up from the other.
 */
export function drawQuestions(
  pool: readonly QuizQuestion[],
  n: number,
  avoid: readonly number[] = [],
  rng: () => number = Math.random,
  opts: DrawOptions = {},
): BattleQuestion[] {
  const weightOf = opts.weightOf ?? (() => 0);
  const weights = pool.map((q) => weightOf(q));
  const m = Math.min(n, pool.length);
  const indexes = pool.map((_, i) => i);
  const build = (picked: number[]) => shuffle(picked, rng).map((i) => prepareQuestion(pool[i], i, rng, weights[i] > 0));
  // a pool no bigger than the draw asks everything; weights don't matter
  if (pool.length <= n) return build(indexes);

  const skip = new Set(avoid);
  const ownShare = opts.ownShare ?? 1;
  const own = ownShare >= 1 ? indexes : indexes.filter((i) => !pool[i].home);
  const reused = ownShare >= 1 ? [] : indexes.filter((i) => !!pool[i].home);
  let quotaOwn = Math.min(own.length, ownShare >= 1 ? m : Math.round(m * ownShare));
  const quotaReused = Math.min(reused.length, m - quotaOwn);
  quotaOwn = Math.min(own.length, m - quotaReused);

  const groups = [
    { cands: own, quota: quotaOwn },
    { cands: reused, quota: quotaReused },
  ].filter((g) => g.quota > 0);
  const picks = groups.map((g) =>
    pickIndexes(g.cands, g.quota, weights, skip, Math.min(opts.weakCap ?? Math.ceil(g.quota / 2), g.quota), rng, !!opts.forceWeak),
  );
  const chosen = picks.flatMap((p) => p.chosen);
  const rest = picks.flatMap((p) => p.rest);
  if (opts.forceWeak) {
    // training leads with the weak spots: shuffle within each group, weak group first
    return [...shuffle(chosen, rng), ...shuffle(rest, rng)].map((i) => prepareQuestion(pool[i], i, rng, weights[i] > 0));
  }
  // the final shuffle in `build` hides which questions were weak or reused
  return build([...chosen, ...rest]);
}
