import { exportSave, useStore } from '../store';
import { countCompleted } from './game';
import { SnapshotFailedError } from './snapshots';
import type { Completed } from './game';

const WEEK_MS = 7 * 86_400_000;

/** Write a Save Scroll (the JSON backup) to disk and remember when. */
export function downloadSave() {
  const blob = new Blob([exportSave()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `dev-odyssey-save-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  // revoke after the browser has started the download
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  useStore.getState().noteBackup();
}

/**
 * The save crystal glows when a backup is due: never backed up with 3 or more quests cleared,
 * or more than 7 days since the last backup with new clears since.
 */
export function isBackupDue(completed: Completed, lastBackupAt: string | null, now = Date.now()): boolean {
  if (!lastBackupAt) return countCompleted(completed) >= 3;
  const last = Date.parse(lastBackupAt);
  if (!Number.isFinite(last)) return countCompleted(completed) >= 3;
  if (now - last <= WEEK_MS) return false;
  return Object.values(completed).some((c) => Date.parse(c.at) > last);
}

/**
 * Run an overwrite (import, reset or restore) that snapshots first. If storage is too full to keep a snapshot,
 * ask before going ahead without one. Returns whether the action ran; any other error is rethrown.
 */
export function guarded(run: (force: boolean) => void, verb: 'Import' | 'Reset' | 'Restore'): boolean {
  try {
    run(false);
    return true;
  } catch (e) {
    if (!(e instanceof SnapshotFailedError)) throw e;
    if (!confirm(`Browser storage is full, so no snapshot of your current save could be kept. ${verb} anyway? Export a Save Scroll first if you're unsure.`)) return false;
    run(true);
    return true;
  }
}
