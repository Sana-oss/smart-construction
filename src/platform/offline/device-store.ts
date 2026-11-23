// A small key-value store on the phone (IndexedDB), for what must survive with no signal (3.20). Browser only. No library:
// the few calls the app needs, wrapped in promises. One database, three stores: 'expense_queue' (keyed by client_op_id), 'meta'
// (small values such as the last successful sync) and, since version 2 (3.20 slice 2), 'receipts' (the compressed receipt photo of
// a waiting expense, a Blob, keyed by the same client_op_id). Nothing secret is kept here: only what the user typed or picked.

const DB_NAME = 'rakeeza-offline';
const DB_VERSION = 2;
export type DeviceStoreName = 'expense_queue' | 'meta' | 'receipts';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('expense_queue')) db.createObjectStore('expense_queue', { keyPath: 'clientOpId' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
      if (!db.objectStoreNames.contains('receipts')) db.createObjectStore('receipts');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(store: DeviceStoreName, mode: IDBTransactionMode, body: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = body(tx.objectStore(store));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const deviceStore = {
  getAll: <T>(store: DeviceStoreName) => run<T[]>(store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>),
  get: <T>(store: DeviceStoreName, key: string) => run<T | undefined>(store, 'readonly', (s) => s.get(key) as IDBRequest<T | undefined>),
  /** Adds or replaces. For 'meta' give the key; 'expense_queue' takes it from the value (clientOpId). */
  put: (store: DeviceStoreName, value: unknown, key?: string) => run(store, 'readwrite', (s) => (key === undefined ? s.put(value) : s.put(value, key))).then(() => undefined),
  remove: (store: DeviceStoreName, key: string) => run(store, 'readwrite', (s) => s.delete(key)).then(() => undefined),
};

/** The page caches of the service worker (public/sw.js): they hold pages with the user's project names, so they are cleared on sign-out. */
export const OFFLINE_PAGES_CACHE = 'rk-pages-v1';
/** The app's scripts and styles kept by the service worker (the same for everyone; never cleared on sign-out). */
export const OFFLINE_ASSETS_CACHE = 'rk-assets-v1';
/** localStorage: how many expenses wait on this phone for the signed-in user (kept up to date by the sync; read on sign-out). */
export const OFFLINE_WAITING_KEY = 'rk-offline-waiting';
/** localStorage: the user whose pages are cached; another user signing in clears them. */
export const OFFLINE_USER_KEY = 'rk-offline-user';

/** Removes the cached pages (sign-out, or another user). Never throws: no cache API, nothing to clear. */
export async function clearOfflinePages(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') await caches.delete(OFFLINE_PAGES_CACHE);
  } catch {
    /* nothing cached */
  }
}

/** How many expenses wait on this phone (0 when unknown). Never throws. */
export function waitingOnDevice(): number {
  try {
    return Number(localStorage.getItem(OFFLINE_WAITING_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}
