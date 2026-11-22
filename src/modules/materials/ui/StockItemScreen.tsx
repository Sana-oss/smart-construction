// One line's stock count (design S25.1; 3.23 slice 1; FR-MAT-07): the newest count, consumed against allowed (for someone who
// sees money), the surplus to carry, the form to count again, and the history. Server Component: every number comes from
// the materials domain (stockCountResult); this file only displays it (rule R5). A warning never blocks (decision D2).

import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatAmount } from '@/shared-kernel';
import type { StockItem } from '../application/stock';
import { ConfirmActionButton } from './ConfirmActionButton';
import { BackIcon } from './icons';
import { stockTextAr } from './messages.ar';
import { deleteStockCountAction, recordStockCountAction } from './stock-actions';
import { STOCK_PATH } from './routes';
import { StockCountForm } from './StockCountForm';
import styles from './materials.module.css';

const t = stockTextAr;
const dateTimeAr = (ts: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Tripoli' }).format(new Date(ts));

export type StockNotice = 'saved' | 'deleted' | 'not_deleted' | null;

interface Props {
  stock: StockItem;
  phases: { id: string; name: string }[];
  /** The owner and the engineer count (0038). */
  canCount: boolean;
  /** The owner (and the old editor) deletes any count; the engineer his own. */
  canDeleteAny: boolean;
  userId: string;
  /** Does this user see money? Otherwise the comparison with purchases is not shown. */
  withMoney: boolean;
  notice?: StockNotice;
}

export function StockItemScreen({ stock, phases, canCount, canDeleteAny, userId, withMoney, notice = null }: Props) {
  const { item, latest, result, surplus, history } = stock;
  const phaseName = (id: string | null) => (id ? phases.find((p) => p.id === id)?.name : undefined);
  const qty = (v: Parameters<typeof formatAmount>[0]) => (
    <>
      <bdi dir="ltr">{formatAmount(v)}</bdi> {item.unit}
    </>
  );
  const row = (title: string, note: ReactNode, value: ReactNode) => (
    <li className={styles.listRow}>
      <span className={styles.rowText}>
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
      <span className={styles.rowValue}>{value}</span>
    </li>
  );
  const noticeText = { saved: t.saved, deleted: t.deleted, not_deleted: t.notDeleted };

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={STOCK_PATH} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{item.material}</h1>
          <p className={styles.subtitle}>{t.itemSubtitle(phaseName(item.phaseId) ?? null)}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {notice && (
          <p role="status" className={notice === 'not_deleted' ? styles.errorSummary : styles.info}>
            {noticeText[notice]}
          </p>
        )}

        <div className={styles.summaryCard}>
          <small>{t.remaining}</small>
          <strong>{latest ? qty(latest.remainingQty) : t.notCounted}</strong>
          {latest && <p>{dateTimeAr(latest.countedAt)}</p>}
        </div>

        {result && (
          <>
            {result.isOverAllowance && (
              <p role="status" className={styles.errorSummary}>
                {t.over(formatAmount(result.overBy), item.unit)}
              </p>
            )}
            {result.countAbovePurchases && (
              <p role="status" className={styles.errorSummary}>
                {t.aboveBought}
              </p>
            )}
            <ul className={styles.list} aria-label={t.consumed}>
              {row(t.consumed, t.consumedNote, qty(result.consumedQty))}
              {row(t.allowed, '', qty(result.allowedQty))}
            </ul>
          </>
        )}
        {latest && !withMoney && <p className={styles.hint}>{t.moneyHidden}</p>}
        {latest && surplus && <p className={styles.info}>{t.surplus(formatAmount(latest.remainingQty), item.unit)}</p>}

        {canCount ? (
          <StockCountForm action={recordStockCountAction.bind(null, item.id)} unit={item.unit} phases={phases} defaultPhaseId={item.phaseId} />
        ) : (
          <p className={styles.hint}>{t.readOnly}</p>
        )}

        <section aria-labelledby="history-title">
          <h2 id="history-title" className={styles.label}>
            {t.history}
          </h2>
          {history.length === 0 ? (
            <p className={styles.hint}>{t.noHistory}</p>
          ) : (
            <ul className={styles.list} aria-label={t.history}>
              {history.map((c) => (
                <li key={c.id} className={styles.listRow}>
                  <span className={styles.rowText}>
                    <strong>{dateTimeAr(c.countedAt)}</strong>
                    <small>{[c.countedBy === userId ? t.byYou : null, phaseName(c.phaseId)].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className={styles.rowValue}>
                    <bdi dir="ltr">{formatAmount(c.remainingQty)}</bdi> {item.unit}
                    {(canDeleteAny || (canCount && c.countedBy === userId)) && (
                      <ConfirmActionButton
                        action={deleteStockCountAction.bind(null, item.id, c.id)}
                        label={t.delete}
                        ariaLabel={t.deleteLabel(dateTimeAr(c.countedAt))}
                        confirm={t.deleteConfirm}
                      />
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
