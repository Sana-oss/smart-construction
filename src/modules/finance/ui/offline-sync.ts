// The sync on the phone (3.20): sends the waiting expenses, one by one, oldest first, when the signal returns. Browser only.
// One send at a time (a second call waits for the first). A refusal marks the expense refused (domain afterSend); no connection
// stops the round and tries again later. Every change tells the screens (an event) and updates the count read on sign-out.

import { OFFLINE_WAITING_KEY } from '@/platform/offline/device-store';
import { afterSend, syncSummary, toSend, type QueuedExpense, type SendOutcome } from '../domain/offline-expense';
import { deviceExpenseQueue } from '../infra/device-expense-queue';
import { sendQueuedExpenseAction } from './offline-actions';

/** Fired on window whenever the waiting expenses change. */
export const OFFLINE_CHANGED_EVENT = 'rk-offline-changed';

export function announceChange(userId: string, entries: QueuedExpense[]) {
  try {
    localStorage.setItem(OFFLINE_WAITING_KEY, String(syncSummary(entries, userId).waiting));
  } catch {
    /* private mode: the warning on sign-out just does not count */
  }
  window.dispatchEvent(new Event(OFFLINE_CHANGED_EVENT));
}

let running: Promise<number> | null = null;

/** Sends this user's waiting expenses. Returns how many were stored in this round. */
export function flushQueue(userId: string): Promise<number> {
  running ??= (async () => {
    let stored = 0;
    try {
      const all = await deviceExpenseQueue.list();
      for (const entry of toSend(all, userId)) {
        let outcome: SendOutcome;
        try {
          outcome = await sendQueuedExpenseAction({ clientOpId: entry.clientOpId, userId: entry.userId, projectId: entry.projectId, values: entry.values });
        } catch {
          outcome = { kind: 'unreachable' }; // the request itself failed: no signal
        }
        const next = afterSend(entry, outcome);
        if (next === null) {
          await deviceExpenseQueue.remove(entry.clientOpId);
          stored += 1;
        } else {
          await deviceExpenseQueue.save(next);
        }
        if (outcome.kind === 'unreachable') break; // try the rest later
      }
      if (stored > 0) await deviceExpenseQueue.setLastSync(userId, new Date().toISOString());
      announceChange(userId, await deviceExpenseQueue.list());
    } finally {
      running = null;
    }
    return stored;
  })();
  return running;
}
