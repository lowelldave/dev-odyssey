import { ISLAND_MAP } from '../data';
import { ITEM_ORDER, type ItemId, type Seller, retroGold } from './items';
// type-only: game.ts re-exports items, so a value import from game would be a cycle
import type { Completed } from './game';

/* ---------- battle stats ---------- */

export interface AreaBattleStats {
  hints: number;
  hintMp: number;
  freeHints: number;
  kos: number;
  flees: number;
}
export const EMPTY_AREA_STATS: AreaBattleStats = { hints: 0, hintMp: 0, freeHints: 0, kos: 0, flees: 0 };
const STAT_KEYS = Object.keys(EMPTY_AREA_STATS) as (keyof AreaBattleStats)[];

export const bumpStat = (
  all: Record<string, AreaBattleStats>,
  islandId: string,
  patch: Partial<AreaBattleStats>,
): Record<string, AreaBattleStats> => {
  const cur = all[islandId] ?? EMPTY_AREA_STATS;
  const next = { ...cur };
  for (const k of STAT_KEYS) next[k] = cur[k] + (patch[k] ?? 0);
  return { ...all, [islandId]: next };
};

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseBattleStats(v: unknown): Record<string, AreaBattleStats> {
  const out: Record<string, AreaBattleStats> = {};
  if (!isRec(v)) return out;
  for (const [id, raw] of Object.entries(v)) {
    if (!ISLAND_MAP[id] || !isRec(raw)) continue;
    out[id] = { hints: count(raw.hints), hintMp: count(raw.hintMp), freeHints: count(raw.freeHints), kos: count(raw.kos), flees: count(raw.flees) };
  }
  return out;
}

export const totalStats = (all: Record<string, AreaBattleStats>): AreaBattleStats => {
  const t = { ...EMPTY_AREA_STATS };
  for (const a of Object.values(all)) for (const k of STAT_KEYS) t[k] += a[k];
  return t;
};

/* ---------- gold ledger ---------- */

export interface GoldStats {
  quests: number;
  bonus: number;
  retro: number;
  estimate: number;
  spent: number;
}
export const EMPTY_GOLD_STATS: GoldStats = { quests: 0, bonus: 0, retro: 0, estimate: 0, spent: 0 };

/** Per-field defaults: the guard against a shallow merge leaving a sub-field undefined. */
export function parseGoldStats(v: unknown): GoldStats {
  const r = isRec(v) ? v : {};
  return { quests: count(r.quests), bonus: count(r.bonus), retro: count(r.retro), estimate: count(r.estimate), spent: count(r.spent) };
}

export const estimateEarned = (completed: Completed, gold: number) => Math.max(retroGold(completed), gold);
export const goldEarnedTotal = (g: GoldStats) => g.quests + g.bonus + g.retro + g.estimate;

/* ---------- purchases ---------- */

export interface Purchase {
  item: ItemId;
  price: number;
  seller: Seller;
  at: string;
}
export const PURCHASE_LOG_MAX = 100;
export const logPurchase = (log: Purchase[], p: Purchase): Purchase[] => [...log, p].slice(-PURCHASE_LOG_MAX);

export function parsePurchaseLog(v: unknown): Purchase[] {
  if (!Array.isArray(v)) return [];
  const out: Purchase[] = [];
  for (const p of v) {
    if (!isRec(p)) continue;
    const item = ITEM_ORDER.find((id) => id === p.item);
    const seller = p.seller === 'shop' || p.seller === 'merchant' ? p.seller : undefined;
    if (!item || !seller || typeof p.at !== 'string' || typeof p.price !== 'number' || !Number.isInteger(p.price) || p.price < 0) continue;
    out.push({ item, price: p.price, seller, at: p.at });
  }
  return out.slice(-PURCHASE_LOG_MAX);
}
