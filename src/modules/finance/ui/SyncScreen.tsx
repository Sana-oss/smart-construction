'use client';

// «حالة المزامنة» (design S33.1; 3.20). What waits on THIS phone for the signed-in user: the expenses kept with no signal,
// waiting or refused, and the last successful send. Client Component: the waiting expenses live on the phone (IndexedDB),
// not in the database, so the page reads them in the browser. The counts come from the domain (syncSummary).

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { syncSummary, type SyncSummary } from '../domain/offline-expense';
import { deviceExpenseQueue } from '../infra/device-expense-queue';
import { expenseTextAr, offlineTextAr as t } from './messages.ar';
import { announceChange, flushQueue, OFFLINE_CHANGED_EVENT } from './offline-sync';
import styles from './expense.module.css';

const dateTimeAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Tripoli' }).format(new Date(iso));

export function SyncScreen({ userId, homeHref }: { userId: string; homeHref: string }) {
  const [summary, setSummary] = useState<SyncSummary | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [sending, setSending] = useState(false);

  const read = useCallback(async () => {
    const [all, last] = await Promise.all([deviceExpenseQueue.list().catch(() => []), deviceExpenseQueue.lastSync(userId).catch(() => null)]);
    setSummary(syncSummary(all, userId));
    setLastSync(last);
  }, [userId]);

  useEffect(() => {
    const onNet = () => setOnline(navigator.onLine);
    onNet();
    void read();
    const onChange = () => void read();
    window.addEventListener(OFFLINE_CHANGED_EVENT, onChange);
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    return () => {
      window.removeEventListener(OFFLINE_CHANGED_EVENT, onChange);
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
    };
  }, [read]);

  async function sendNow() {
    setSending(true);
    await flushQueue(userId).catch(() => 0);
    setSending(false);
    await read();
  }

  async function remove(clientOpId: string, title: string) {
    if (!window.confirm(t.deleteConfirm(title))) return;
    await deviceExpenseQueue.remove(clientOpId);
    announceChange(userId, await deviceExpenseQueue.list());
  }

  const pending = summary ? summary.waiting + summary.refused : 0;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        <div className={styles.summaryCard} role="status">
          <small>{online ? t.online : t.offline}</small>
          <strong>{t.changes(summary?.waiting ?? 0)}</strong>
          <p>{t.lastSync(lastSync ? dateTimeAr(lastSync) : null)}</p>
        </div>

        {summary && summary.entries.length === 0 ? (
          <div className={styles.empty}>
            <strong>{t.empty}</strong>
            <p>{t.emptyNote}</p>
          </div>
        ) : (
          <ul className={styles.list} aria-label={t.subtitle}>
            {summary?.entries.map((e) => (
              <li key={e.clientOpId} className={styles.listRow}>
                <span className={styles.rowText}>
                  <strong>{e.values.title}</strong>
                  <small>
                    <bdi dir="ltr">{e.values.currency ? e.values.originalAmount : e.values.amount}</bdi> {e.values.currency || expenseTextAr.lyd} ·{' '}
                    {e.status === 'refused' && e.reason ? `${t.reason[e.reason]} ${t.reenter}` : [t.savedOnDevice, e.hasReceipt ? t.withReceipt : null, t.attempts(e.attempts)].filter(Boolean).join(' · ')}
                  </small>
                </span>
                <span className={styles.rowValue}>
                  {e.status === 'refused' ? t.refused : t.waiting}
                  {e.status === 'refused' && (
                    <button type="button" className={styles.linkButton} aria-label={t.deleteLabel(e.values.title)} onClick={() => void remove(e.clientOpId, e.values.title)}>
                      {t.delete}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className={styles.list}>
          <div className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>{t.refusedCount}</strong>
              <small>{summary && summary.refused > 0 ? t.refusedNote(summary.refused) : t.noRefused}</small>
            </span>
            <span className={styles.rowValue}>{summary?.refused ?? 0}</span>
          </div>
        </div>
        <p className={styles.hint}>{t.context}</p>
      </div>

      <div className={styles.actions}>
        {pending > 0 && summary!.waiting > 0 && (
          <button type="button" className={styles.primary} onClick={() => void sendNow()} disabled={sending || !online}>
            {sending ? t.sending : t.sendNow}
          </button>
        )}
        <Link href={homeHref} className={styles.secondary}>
          {t.back}
        </Link>
      </div>
    </main>
  );
}
