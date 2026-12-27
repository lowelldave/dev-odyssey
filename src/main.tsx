import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import * as game from './lib/game';
import { ISLANDS, ISLAND_MAP } from './data';
import { defeatKey, type Rank } from './lib/bestiary';
import { type AreaBattleStats, type GoldStats, bumpStat, logPurchase } from './lib/stats';
import { listSnapshots, type SnapshotReason } from './lib/snapshots';
import { type TextSpeed } from './lib/textSpeed';
import { snapshotNow, useStore } from './store';
import './styles.css';
import './styles/jrpg.css';
import './styles/game.css';
import './styles/battle-rules.css';
import './styles/battle-layout.css';
import './styles/battle-fx.css';
import './styles/hero-condition.css';

if (import.meta.env.DEV) {
  const day = (offset: number) => game.toDay(new Date(Date.now() - offset * 86_400_000));
  /** Dev-only helpers so a tester can reach any state without grinding. */
  const dev = {
    /** set HP now (regeneration restarts from this moment) */
    setHp: (hp: number) => useStore.setState({ hp, hpAt: Date.now(), battle: null }),
    setMp: (mp: number) => useStore.setState({ mp, mpAt: Date.now() }),
    /** put a wayside Inn on the board after a quest (defaults to the first quiz quest of 'web') */
    forceInn: (islandId = 'web', afterQuestId?: string) => {
      const island = ISLAND_MAP[islandId];
      const q = island?.quests.find((x) => x.id === afterQuestId) ?? island?.quests[0];
      if (island && q) useStore.setState({ innOffer: { islandId, afterQuestId: q.id, rolledAt: new Date().toISOString() } });
    },
    /** make Math.random always ~0 (true) or ~1 (false); null restores it. With true the monster's charges fall on question 2 (regular) and questions 2, 11 and 21 (boss) and the Inn always rolls */
    stubInnRoll: (always: boolean | null) => {
      const w = window as unknown as { __realRandom?: () => number };
      w.__realRandom ??= Math.random.bind(Math);
      // tiny, non-zero and different on every call: exactly 0 (or any constant) would make react-router's createKey() repeat,
      // so "Train again" would not remount. Every roll in the app still lands on its low end (charges on question 2, the Inn rolls).
      let n = 0;
      Math.random = always === null ? w.__realRandom : () => (always ? 1e-7 * (1 + (n++ % 997)) : 0.999);
    },
    giveTokens: (restTokens: number) => useStore.setState({ restTokens }),
    /** mark every quest of an area cleared (with a closed chest) without a celebration */
    completeIsland: (islandId: string) => {
      const island = ISLAND_MAP[islandId];
      if (!island) return;
      const at = new Date().toISOString();
      useStore.setState((s) => ({
        completed: { ...s.completed, ...Object.fromEntries(island.quests.map((q) => [game.questKey(islandId, q.id), { at }])) },
        chests: { ...s.chests, [islandId]: 'closed' },
      }));
    },
    /** a streak run of `run` days that ended `gap` days ago (gap 0 = today), no rest days */
    setStreak: (run: number, gap: number) =>
      useStore.setState({
        activity: Object.fromEntries(Array.from({ length: run }, (_, i) => [day(gap + i), 10])),
        restDays: {},
      }),
    setGold: (n: number) => useStore.setState({ gold: Math.max(0, Math.round(n)) }),
    giveItem: (id: game.ItemId, n = 1) =>
      useStore.setState((s) => ({ items: { ...s.items, [id]: Math.min(game.ITEMS[id].max, Math.max(0, n)) } })),
    clearItems: () => useStore.setState({ items: { ...game.EMPTY_INVENTORY } }),
    /** put the travelling merchant at an area, arrived `hoursAgo` hours ago */
    spawnMerchant: (islandId = 'web', hoursAgo = 0) =>
      useStore.setState({ merchant: { islandId, arrivedAt: Date.now() - hoursAgo * 3.6e6 } }),
    clearMerchant: () => useStore.setState({ merchant: null }),
    /** mark weak spots on a quest: one pool index, or 'all' (a reused boss question is marked under its home quest) */
    setWeak: (islandId: string, questId: string, which: number | 'all' = 'all', w = 2) => {
      const quest = ISLAND_MAP[islandId]?.quests.find((q) => q.id === questId);
      if (!quest || quest.checkpoint.type !== 'quiz') return;
      const qk = game.questKey(islandId, questId);
      const now = Date.now();
      const add = Object.fromEntries(
        quest.checkpoint.questions
          .map((q, i) => [i, q] as const)
          .filter(([i]) => which === 'all' || i === which)
          .map(([, q]) => [game.weakKey(q.home ?? qk, game.questionId(q.question)), { seen: 1, missed: 1, w, at: now }]),
      );
      useStore.setState((s) => ({ weak: { ...s.weak, ...add } }));
    },
    /** clear every prerequisite area and all of this area's quests except the boss, so the boss quest opens */
    readyBoss: (islandId: string) => {
      const target = ISLAND_MAP[islandId];
      if (!target) return;
      const needed = new Set<string>();
      const walk = (id: string) => {
        for (const req of ISLAND_MAP[id]?.requires ?? []) {
          if (needed.has(req)) continue;
          needed.add(req);
          walk(req);
        }
      };
      walk(islandId);
      const at = new Date().toISOString();
      const keys = [
        ...[...needed].flatMap((id) => ISLAND_MAP[id].quests.map((q) => game.questKey(id, q.id))),
        ...target.quests.filter((q) => !q.boss).map((q) => game.questKey(islandId, q.id)),
      ];
      useStore.setState((s) => ({
        completed: { ...s.completed, ...Object.fromEntries(keys.map((k) => [k, { at }])) },
        chests: { ...s.chests, ...Object.fromEntries([...needed].map((id) => [id, s.chests[id] ?? 'closed'])) },
      }));
    },
    /** the correct option of a question, found by its text (for winning or losing a fight on purpose) */
    answerFor: (questionText: string) => {
      const want = game.normaliseQuestion(questionText);
      for (const island of ISLANDS)
        for (const quest of island.quests)
          if (quest.checkpoint.type === 'quiz') {
            const found = quest.checkpoint.questions.find((q) => game.normaliseQuestion(q.question) === want);
            if (found) return found.options[found.answer];
          }
      return null;
    },
    clearWeak: () => useStore.setState({ weak: {} }),
    setPurchases: (n: number) => useStore.setState({ purchases: Math.max(0, Math.round(n)) }),
    /** pretend a potion was drunk in this area, so purifying it earns no Iron Will */
    taintArea: (islandId: string) => useStore.setState((s) => ({ potionAreas: { ...s.potionAreas, [islandId]: true } })),
    clearBadgesSeen: (ids?: string[]) =>
      useStore.setState((s) => {
        if (!ids) return { badgesSeen: {} };
        const next = { ...s.badgesSeen };
        for (const id of ids) delete next[id];
        return { badgesSeen: next };
      }),
    resetIntro: () => useStore.setState({ dialoguesSeen: {} }),
    setTextSpeed: (t: TextSpeed) => useStore.getState().setTextSpeed(t),
    addStats: (islandId: string, patch: Partial<AreaBattleStats>) =>
      useStore.setState((s) => ({ battleStats: bumpStat(s.battleStats, islandId, patch) })),
    clearStats: () => useStore.setState({ battleStats: {} }),
    addDefeats: (islandId: string, rank: Rank, n = 1) =>
      useStore.setState((s) => {
        const k = defeatKey(islandId, rank);
        return { defeats: { ...s.defeats, [k]: Math.max(0, (s.defeats[k] ?? 0) + n) } };
      }),
    clearDefeats: () => useStore.setState({ defeats: {} }),
    /** append n purchases (checks the cap of 100 and the "earlier purchases" note) */
    fakePurchases: (n = 120) =>
      useStore.setState((s) => {
        let log = s.purchaseLog;
        for (let i = 0; i < n; i++) {
          const id = game.ITEM_ORDER[i % game.ITEM_ORDER.length];
          log = logPurchase(log, { item: id, price: game.ITEMS[id].price, seller: i % 3 ? 'shop' : 'merchant', at: new Date(Date.now() - (n - i) * 3.6e6).toISOString() });
        }
        return { purchaseLog: log, purchases: s.purchases + n };
      }),
    setGoldStats: (patch: Partial<GoldStats>) => useStore.setState((s) => ({ goldStats: { ...s.goldStats, ...patch } })),
    listSnapshots: () => listSnapshots(),
    snapshotNow: (reason: SnapshotReason = 'import') => snapshotNow(reason),
    /** fill localStorage with junk until a quota error, then free `leaveKb` so a small write still fits */
    fillStorage: (leaveKb = 50) => {
      const chunk = 'x'.repeat(100_000);
      let n = 0;
      try {
        for (;;) {
          localStorage.setItem(`dev-odyssey-junk-${n}`, chunk);
          n++;
        }
      } catch {
        /* quota reached */
      }
      // free whole chunks first, then shrink the last one to land close to the target
      let freed = 0;
      while (freed < leaveKb * 1000 && n > 0) {
        n--;
        const want = leaveKb * 1000 - freed;
        if (want >= 100_000) {
          localStorage.removeItem(`dev-odyssey-junk-${n}`);
          freed += 100_000;
        } else {
          localStorage.setItem(`dev-odyssey-junk-${n}`, 'x'.repeat(100_000 - want));
          freed += want;
        }
      }
      return n;
    },
    clearJunk: () => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('dev-odyssey-junk-')) localStorage.removeItem(k);
    },
    /** rewrite the persisted save as v5 (v6 fields removed) and reload, to test the migration and to re-run it */
    downgradeToV5: () => {
      const raw = localStorage.getItem('dev-odyssey-save');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { version: number; state: Record<string, unknown> };
      for (const k of ['textSpeed', 'battleStats', 'defeats', 'purchaseLog', 'goldStats', 'trackedSince']) delete parsed.state[k];
      parsed.version = 5;
      localStorage.setItem('dev-odyssey-save', JSON.stringify(parsed));
      location.reload();
    },
    menu: () => useStore.getState().requestMenu(),
  };
  Object.assign(window, { __store: useStore, __game: game, __dev: dev });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </HashRouter>
  </React.StrictMode>,
);
