import { useSyncExternalStore } from 'react';

export type SnapshotReason = 'import' | 'reset' | 'restore';

export interface SnapshotMeta {
  id: string;
  at: string;
  reason: SnapshotReason;
  version: number;
  bytes: number;
  summary: { name: string; level: number; quests: number; gold: number };
}

export const SNAPSHOT_MAX = 3;
export const SNAP_INDEX = 'dev-odyssey-snapshots';
const SNAP_PREFIX = 'dev-odyssey-snapshot:';
export const snapKey = (id: string) => `${SNAP_PREFIX}${id}`;

export class SnapshotFailedError extends Error {
  constructor() {
    super('Browser storage is full, so no snapshot could be kept.');
    this.name = 'SnapshotFailedError';
  }
}

export const isQuotaError = (e: unknown): boolean =>
  e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22);

const REASONS: SnapshotReason[] = ['import', 'reset', 'restore'];

/* ---------- raw storage (private mode can throw on any access) ---------- */

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const remove = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* nothing to do */
  }
};

const isMeta = (m: unknown): m is SnapshotMeta => {
  if (typeof m !== 'object' || m === null) return false;
  const r = m as Record<string, unknown>;
  const s = r.summary as Record<string, unknown> | undefined;
  return (
    typeof r.id === 'string' &&
    typeof r.at === 'string' &&
    REASONS.includes(r.reason as SnapshotReason) &&
    typeof r.version === 'number' &&
    typeof r.bytes === 'number' &&
    typeof s === 'object' &&
    s !== null &&
    typeof s.name === 'string' &&
    typeof s.level === 'number' &&
    typeof s.quests === 'number' &&
    typeof s.gold === 'number'
  );
};

/** The index as stored, newest first; rows without a data key are dropped. */
function readIndex(): SnapshotMeta[] {
  const raw = read(SNAP_INDEX);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isMeta).filter((m) => read(snapKey(m.id)) !== null);
  } catch {
    return [];
  }
}

/** Throws on a quota error; callers decide how to react. */
const writeIndex = (list: SnapshotMeta[]) => localStorage.setItem(SNAP_INDEX, JSON.stringify(list));

/* ---------- change notification for useSnapshots ---------- */

const listeners = new Set<() => void>();
let cache: SnapshotMeta[] = [];
let cacheRaw: string | null | undefined;
const emit = () => {
  cacheRaw = undefined;
  for (const l of listeners) l();
};

/** Newest first. Orphan data keys (no index row) are removed. */
export function listSnapshots(): SnapshotMeta[] {
  const list = readIndex();
  try {
    const known = new Set(list.map((m) => snapKey(m.id)));
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(SNAP_PREFIX) && !known.has(k)) localStorage.removeItem(k);
    }
  } catch {
    /* ignore */
  }
  return list;
}

export function readSnapshot(id: string): string | null {
  return read(snapKey(id));
}

/** Removes the oldest snapshot except `except`. Returns false when nothing could be dropped. */
export function dropOldestSnapshot(except?: string): boolean {
  const list = readIndex();
  const victim = [...list].reverse().find((m) => m.id !== except);
  if (!victim) return false;
  remove(snapKey(victim.id));
  try {
    writeIndex(list.filter((m) => m.id !== victim.id));
  } catch {
    // the index is tiny; if even this fails the row is dropped on the next read (its data key is gone)
  }
  emit();
  return true;
}

export function deleteSnapshot(id: string): void {
  remove(snapKey(id));
  try {
    writeIndex(readIndex().filter((m) => m.id !== id));
  } catch {
    /* the row disappears on the next read, because its data key is gone */
  }
  emit();
}

/**
 * Store a snapshot, trimming to SNAPSHOT_MAX (never evicting `keep`). On a quota error the oldest other
 * snapshot is dropped and the write retried until none are left.
 */
export function writeSnapshot(
  meta: Omit<SnapshotMeta, 'id' | 'at' | 'bytes'>,
  payload: string,
  keep?: string,
): { ok: boolean; dropped: number } {
  const full: SnapshotMeta = { ...meta, id: Date.now().toString(36), at: new Date().toISOString(), bytes: payload.length };
  let dropped = 0;
  for (;;) {
    try {
      localStorage.setItem(snapKey(full.id), payload);
      let list = [full, ...readIndex().filter((m) => m.id !== full.id)];
      // trim from the oldest end, skipping `keep`
      while (list.length > SNAPSHOT_MAX) {
        const victim = [...list].reverse().find((m) => m.id !== keep && m.id !== full.id);
        if (!victim) break;
        remove(snapKey(victim.id));
        list = list.filter((m) => m.id !== victim.id);
        dropped++;
      }
      writeIndex(list);
      emit();
      return { ok: true, dropped };
    } catch (e) {
      remove(snapKey(full.id));
      if (!isQuotaError(e) || !dropOldestSnapshot(keep)) return { ok: false, dropped };
      dropped++;
    }
  }
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === SNAP_INDEX || e.key.startsWith(SNAP_PREFIX)) emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
};

/** A stable reference between changes, as useSyncExternalStore requires. */
const getSnapshot = (): SnapshotMeta[] => {
  const raw = read(SNAP_INDEX);
  if (cacheRaw === raw) return cache;
  cacheRaw = raw;
  cache = readIndex();
  return cache;
};

export function useSnapshots(): SnapshotMeta[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
