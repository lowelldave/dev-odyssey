import type { Island, QuizQuestion, Region } from '../types';
import { normaliseQuestion, questionId } from '../lib/quiz';
import { AI } from './ai';
import { CORE } from './core';
import { POLYGLOT } from './polyglot';
import { STACKS } from './stacks';
import { TUTORIALS } from './tutorials';

export { normaliseQuestion };

/** Union of two question lists, de-duplicated by normalised text; the first list's wording wins. */
function mergePools(preferred: QuizQuestion[], others: QuizQuestion[]): QuizQuestion[] {
  const seen = new Set<string>();
  const out: QuizQuestion[] = [];
  for (const question of [...preferred, ...others]) {
    const key = normaliseQuestion(question.question);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(question);
  }
  return out;
}

/** Attach step-by-step tutorials; a tutorial's quiz is added to the quest's question pool. */
function withTutorials(islands: Island[]): Island[] {
  return islands.map((island) => ({
    ...island,
    quests: island.quests.map((quest) => {
      const tutorial = TUTORIALS[`${island.id}/${quest.id}`];
      if (!tutorial) return quest;
      // a quiz boss's tutorial is a project walkthrough: it becomes an optional side guide, and its quiz is not used
      if (quest.boss && quest.checkpoint.type === 'quiz') return { ...quest, sideGuide: tutorial };
      const checkpoint =
        tutorial.quiz && quest.checkpoint.type === 'quiz'
          ? { ...quest.checkpoint, questions: mergePools(tutorial.quiz, quest.checkpoint.questions) }
          : quest.checkpoint;
      return { ...quest, tutorial, checkpoint };
    }),
  }));
}

/** The area-question overlap of each quiz boss, found before the merge hides it (for the dev content check). */
const bossOverlaps: string[] = [];

/** A quiz boss draws half from its own questions and half from the area's: those join its pool, tagged with their home quest. */
function withBossPools(islands: Island[]): Island[] {
  return islands.map((island) => ({
    ...island,
    quests: island.quests.map((quest) => {
      if (!quest.boss || quest.checkpoint.type !== 'quiz') return quest;
      const own = quest.checkpoint.questions;
      const reused = island.quests.flatMap((earlier) =>
        earlier.boss || earlier.checkpoint.type !== 'quiz'
          ? []
          : earlier.checkpoint.questions.map((q): QuizQuestion => ({ ...q, home: `${island.id}/${earlier.id}` })),
      );
      const taken = new Set(reused.map((q) => normaliseQuestion(q.question)));
      for (const q of own) if (taken.has(normaliseQuestion(q.question))) bossOverlaps.push(`${island.id}/${quest.id}: duplicates an area question: ${q.question}`);
      return { ...quest, checkpoint: { ...quest.checkpoint, questions: mergePools(own, reused) } };
    }),
  }));
}

export const ISLANDS: Island[] = withBossPools(withTutorials([...CORE, ...POLYGLOT, ...STACKS, ...AI]));

export const ISLAND_MAP: Record<string, Island> = Object.fromEntries(ISLANDS.map((i) => [i.id, i]));

/** Dev-only sanity checks for hand-written content. */
if (import.meta.env.DEV) {
  const problems: string[] = [];
  // pools are still being filled, so these are warnings, not errors
  const warnings: string[] = [];
  const ids = new Set<string>();
  for (const island of ISLANDS) {
    if (ids.has(island.id)) problems.push(`duplicate island id ${island.id}`);
    ids.add(island.id);
    for (const req of island.requires) if (!ISLAND_MAP[req]) problems.push(`${island.id} requires unknown ${req}`);
    const qids = new Set<string>();
    island.quests.forEach((quest) => {
      if (qids.has(quest.id)) problems.push(`${island.id}: duplicate quest ${quest.id}`);
      qids.add(quest.id);
      if (quest.checkpoint.type === 'quiz') {
        const where = `${island.id}/${quest.id}`;
        const { rules } = quest.checkpoint;
        // reused questions are checked in their home quest
        const pool = quest.checkpoint.questions.filter((q) => !q.home);
        if (pool.length < rules.poolTarget) warnings.push(`${where}: pool has ${pool.length} of ${rules.poolTarget} own questions`);
        if (!!quest.boss !== rules.long) problems.push(`${where}: ${quest.boss ? 'a boss needs' : 'a regular quest needs'} ${quest.boss ? 'boss' : 'regular'} battle rules`);
        if (quest.boss && TUTORIALS[where]?.quiz) problems.push(`${where}: a quiz boss ignores its tutorial's quiz`);
        const texts = new Set<string>();
        const byId = new Map<string, { text: string; n: number }>();
        pool.forEach((q, i) => {
          if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) warnings.push(`${where} q${i + 1}: bad answer index`);
          if (rules.long && q.options.length !== 4) warnings.push(`${where} q${i + 1}: boss question should have 4 options`);
          if (!q.hint) warnings.push(`${where} q${i + 1}: missing hint`);
          if (!q.explain) warnings.push(`${where} q${i + 1}: missing explain`);
          const key = normaliseQuestion(q.question);
          if (texts.has(key)) warnings.push(`${where} q${i + 1}: duplicate question text`);
          texts.add(key);
          // weak-spot stats are keyed by this id, so two different questions must not share one
          const id = questionId(q.question);
          const other = byId.get(id);
          if (other && other.text !== key) problems.push(`${where} q${i + 1}: question id collision with q${other.n}`);
          else byId.set(id, { text: key, n: i + 1 });
        });
      }
    });
    if (!island.quests.at(-1)?.boss) problems.push(`${island.id}: last quest should be a boss`);
  }
  problems.push(...bossOverlaps);
  for (const key of Object.keys(TUTORIALS)) {
    const [iid, qid] = key.split('/');
    if (!ISLAND_MAP[iid]?.quests.some((q) => q.id === qid)) problems.push(`tutorial for unknown quest ${key}`);
  }
  if (problems.length) console.error('[dev-odyssey] content problems:\n' + problems.join('\n'));
  else console.info(`[dev-odyssey] content OK: ${ISLANDS.length} islands`);
  if (warnings.length) {
    // one grouped, collapsed entry: with unfinished pools this list is long
    console.groupCollapsed(`[dev-odyssey] content warnings: ${warnings.length}`);
    console.warn(warnings.join('\n'));
    console.groupEnd();
  }
}

export const REGIONS: Record<Region, { name: string; desc: string; color: string }> = {
  core: { name: 'The Heartlands', desc: 'The main quest line, from web basics to production systems.', color: '#5fae4e' },
  polyglot: { name: 'Polyglot Kingdoms', desc: 'Forest kingdoms of other languages and their flagship frameworks.', color: '#2f7d4f' },
  stacks: { name: 'Stack Frontier', desc: 'Desert outposts where popular stacks are built end to end.', color: '#d39b3a' },
  ai: { name: 'Arcane Highlands', desc: 'The magic of AI, from first principles to production agents.', color: '#8b6fd6' },
};
