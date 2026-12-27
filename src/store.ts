import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ISLANDS, ISLAND_MAP } from './data';
import { computeBadges } from './lib/badges';
import { defeatKey, deriveDefeats, parseDefeats } from './lib/bestiary';
import {
  type Completed,
  type Inventory,
  type ItemId,
  type GoldAward,
  type Merchant,
  type Seller,
  type WeakStat,
  EMPTY_INVENTORY,
  GOLD_CAP,
  HINT_COST,
  HP_MAX,
  HP_REVIVE,
  INN_HP,
  INN_MP,
  MAX_SESSION_MINUTES,
  REST_TOKENS_MAX,
  ETHER_MP,
  POTION_HP,
  XP,
  applyAnswer,
  campfireDays,
  countCompleted,
  canBuy,
  goldAward,
  merchantActive,
  parseWeak,
  priceOf,
  streak,
  weakKey,
  isIslandComplete,
  levelInfo,
  maxMp,
  newlyUnlockedBy,
  parseInventory,
  questKey,
  questXp,
  regenNow,
  retroGold,
  rollInn,
  rollMissDamage,
  type BattleRules,
  today,
  toDay,
} from './lib/game';
import {
  type AreaBattleStats,
  type GoldStats,
  type Purchase,
  EMPTY_GOLD_STATS,
  bumpStat,
  estimateEarned,
  logPurchase,
  parseBattleStats,
  parseGoldStats,
  parsePurchaseLog,
} from './lib/stats';
import {
  type SnapshotReason,
  SnapshotFailedError,
  dropOldestSnapshot,
  isQuotaError,
  readSnapshot,
  writeSnapshot,
} from './lib/snapshots';
import { type TextSpeed, parseTextSpeed } from './lib/textSpeed';
import type { Island } from './types';

/** What happened to the automatic snapshot taken before an overwrite. */
export type SnapStatus = 'ok' | 'skipped' | 'failed';

export interface QuizAttempt {
  key: string;
  score: number; // percent
  passed: boolean;
  at: string;
}

export interface Submission {
  key: string;
  repo: string;
  score: number;
  passed: boolean;
  at: string;
}

export interface Celebration {
  islandId: string;
  questId: string;
  questTitle: string;
  xp: number;
  /** gold found for this first clear */
  gold: number;
  islandCompleted?: Island;
  unlocked: Island[];
  levelUp?: number;
  /** the area was purified, so HP was restored to full */
  hpRestored?: boolean;
  /** a wayside Inn was rolled for this clear */
  inn?: boolean;
  /** bonus gold on top of `gold` */
  bonus?: { perfect: number; streak: number; streakDays: number };
  /** the travelling merchant followed the player to the purified area (`moved`: from another area) */
  merchant?: { islandId: string; moved: boolean };
}

/** A stored wayside Inn offer: rolled once on a passed quiz, never re-rolled on refresh. */
export interface InnOffer {
  islandId: string;
  afterQuestId: string;
  rolledAt: string;
}

export interface Toast {
  id: number;
  text: string;
}

export type UiSkin = 'classic' | 'pixel';
export type SpriteStyle = 'auto' | 'vector' | 'pixel';

/** Chest state: an unopened chest, or the ISO time it was opened. One chest per purified area. */
export const CHEST_CLOSED = 'closed';

interface State {
  name: string;
  avatar: string;
  xp: number;
  completed: Completed;
  quizAttempts: QuizAttempt[];
  submissions: Submission[];
  /** day -> minutes studied (0 means active but no timed minutes) */
  activity: Record<string, number>;
  notes: Record<string, string>;
  githubToken: string;
  timer: { key: string; startedAt: number } | null;
  celebration: Celebration | null;
  sound: boolean;
  /** areas whose purification animation has already played on the map */
  purifiedSeen: Record<string, true>;

  /** HP and its regeneration timestamp; `hpAt` is null while a battle pauses regeneration. */
  hp: number;
  hpAt: number | null;
  mp: number;
  mpAt: number;
  /** the battle in progress, kept so a refresh mid-battle can be detected */
  battle: { key: string; startedAt: number; shield: boolean } | null;
  /** coins and carried items */
  gold: number;
  items: Inventory;
  /** questKey -> pool indices of the last attempt, so a retake prefers other questions */
  lastDraw: Record<string, number[]>;
  innOffer: InnOffer | null;
  /** "island/quest#qid" -> miss stats that steer which questions are drawn */
  weak: Record<string, WeakStat>;
  /** the travelling merchant, set on purification; `merchantActive` decides whether he is still there */
  merchant: Merchant | null;
  /** items bought from either seller (backs the First Purchase badge) */
  purchases: number;
  /** areas in which a potion was drunk during a battle */
  potionAreas: Record<string, true>;
  /** areas purified without a potion (backs the Iron Will badge) */
  ironWill: Record<string, true>;
  lastBackupAt: string | null;
  /** islandId -> CHEST_CLOSED or the ISO time it was opened */
  chests: Record<string, string>;
  /** Campfire: rest tokens (max REST_TOKENS_MAX) and the days they bridged */
  restTokens: number;
  restDays: Record<string, true>;
  badgesSeen: Record<string, true>;
  dialoguesSeen: Record<string, true>;
  uiSkin: UiSkin;
  spriteStyle: SpriteStyle;
  /** speed of the Sage's intro and the boss-report reveal (a preference: not exported) */
  textSpeed: TextSpeed;
  /** islandId -> hint, knockout and flee counts, tracked from persist v6 */
  battleStats: Record<string, AreaBattleStats>;
  /** "island:minion|boss" -> times defeated (every pass counts, replays included; training never) */
  defeats: Record<string, number>;
  purchaseLog: Purchase[];
  /** gold earned by source, tracked from persist v6; `estimate` is a one-off figure for what came before */
  goldStats: GoldStats;
  /** when the v6 counters started */
  trackedSince: string | null;

  /* session only: never persisted */
  menuCursor: string | null;
  /** hint keys ("island/quest#poolIndex") paid for in the current battle */
  hintsBought: Record<string, true>;
  toast: Toast | null;
  /** M was pressed: the map menu should open (consumed by MapMenu) */
  menuRequest: boolean;

  startBattle: (key: string, drawn: number[]) => void;
  takeHit: (damage: BattleRules['damage'], critical?: boolean) => { damage: number; hp: number; defeated: boolean; deflected: boolean; critical: boolean };
  /** the enemy's finishing blow at the end of a lost battle: takes all the HP left. The battle stays open until endBattle wakes the hero. */
  knockOut: () => number;
  drinkPotion: () => { result: 'ok' | 'none' | 'full' | 'no-battle'; healed: number; hp: number };
  restInTent: () => 'ok' | 'none' | 'in-battle' | 'full';
  drinkEther: () => { result: 'ok' | 'none' | 'full'; restored: number; mp: number };
  buyItem: (id: ItemId, seller?: Seller) => 'ok' | 'poor' | 'max' | 'gone';
  recordAnswer: (questKey: string, qid: string, right: boolean, hinted: boolean) => void;
  noteDraw: (key: string, drawn: number[]) => void;
  finishTraining: () => void;
  expireMerchant: () => void;
  endBattle: () => void;
  /** an explicit flee (or leaving after an answer): counts once, then closes the battle like endBattle */
  fleeBattle: () => void;
  noteFreeHint: (islandId: string) => void;
  spendMp: (cost: number) => boolean;
  buyHint: (hintKey: string) => 'ok' | 'owned' | 'no-mp';
  redeemInn: () => boolean;
  openChest: (islandId: string) => boolean;
  applyCampfire: () => string[];
  setMenuCursor: (id: string | null) => void;
  showToast: (text: string) => void;
  dismissToast: () => void;
  markBadgesSeen: (ids: string[]) => void;
  markDialogueSeen: (id: string) => void;
  setUiSkin: (skin: UiSkin) => void;
  setSpriteStyle: (style: SpriteStyle) => void;
  setTextSpeed: (speed: TextSpeed) => void;
  forgetDialogue: (id: string) => void;
  requestMenu: () => void;
  clearMenuRequest: () => void;
  noteBackup: () => void;

  setSound: (on: boolean) => void;
  markPurified: (ids: string[]) => void;
  setProfile: (p: { name?: string; avatar?: string }) => void;
  setToken: (t: string) => void;
  setNote: (key: string, text: string) => void;
  recordQuiz: (a: Omit<QuizAttempt, 'at'>) => void;
  recordSubmission: (s: Omit<Submission, 'at'>) => void;
  /** returns the gold awarded, or null for a replay */
  completeQuest: (islandId: string, questId: string, extra?: { score?: number; repo?: string; perfect?: boolean }) => GoldAward | null;
  startTimer: (key: string) => void;
  stopTimer: () => void;
  addMinutes: (minutes: number) => void;
  dismissCelebration: () => void;
  /** Snapshots the current save first; throws SnapshotFailedError (nothing changed) if that fails and `force` is not set. */
  importData: (json: string, opts?: { force?: boolean }) => { snapshot: SnapStatus };
  reset: (opts?: { force?: boolean }) => { snapshot: SnapStatus };
  restoreSnapshot: (id: string, opts?: { force?: boolean }) => { snapshot: SnapStatus };
}

/** Persisted-store version; exports carry it too so older files stay importable. */
const STORE_VERSION = 6;

const initial = {
  name: 'Hero',
  avatar: '🧑‍💻',
  xp: 0,
  completed: {} as Completed,
  quizAttempts: [] as QuizAttempt[],
  submissions: [] as Submission[],
  activity: {} as Record<string, number>,
  notes: {} as Record<string, string>,
  githubToken: '',
  timer: null,
  celebration: null,
  sound: true,
  purifiedSeen: {} as Record<string, true>,
  // a 0 timestamp means "long ago", which regenerates to full
  hp: HP_MAX,
  hpAt: 0 as number | null,
  mp: maxMp(1),
  mpAt: 0,
  battle: null as { key: string; startedAt: number; shield: boolean } | null,
  gold: 0,
  items: { ...EMPTY_INVENTORY } as Inventory,
  lastDraw: {} as Record<string, number[]>,
  innOffer: null as InnOffer | null,
  weak: {} as Record<string, WeakStat>,
  merchant: null as Merchant | null,
  purchases: 0,
  potionAreas: {} as Record<string, true>,
  ironWill: {} as Record<string, true>,
  lastBackupAt: null as string | null,
  chests: {} as Record<string, string>,
  restTokens: 0,
  restDays: {} as Record<string, true>,
  badgesSeen: {} as Record<string, true>,
  dialoguesSeen: {} as Record<string, true>,
  uiSkin: 'classic' as UiSkin,
  spriteStyle: 'auto' as SpriteStyle,
  textSpeed: 'normal' as TextSpeed,
  battleStats: {} as Record<string, AreaBattleStats>,
  defeats: {} as Record<string, number>,
  purchaseLog: [] as Purchase[],
  goldStats: { ...EMPTY_GOLD_STATS } as GoldStats,
  trackedSince: null as string | null,
  menuRequest: false,
  menuCursor: null as string | null,
  hintsBought: {} as Record<string, true>,
  toast: null as Toast | null,
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);

/** HP right now, including regeneration since `hpAt`. Pure: does not write to the store. */
export const hpNow = (s: Pick<State, 'hp' | 'hpAt'>, now = Date.now()) => regenNow(s.hp, s.hpAt, HP_MAX, now);
export const mpMaxFor = (xp: number) => maxMp(levelInfo(xp).level);
/** MP right now, including regeneration since `mpAt`. */
export const mpNow = (s: Pick<State, 'mp' | 'mpAt' | 'xp'>, now = Date.now()) => regenNow(s.mp, s.mpAt, mpMaxFor(s.xp), now);

/** One closed chest for every purified area that has none yet (retroactive). */
const withChests = (chests: Record<string, string>, completed: Completed) => {
  const out = { ...chests };
  for (const i of ISLANDS) if (isIslandComplete(completed, i) && !(i.id in out)) out[i.id] = CHEST_CLOSED;
  return out;
};

const earnedBadges = (s: {
  completed: Completed;
  quizAttempts: QuizAttempt[];
  submissions: Submission[];
  activity: Record<string, number>;
  restDays?: Record<string, true>;
  purchases?: number;
  ironWill?: Record<string, true>;
}) =>
  Object.fromEntries(
    computeBadges(s)
      .filter((b) => b.earned)
      .map((b) => [b.id, true as const]),
  );

const trueMap = (v: unknown): Record<string, true> => {
  const out: Record<string, true> = {};
  if (isRecord(v)) for (const [k, x] of Object.entries(v)) if (x === true) out[k] = true;
  return out;
};

const islandTrueMap = (v: unknown): Record<string, true> => {
  const out: Record<string, true> = {};
  for (const k of Object.keys(trueMap(v))) if (ISLAND_MAP[k]) out[k] = true;
  return out;
};

/** Bump the streak/heatmap for today; only real study actions call this. */
const bump = (activity: Record<string, number>, minutes = 0) => {
  const d = today();
  return { ...activity, [d]: (activity[d] ?? 0) + minutes };
};

/** Split a timed session into minutes per calendar day, capped at MAX_SESSION_MINUTES. */
function splitSession(startedAt: number, now: number): Record<string, number> {
  const end = Math.min(now, startedAt + MAX_SESSION_MINUTES * 60_000);
  // a clock change can put `end` before the start: still count the start day as active
  if (end <= startedAt) return { [toDay(new Date(startedAt))]: 0 };
  const out: Record<string, number> = {};
  let cursor = startedAt;
  while (cursor < end) {
    const d = new Date(cursor);
    const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    const segEnd = Math.min(end, nextMidnight);
    const day = toDay(d);
    out[day] = (out[day] ?? 0) + (segEnd - cursor) / 60_000;
    cursor = segEnd;
  }
  for (const day of Object.keys(out)) out[day] = Math.round(out[day]);
  return out;
}

/** Gold granted by the v4 migration, shown once by App as a toast. */
let pendingRetroGrant = 0;
export const consumeRetroGrant = () => {
  const g = pendingRetroGrant;
  pendingRetroGrant = 0;
  return g;
};

/** The Inn's rest, shared with tents: +INN_HP/+INN_MP capped at max; regeneration stays paused in a battle. */
const innRestore = (s: State, now: number) => {
  const h = hpNow(s, now);
  const m = mpNow(s, now);
  return {
    hp: Math.min(HP_MAX, h.value + INN_HP),
    hpAt: s.hpAt === null ? null : now,
    mp: Math.min(mpMaxFor(s.xp), m.value + INN_MP),
    mpAt: now,
  };
};

/** Pick only known save fields, with basic type checks. */
function parseSave(data: Record<string, unknown>) {
  // a file or snapshot written by a newer deploy (another tab) must not be read with older rules
  if (typeof data.version === 'number' && data.version > STORE_VERSION) {
    throw new Error('This save is from a newer version of Dev Odyssey.');
  }
  const completed: Completed = {};
  if (isRecord(data.completed)) {
    for (const [k, v] of Object.entries(data.completed)) {
      if (isRecord(v) && typeof v.at === 'string') {
        completed[k] = {
          at: v.at,
          ...(typeof v.score === 'number' ? { score: v.score } : {}),
          ...(typeof v.repo === 'string' ? { repo: v.repo } : {}),
        };
      }
    }
  }
  const activity: Record<string, number> = {};
  if (isRecord(data.activity)) {
    for (const [k, v] of Object.entries(data.activity)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) activity[k] = v;
    }
  }
  const notes: Record<string, string> = {};
  if (isRecord(data.notes)) {
    for (const [k, v] of Object.entries(data.notes)) if (typeof v === 'string') notes[k] = v;
  }
  const quizAttempts = Array.isArray(data.quizAttempts)
    ? data.quizAttempts.filter(
        (a): a is QuizAttempt =>
          isRecord(a) && typeof a.key === 'string' && typeof a.score === 'number' && typeof a.passed === 'boolean' && typeof a.at === 'string',
      )
    : [];
  const submissions = Array.isArray(data.submissions)
    ? data.submissions.filter(
        (a): a is Submission =>
          isRecord(a) &&
          typeof a.key === 'string' &&
          typeof a.repo === 'string' &&
          typeof a.score === 'number' &&
          typeof a.passed === 'boolean' &&
          typeof a.at === 'string',
      )
    : [];

  const xp = typeof data.xp === 'number' && Number.isFinite(data.xp) && data.xp >= 0 ? data.xp : 0;
  const now = Date.now();
  const num = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
  // a missing, null or future timestamp becomes "now" (a v2 file has none of the battle fields)
  const stamp = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v <= now ? v : now);
  const mpMax = mpMaxFor(xp);
  const chests: Record<string, string> = {};
  if (isRecord(data.chests)) {
    for (const [k, v] of Object.entries(data.chests)) if (ISLAND_MAP[k] && typeof v === 'string') chests[k] = v;
  }
  const restDays: Record<string, true> = {};
  for (const k of Object.keys(trueMap(data.restDays))) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) restDays[k] = true;
  let innOffer: InnOffer | null = null;
  const o = data.innOffer;
  if (isRecord(o) && typeof o.islandId === 'string' && typeof o.afterQuestId === 'string' && typeof o.rolledAt === 'string') {
    const afterQuestId = o.afterQuestId;
    if (ISLAND_MAP[o.islandId]?.quests.some((q) => q.id === afterQuestId)) {
      innOffer = { islandId: o.islandId, afterQuestId, rolledAt: o.rolledAt };
    }
  }
  const items = parseInventory(data.items);
  let merchant: Merchant | null = null;
  const mv = data.merchant;
  if (isRecord(mv) && typeof mv.islandId === 'string' && ISLAND_MAP[mv.islandId] && typeof mv.arrivedAt === 'number' && Number.isFinite(mv.arrivedAt)) {
    merchant = { islandId: mv.islandId, arrivedAt: Math.min(now, mv.arrivedAt) };
  }
  const hasGold = typeof data.gold === 'number' && Number.isFinite(data.gold) && data.gold >= 0;
  // a file from before gold existed gets the same retroactive grant as an upgraded save
  const gold = hasGold ? Math.min(GOLD_CAP, Math.round(data.gold as number)) : retroGold(completed);
  const goldStats: GoldStats = isRecord(data.goldStats)
    ? parseGoldStats(data.goldStats)
    : !hasGold
      ? { ...EMPTY_GOLD_STATS, retro: gold }
      : { ...EMPTY_GOLD_STATS, estimate: estimateEarned(completed, gold) };
  return {
    name: str(data.name, initial.name).slice(0, 30),
    avatar: str(data.avatar, initial.avatar),
    xp,
    completed,
    quizAttempts,
    submissions,
    activity,
    notes,
    hp: Math.round(num(data.hp, 0, HP_MAX, HP_MAX)),
    hpAt: stamp(data.hpAt),
    mp: Math.round(num(data.mp, 0, mpMax, mpMax)),
    mpAt: stamp(data.mpAt),
    innOffer,
    gold,
    goldStats,
    defeats: isRecord(data.defeats) ? parseDefeats(data.defeats) : deriveDefeats(completed, quizAttempts, submissions),
    battleStats: parseBattleStats(data.battleStats),
    purchaseLog: parsePurchaseLog(data.purchaseLog),
    trackedSince:
      typeof data.trackedSince === 'string'
        ? data.trackedSince
        : Object.keys(completed).length || gold > 0
          ? new Date().toISOString()
          : null,
    items,
    weak: parseWeak(data.weak),
    purchases:
      typeof data.purchases === 'number' && Number.isFinite(data.purchases) && data.purchases >= 0
        ? Math.floor(data.purchases)
        : items.potion + items.ether + items.shield + items.tent,
    potionAreas: islandTrueMap(data.potionAreas),
    ironWill: islandTrueMap(data.ironWill),
    merchant,
    chests: withChests(chests, completed),
    restTokens: Math.round(num(data.restTokens, 0, REST_TOKENS_MAX, 0)),
    restDays,
  };
}

/** The main save must never lose to snapshots: on a full quota, snapshots are dropped (oldest first) and the write retried. */
let storageWarned = false;
const guardedLocalStorage = {
  getItem: (name: string) => localStorage.getItem(name),
  removeItem: (name: string) => localStorage.removeItem(name),
  setItem: (name: string, value: string) => {
    for (;;) {
      try {
        localStorage.setItem(name, value);
        storageWarned = false;
        return;
      } catch (e) {
        if (!isQuotaError(e)) throw e;
        if (dropOldestSnapshot()) continue;
        if (!storageWarned) {
          storageWarned = true;
          // deferred: showing a toast sets state, which would write (and fail) again inside this call
          queueMicrotask(() => useStore.getState().showToast('Browser storage is full. Export a Save Scroll now.'));
        }
        return;
      }
    }
  },
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial,

      setSound: (sound) => set({ sound }),
      markPurified: (ids) => set((s) => ({ purifiedSeen: { ...s.purifiedSeen, ...Object.fromEntries(ids.map((id) => [id, true as const])) } })),
      setProfile: (p) => set(p),
      setToken: (githubToken) => set({ githubToken: githubToken.trim() }),
      setNote: (key, text) => set((s) => ({ notes: { ...s.notes, [key]: text } })),

      recordQuiz: (a) =>
        set((s) => ({
          quizAttempts: [...s.quizAttempts, { ...a, at: new Date().toISOString() }].slice(-500),
          activity: bump(s.activity),
        })),

      recordSubmission: (sub) =>
        set((s) => ({
          submissions: [...s.submissions, { ...sub, at: new Date().toISOString() }].slice(-300),
          activity: bump(s.activity),
        })),

      completeQuest: (islandId, questId, extra) => {
        const s = get();
        const key = questKey(islandId, questId);
        const island = ISLAND_MAP[islandId];
        const quest = island.quests.find((q) => q.id === questId)!;
        const isQuiz = quest.checkpoint.type === 'quiz';
        const now = Date.now();
        // every pass defeats the monster again, replays included (completeQuest only runs on a pass)
        const dk = defeatKey(islandId, quest.boss ? 'boss' : 'minion');
        const defeats = { ...s.defeats, [dk]: (s.defeats[dk] ?? 0) + 1 };
        if (s.completed[key]) {
          // a passed replay of a cleared quiz, a quiz boss included, also rolls the Inn (project bosses never do)
          const replayInn = isQuiz && extra?.score !== undefined && rollInn();
          set({ defeats, ...(replayInn ? { innOffer: { islandId, afterQuestId: questId, rolledAt: new Date(now).toISOString() } } : {}) });
          return null;
        }
        const before = s.completed;
        // only score and repo are stored; `perfect` is a one-off input to the bonus
        const { perfect: _perfect, ...stored } = extra ?? {};
        const after: Completed = { ...before, [key]: { at: new Date(now).toISOString(), ...stored } };
        let gained = questXp(quest);
        let islandCompleted: Island | undefined;
        let unlocked: Island[] = [];
        if (isIslandComplete(after, island)) {
          islandCompleted = island;
          gained += XP.islandBonus;
          unlocked = newlyUnlockedBy(before, after, islandId);
        }
        const oldLevel = levelInfo(s.xp).level;
        const newLevel = levelInfo(s.xp + gained).level;
        // purifying an area is the only full heal; the Inn roll is skipped on that clear
        const inn = isQuiz && !islandCompleted && rollInn();
        const activity = bump(s.activity);
        const award = goldAward(quest, { perfect: !!extra?.perfect, streakDays: streak(activity, s.restDays).current });
        set({
          completed: after,
          xp: s.xp + gained,
          gold: Math.min(GOLD_CAP, s.gold + award.total),
          defeats,
          // earned is recorded in full even when GOLD_CAP clamps the purse
          goldStats: { ...s.goldStats, quests: s.goldStats.quests + award.base, bonus: s.goldStats.bonus + award.perfect + award.streak },
          activity,
          ...(islandCompleted
            ? {
                hp: HP_MAX,
                // regeneration stays paused if a battle is somehow still open
                hpAt: s.hpAt === null ? null : now,
                chests: withChests(s.chests, after),
                merchant: { islandId, arrivedAt: now },
                // Iron Will: no potion was drunk in any battle of this area (tracked from persist v5)
                ...(s.potionAreas[islandId] ? {} : { ironWill: { ...s.ironWill, [islandId]: true as const } }),
              }
            : {}),
          ...(inn ? { innOffer: { islandId, afterQuestId: questId, rolledAt: new Date(now).toISOString() } } : {}),
          celebration: {
            islandId,
            questId,
            questTitle: quest.title,
            xp: gained,
            gold: award.base,
            ...(award.perfect + award.streak > 0 ? { bonus: { perfect: award.perfect, streak: award.streak, streakDays: award.streakDays } } : {}),
            ...(islandCompleted
              ? { merchant: { islandId, moved: merchantActive(s.merchant, now) && s.merchant!.islandId !== islandId } }
              : {}),
            islandCompleted,
            unlocked,
            levelUp: newLevel > oldLevel ? newLevel : undefined,
            ...(islandCompleted ? { hpRestored: true } : {}),
            ...(inn ? { inn: true } : {}),
          },
        });
        return award;
      },

      startBattle: (key, drawn) => {
        const s = get();
        const now = Date.now();
        // "no minimum HP", but HP never sits at 0 outside a battle; revive defensively
        const hp = hpNow(s, now).value || HP_REVIVE;
        set({
          hp,
          hpAt: null,
          battle: { key, startedAt: now, shield: s.items.shield > 0 },
          innOffer: null, // the Inn expires when the next quiz battle starts
          lastDraw: { ...s.lastDraw, [key]: drawn },
          hintsBought: {}, // D13a: hints are paid for again on every attempt
        });
      },

      takeHit: (range, critical = false) => {
        const s = get();
        if (s.battle?.shield && s.items.shield > 0) {
          // the shield is spent only when it actually deflects; no damage is rolled
          set({ items: { ...s.items, shield: s.items.shield - 1 }, battle: { ...s.battle, shield: false } });
          return { damage: 0, hp: hpNow(s).value, defeated: false, deflected: true, critical };
        }
        // a charged question is a critical: the top of the range, no roll
        const damage = critical ? range.max : rollMissDamage(range);
        const hp = Math.max(0, hpNow(s).value - damage);
        // persisted straight away so a refresh can't undo or re-roll the damage
        const area = s.battle?.key.split('/')[0];
        set({
          hp,
          hpAt: s.hpAt === null ? null : Date.now(),
          ...(hp <= 0 && area ? { battleStats: bumpStat(s.battleStats, area, { kos: 1 }) } : {}),
        });
        return { damage, hp, defeated: hp <= 0, deflected: false, critical };
      },

      knockOut: () => {
        const s = get();
        const lost = hpNow(s).value;
        const area = s.battle?.key.split('/')[0];
        // persisted before the blow is seen, like any hit, so a refresh can't undo it
        set({ hp: 0, hpAt: s.hpAt === null ? null : Date.now(), ...(area ? { battleStats: bumpStat(s.battleStats, area, { kos: 1 }) } : {}) });
        return lost;
      },

      drinkPotion: () => {
        const s = get();
        const hp = hpNow(s).value;
        if (!s.battle) return { result: 'no-battle' as const, healed: 0, hp };
        if (s.items.potion <= 0) return { result: 'none' as const, healed: 0, hp };
        if (hp >= HP_MAX) return { result: 'full' as const, healed: 0, hp };
        const next = Math.min(HP_MAX, hp + POTION_HP);
        // hpAt stays null while the battle pauses regeneration
        set({
          hp: next,
          hpAt: s.hpAt === null ? null : Date.now(),
          items: { ...s.items, potion: s.items.potion - 1 },
          potionAreas: { ...s.potionAreas, [s.battle.key.split('/')[0]]: true },
        });
        return { result: 'ok' as const, healed: next - hp, hp: next };
      },

      restInTent: () => {
        const s = get();
        if (s.battle || s.hpAt === null) return 'in-battle';
        if (s.items.tent <= 0) return 'none';
        const now = Date.now();
        if (hpNow(s, now).value >= HP_MAX && mpNow(s, now).value >= mpMaxFor(s.xp)) return 'full';
        set({ ...innRestore(s, now), items: { ...s.items, tent: s.items.tent - 1 } });
        return 'ok';
      },

      drinkEther: () => {
        const s = get();
        const now = Date.now();
        const m = mpNow(s, now);
        const max = mpMaxFor(s.xp);
        if (s.items.ether <= 0) return { result: 'none' as const, restored: 0, mp: m.value };
        if (m.value >= max) return { result: 'full' as const, restored: 0, mp: m.value };
        const next = Math.min(max, m.value + ETHER_MP);
        set({ mp: next, mpAt: m.at ?? now, items: { ...s.items, ether: s.items.ether - 1 } });
        return { result: 'ok' as const, restored: next - m.value, mp: next };
      },

      buyItem: (id, seller = 'shop') => {
        const s = get();
        if (seller === 'merchant' && !merchantActive(s.merchant, Date.now())) {
          set({ merchant: null });
          return 'gone';
        }
        const price = priceOf(id, seller);
        const r = canBuy(s.gold, s.items, id, price);
        if (r !== 'ok') return r;
        set({
          gold: s.gold - price,
          items: { ...s.items, [id]: s.items[id] + 1 },
          purchases: s.purchases + 1,
          purchaseLog: logPurchase(s.purchaseLog, { item: id, price, seller, at: new Date().toISOString() }),
          goldStats: { ...s.goldStats, spent: s.goldStats.spent + price },
        });
        return 'ok';
      },

      recordAnswer: (qk, qid, right, hinted) =>
        set((s) => {
          const k = weakKey(qk, qid);
          return { weak: { ...s.weak, [k]: applyAnswer(s.weak[k], right, hinted, Date.now()) } };
        }),

      noteDraw: (key, drawn) => set((s) => ({ lastDraw: { ...s.lastDraw, [key]: drawn } })),

      // a finished training session is real study, so it keeps the streak alive
      finishTraining: () => set((s) => ({ activity: bump(s.activity) })),

      expireMerchant: () => {
        const s = get();
        if (s.merchant && !merchantActive(s.merchant, Date.now())) set({ merchant: null });
      },

      endBattle: () => {
        const s = get();
        if (!s.battle && s.hpAt !== null && s.hp > 0) return; // nothing to close
        // a knockout wakes up at 25 HP; regeneration continues from there
        set({ hp: s.hp > 0 ? s.hp : HP_REVIVE, hpAt: Date.now(), battle: null });
      },

      fleeBattle: () => {
        const s = get();
        if (s.battle && s.hp > 0) set({ battleStats: bumpStat(s.battleStats, s.battle.key.split('/')[0], { flees: 1 }) });
        get().endBattle();
      },

      noteFreeHint: (islandId) => set((s) => ({ battleStats: bumpStat(s.battleStats, islandId, { freeHints: 1 }) })),

      spendMp: (cost) => {
        const s = get();
        const m = mpNow(s);
        if (m.value < cost) return false;
        set({ mp: m.value - cost, mpAt: m.at ?? Date.now() });
        return true;
      },

      buyHint: (hintKey) => {
        if (get().hintsBought[hintKey]) return 'owned';
        if (!get().spendMp(HINT_COST)) return 'no-mp';
        const area = (get().battle?.key ?? hintKey).split('/')[0];
        set((s) => ({
          hintsBought: { ...s.hintsBought, [hintKey]: true },
          battleStats: bumpStat(s.battleStats, area, { hints: 1, hintMp: HINT_COST }),
        }));
        return 'ok';
      },

      redeemInn: () => {
        const s = get();
        if (!s.innOffer) return false;
        set({ ...innRestore(s, Date.now()), innOffer: null });
        return true;
      },

      openChest: (islandId) => {
        const s = get();
        if (s.chests[islandId] !== CHEST_CLOSED) return false;
        // the area's Tome is read from the island's content; the chest only records that it was opened
        set({
          chests: { ...s.chests, [islandId]: new Date().toISOString() },
          restTokens: Math.min(REST_TOKENS_MAX, s.restTokens + 1),
        });
        return true;
      },

      applyCampfire: () => {
        const s = get();
        const days = campfireDays(s.activity, s.restDays, s.restTokens);
        if (!days.length) return [];
        set({
          restTokens: s.restTokens - days.length,
          restDays: { ...s.restDays, ...Object.fromEntries(days.map((d) => [d, true as const])) },
        });
        return days;
      },

      setMenuCursor: (menuCursor) => set({ menuCursor }),
      showToast: (text) => set({ toast: { id: Date.now(), text } }),
      dismissToast: () => set({ toast: null }),
      markBadgesSeen: (ids) => set((s) => ({ badgesSeen: { ...s.badgesSeen, ...Object.fromEntries(ids.map((id) => [id, true as const])) } })),
      markDialogueSeen: (id) => set((s) => ({ dialoguesSeen: { ...s.dialoguesSeen, [id]: true } })),
      setUiSkin: (uiSkin) => set({ uiSkin }),
      setSpriteStyle: (spriteStyle) => set({ spriteStyle }),
      setTextSpeed: (textSpeed) => set({ textSpeed }),
      forgetDialogue: (id) =>
        set((s) => {
          const { [id]: _gone, ...rest } = s.dialoguesSeen;
          return { dialoguesSeen: rest };
        }),
      requestMenu: () => set({ menuRequest: true }),
      clearMenuRequest: () => set({ menuRequest: false }),
      noteBackup: () => set({ lastBackupAt: new Date().toISOString() }),

      startTimer: (key) => {
        if (get().timer) get().stopTimer();
        set({ timer: { key, startedAt: Date.now() } });
      },
      stopTimer: () => {
        const t = get().timer;
        if (!t) return;
        const perDay = splitSession(t.startedAt, Date.now());
        set((s) => {
          const activity = { ...s.activity };
          for (const [day, m] of Object.entries(perDay)) activity[day] = (activity[day] ?? 0) + m;
          return { timer: null, activity };
        });
      },
      addMinutes: (minutes) => set((s) => ({ activity: bump(s.activity, Math.max(0, minutes)) })),
      dismissCelebration: () => set({ celebration: null }),

      importData: (json, opts) => {
        const save = parseSaveJson(json);
        return { snapshot: overwrite('import', opts?.force, () => applySave(save)) };
      },
      restoreSnapshot: (id, opts) => {
        const payload = readSnapshot(id);
        if (payload === null) throw new Error('That snapshot is gone.');
        const save = parseSaveJson(payload);
        // `keep` stops the snapshot being restored from being evicted by the one taken now
        return { snapshot: overwrite('restore', opts?.force, () => applySave(save), id) };
      },
      // sound, window style, sprite style and text speed are preferences and survive a reset
      reset: (opts) => ({
        snapshot: overwrite('reset', opts?.force, () =>
          set((s) => ({
            ...initial,
            goldStats: { ...EMPTY_GOLD_STATS },
            sound: s.sound,
            uiSkin: s.uiSkin,
            spriteStyle: s.spriteStyle,
            textSpeed: s.textSpeed,
          })),
        ),
      }),
    }),
    {
      name: 'dev-odyssey-save',
      version: STORE_VERSION,
      migrate: (persisted, version) => {
        const s = persisted as Partial<State>;
        // v2: adventure theme; the old sea-themed default name becomes "Hero"
        if (version < 2 && s.name === 'Voyager') s.name = 'Hero';
        // v3: classic JRPG layer (HP/MP, Inn, chests, Campfire, seen-flags)
        if (version < 3) {
          const completed = s.completed ?? {};
          const now = Date.now();
          s.badgesSeen = earnedBadges({
            completed,
            quizAttempts: s.quizAttempts ?? [],
            submissions: s.submissions ?? [],
            activity: s.activity ?? {},
          });
          // players with progress have already met the world: skip the intro
          s.dialoguesSeen = Object.keys(completed).length ? { intro: true } : {};
          s.hp = HP_MAX;
          s.hpAt = now;
          s.mp = mpMaxFor(s.xp ?? 0);
          s.mpAt = now;
          s.battle = null;
          s.innOffer = null;
          s.lastDraw = {};
          s.lastBackupAt = null;
          s.chests = withChests({}, completed);
          s.restTokens = 0;
          s.restDays = {};
          s.uiSkin = 'classic';
          s.spriteStyle = 'auto';
        }
        // v4: gold and items; progress made before gold existed is paid out once
        if (version < 4) {
          const grant = retroGold(s.completed ?? {});
          s.gold = grant;
          s.items = { ...EMPTY_INVENTORY };
          s.battle = null; // a v3 battle has no shield flag
          pendingRetroGrant = grant;
        }
        // v5: weak spots, ether, merchant and shop badges. A shallow merge would leave items.ether undefined, so rebuild it.
        if (version < 5) {
          s.items = parseInventory(s.items);
          // items only come from the shop, so what is owned is a lower bound for First Purchase
          s.purchases = s.items.potion + s.items.ether + s.items.shield + s.items.tent;
          s.weak = {};
          s.merchant = null;
          s.potionAreas = {};
          s.ironWill = {};
        }
        // v6: stats, defeats, purchase log and gold ledger. Every step is `??=` or guarded, so running it twice
        // (an old tab can write `version: 5` back over v6 data) neither wipes nor re-seeds anything.
        if (version < 6) {
          const completed = s.completed ?? {};
          s.defeats ??= deriveDefeats(completed, s.quizAttempts ?? [], s.submissions ?? []);
          s.battleStats ??= {};
          s.purchaseLog ??= [];
          if (!isRecord(s.goldStats)) {
            // below v4 the grant above is an exact figure; otherwise only an estimate is possible
            s.goldStats =
              version < 4
                ? { ...EMPTY_GOLD_STATS, retro: s.gold ?? 0 }
                : { ...EMPTY_GOLD_STATS, estimate: estimateEarned(completed, s.gold ?? 0) };
          }
          if (s.trackedSince === undefined) {
            s.trackedSince = Object.keys(completed).length || (s.gold ?? 0) > 0 ? new Date().toISOString() : null;
          }
        }
        return s as State;
      },
      // a future arrival time (clock moved back) is clamped so the merchant can't stay for longer than 48 h
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<State>) };
        if (merged.merchant) merged.merchant = { ...merged.merchant, arrivedAt: Math.min(Date.now(), merged.merchant.arrivedAt) };
        // a shallow merge leaves nested sub-fields missing in older saves, so rebuild them
        merged.goldStats = parseGoldStats(merged.goldStats);
        merged.battleStats = parseBattleStats(merged.battleStats);
        merged.defeats = parseDefeats(merged.defeats);
        merged.purchaseLog = parsePurchaseLog(merged.purchaseLog);
        merged.textSpeed = parseTextSpeed(merged.textSpeed);
        return merged;
      },
      storage: createJSONStorage(() => guardedLocalStorage),
      // session-only fields stay out of localStorage
      partialize: ({ celebration: _c, menuCursor: _m, hintsBought: _h, toast: _t, menuRequest: _r, ...rest }) => rest,
    },
  ),
);

/** The Save Scroll object: shared by the export file and by snapshots. Tokens and preferences stay out. */
export function buildSave(s: State) {
  return {
    app: 'dev-odyssey',
    version: STORE_VERSION,
    name: s.name,
    avatar: s.avatar,
    xp: s.xp,
    completed: s.completed,
    quizAttempts: s.quizAttempts,
    submissions: s.submissions,
    activity: s.activity,
    notes: s.notes,
    hp: s.hp,
    // null (paused in battle) is exported as "now"
    hpAt: s.hpAt ?? Date.now(),
    mp: s.mp,
    mpAt: s.mpAt,
    innOffer: s.innOffer,
    chests: s.chests,
    restTokens: s.restTokens,
    restDays: s.restDays,
    gold: s.gold,
    items: s.items,
    weak: s.weak,
    merchant: s.merchant,
    purchases: s.purchases,
    potionAreas: s.potionAreas,
    ironWill: s.ironWill,
    defeats: s.defeats,
    battleStats: s.battleStats,
    purchaseLog: s.purchaseLog,
    goldStats: s.goldStats,
    trackedSince: s.trackedSince,
  };
}

export const exportSave = (): string => JSON.stringify(buildSave(useStore.getState()), null, 2);

/* ---------- overwrite paths (import, reset, restore) ---------- */

function parseSaveJson(json: string) {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('This file does not look like a Dev Odyssey save.');
  }
  if (!isRecord(data) || !isRecord(data.completed)) throw new Error('This file does not look like a Dev Odyssey save.');
  return parseSave(data);
}

/** Replace the save with a parsed one. githubToken, sound, skins, text speed and dialogues are not part of a save, so they stay. */
function applySave(save: ReturnType<typeof parseSave>) {
  useStore.setState((s) => {
    // areas already cleared in the file must not replay their purification animation
    const purifiedSeen = { ...s.purifiedSeen };
    for (const i of ISLANDS) if (isIslandComplete(save.completed, i)) purifiedSeen[i.id] = true;
    return {
      ...save,
      purifiedSeen,
      // badges earned in the file are not news
      badgesSeen: earnedBadges(save),
      battle: null,
      lastDraw: {},
      hintsBought: {},
      timer: null,
      celebration: null,
    };
  });
}

/** Snapshot the current save (skipped when there is nothing to lose). Exposed for the dev hooks. */
export function snapshotNow(reason: SnapshotReason, keep?: string): SnapStatus {
  const s = useStore.getState();
  const nothing =
    s.xp === 0 && s.gold === 0 && !Object.keys(s.completed).length && !Object.keys(s.activity).length && !Object.values(s.notes).some((n) => n.trim());
  if (nothing) return 'skipped';
  const res = writeSnapshot(
    { reason, version: STORE_VERSION, summary: { name: s.name, level: levelInfo(s.xp).level, quests: countCompleted(s.completed), gold: s.gold } },
    JSON.stringify(buildSave(s)),
    keep,
  );
  return res.ok ? 'ok' : 'failed';
}

/** Snapshot first, then overwrite. A failed snapshot aborts before anything changes unless `force` is set. */
function overwrite(reason: SnapshotReason, force: boolean | undefined, run: () => void, keep?: string): SnapStatus {
  // bank a running timer so its minutes are part of the snapshot
  useStore.getState().stopTimer();
  const status = snapshotNow(reason, keep);
  if (status === 'failed' && !force) throw new SnapshotFailedError();
  run();
  return status;
}
