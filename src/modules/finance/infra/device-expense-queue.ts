import { deviceStore } from '@/platform/offline/device-store';
import type { QueuedExpense } from '../domain/offline-expense';

// The waiting expenses on the phone (3.20), in the platform's IndexedDB store. Browser only. The rules (who sends what,
// what a refusal does) are the domain's (offline-expense.ts); this file only reads and writes.

const lastSyncKey = (userId: string) => `last-sync:${userId.toLowerCase()}`;

export const deviceExpenseQueue = {
  list: () => deviceStore.getAll<QueuedExpense>('expense_queue'),
  save: (entry: QueuedExpense) => deviceStore.put('expense_queue', entry),
  remove: (clientOpId: string) => deviceStore.remove('expense_queue', clientOpId),
  /** ISO timestamp of this user's last successful send on this phone, or null. */
  lastSync: async (userId: string) => (await deviceStore.get<string>('meta', lastSyncKey(userId))) ?? null,
  setLastSync: (userId: string, iso: string) => deviceStore.put('meta', iso, lastSyncKey(userId)),
};
