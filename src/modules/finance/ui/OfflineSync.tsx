'use client';

// Runs in every page (root layout) while the feature flag 'offline' is on (3.20, R6). It shows nothing. It:
//   * installs the service worker (public/sw.js) that keeps the quick-expense and sync pages on the phone, and keeps those pages
//     fresh while there is a signal; with the flag off it removes the worker and its caches, so nothing stays behind;
//   * clears the cached pages when another user signs in on this phone (they hold the previous user's project names);
//   * sends the waiting expenses when the page opens, when the signal returns, and every 30 seconds while some wait.

import { useEffect } from 'react';
import { clearOfflinePages, OFFLINE_ASSETS_CACHE, OFFLINE_PAGES_CACHE, OFFLINE_USER_KEY } from '@/platform/offline/device-store';
import { deviceExpenseQueue } from '../infra/device-expense-queue';
import { syncSummary } from '../domain/offline-expense';
import { announceChange, flushQueue } from './offline-sync';
import { EXPENSE_NEW_PATH, SYNC_PATH } from './routes';

/** The pages kept on the phone for use with no signal. */
const OFFLINE_PAGES = [EXPENSE_NEW_PATH, SYNC_PATH];

/** Keeps the offline pages and the app files they load (put directly in the worker's caches, public/sw.js). */
async function warmPages() {
  const cache = await caches.open(OFFLINE_PAGES_CACHE);
  const assets = await caches.open(OFFLINE_ASSETS_CACHE);
  // Every app file this page actually loaded (some are loaded by scripts, not listed in the page): on an offline page they are
  // what it needs to work with no signal.
  if (OFFLINE_PAGES.includes(location.pathname)) {
    const loaded = performance
      .getEntriesByType('resource')
      .map((e) => new URL(e.name))
      .filter((u) => u.origin === location.origin && u.pathname.startsWith('/_next/static/'))
      .map((u) => u.pathname + u.search);
    await Promise.all(loaded.map((f) => assets.add(f).catch(() => undefined)));
  }
  for (const path of OFFLINE_PAGES) {
    const res = await fetch(path, { credentials: 'same-origin' });
    if (!res.ok || res.redirected) continue; // signed out, or no project: nothing to keep
    const html = await res.clone().text();
    await cache.put(path, res);
    // The page's scripts and styles, so the page works (not only shows) with no signal.
    const files = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? []);
    await Promise.all([...files].map((f) => assets.add(f).catch(() => undefined)));
  }
}

/** enabled: the flag 'offline'; null = unknown (signed out): the worker is left as it is. */
export function OfflineSync({ enabled, userId }: { enabled: boolean | null; userId: string | null }) {
  useEffect(() => {
    if (enabled === null || !('serviceWorker' in navigator)) return;
    if (!enabled) {
      // Flag off: remove the worker and what it kept.
      void navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister())));
      void clearOfflinePages();
      return;
    }
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !userId) return;
    let stopped = false;
    // Another user on this phone: the cached pages are not theirs.
    try {
      if (localStorage.getItem(OFFLINE_USER_KEY) !== userId) {
        void clearOfflinePages();
        localStorage.setItem(OFFLINE_USER_KEY, userId);
      }
    } catch {
      /* private mode */
    }
    const sync = async () => {
      if (stopped || !navigator.onLine) return;
      await flushQueue(userId).catch(() => 0);
    };
    void (async () => {
      announceChange(userId, await deviceExpenseQueue.list().catch(() => []));
      await sync();
      if (navigator.onLine) await navigator.serviceWorker?.ready.then(() => warmPages()).catch(() => undefined);
    })();
    const onOnline = () => void sync();
    window.addEventListener('online', onOnline);
    const timer = window.setInterval(async () => {
      const waiting = syncSummary(await deviceExpenseQueue.list().catch(() => []), userId).waiting;
      if (waiting > 0) void sync();
    }, 30_000);
    return () => {
      stopped = true;
      window.removeEventListener('online', onOnline);
      window.clearInterval(timer);
    };
  }, [enabled, userId]);

  return null;
}
