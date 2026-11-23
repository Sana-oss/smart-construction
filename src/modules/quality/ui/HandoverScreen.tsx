// A phase's handover list «تسليم المرحلة» (3.23 slice 2; FR-PRJ-06; master reference §3.23 a). Five items from one template,
// 'unreviewed' until a named engineer approves it; only the «after photos» item needs a photo. The owner and the engineer
// create and tick it; the contractor reads it. Finishing the phase without it is allowed after the owner confirms (D2).
// Server Component: the progress comes from the quality domain (checklistProgress); this file only displays it (rule R5).

import Link from 'next/link';
import type { HandoverView } from '../application/checklists';
import { createHandoverAction } from './checklist-actions';
import { BackIcon } from './icons';
import { checklistTextAr, handoverTextAr as t } from './messages.ar';
import { checkItemPath } from './routes';
import styles from './quality.module.css';

interface Props {
  phase: { id: string; name: string };
  view: HandoverView;
  backHref: string;
  /** May this user create and tick the list (the owner, the engineer)? */
  canWrite: boolean;
  /** The stock count (materials), when its feature is on. */
  stockHref: string | null;
  notice?: 'saved' | null;
}

export function HandoverScreen({ phase, view, backHref, canWrite, stockHref, notice = null }: Props) {
  const { detail } = view;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={checklistTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle(phase.name)}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {notice === 'saved' && (
          <p role="status" className={styles.info}>
            {t.saved}
          </p>
        )}
        <p className={styles.hint}>{t.intro}</p>
        {!detail ? (
          <div className={styles.empty}>
            <strong>{t.empty}</strong>
            <p>{t.emptyNote}</p>
          </div>
        ) : (
          <>
            {detail.checklist.templateStatus === 'unreviewed' && (
              <p className={styles.hint}>
                <span className={styles.tag}>{checklistTextAr.unreviewed}</span>
              </p>
            )}
            {detail.progress.complete ? <p className={styles.info}>{t.completed}</p> : <p className={styles.hint}>{t.progress(detail.progress.checked, detail.progress.total)}</p>}
            <ul className={styles.list} aria-label={t.title}>
              {detail.items.map((item) => (
                <li key={item.id} className={styles.listRow}>
                  {canWrite ? (
                    <Link href={checkItemPath(detail.checklist.id, item.id)} className={`${styles.rowText} ${styles.rowLink}`} aria-label={checklistTextAr.list.open(item.text)}>
                      <strong>{item.text}</strong>
                      <small>{item.note ?? ' '}</small>
                    </Link>
                  ) : (
                    <span className={styles.rowText}>
                      <strong>{item.text}</strong>
                      <small>{item.note ?? ' '}</small>
                    </span>
                  )}
                  <span className={styles.rowValue}>{checklistTextAr.handoverResult[item.result ?? 'none']}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {!canWrite && <p className={styles.hint}>{t.readOnly}</p>}
        {stockHref && (
          <Link href={stockHref} className={styles.quickLink}>
            <span className={styles.rowText}>
              <strong>{t.stockLink}</strong>
              <small>{t.stockLinkNote}</small>
            </span>
          </Link>
        )}
        <p className={styles.hint}>{t.disclaimer}</p>
        <p className={styles.hint}>{checklistTextAr.engineerNote}</p>
      </div>

      {!detail && canWrite && (
        <div className={styles.actions}>
          <form action={createHandoverAction.bind(null, phase.id)}>
            <button type="submit" className={styles.primary}>
              {t.create}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
