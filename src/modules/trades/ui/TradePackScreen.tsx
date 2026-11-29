// One trade pack in one phase (3.22 slice 1; FR-TRD-01, FR-TRD-02; design S29.2). Shows the pack's common mistakes, its review status
// and source, and either the link to its inspection list (applied) or the apply form. Links to the quantity calculators and, for those
// who may see money, to contracts and payments (S29.2 «ربط الحزمة بعقد ودفعات»; the link itself is slice 2).

import Link from 'next/link';
import type { PhasePackView } from '../application/packs';
import { ApplyPackForm } from './ApplyPackForm';
import { BackIcon } from './icons';
import { tradesTextAr as t } from './messages.ar';
import styles from './trades.module.css';

interface Props {
  phase: { id: string; name: string };
  view: PhasePackView;
  backHref: string;
  /** May this user apply packs (the owner, the engineer)? */
  canApply: boolean;
  checklistHref: string | null;
  calculatorsHref: string;
  contractsHref: string | null;
}

export function TradePackScreen({ phase, view, backHref, canApply, checklistHref, calculatorsHref, contractsHref }: Props) {
  const { pack, state } = view;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{pack.title}</h1>
          <p className={styles.subtitle}>{t.packSubtitle(phase.name)}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        <p className={styles.hint}>
          {pack.status === 'unreviewed' ? (
            <span className={styles.tag}>{t.unreviewed}</span>
          ) : (
            t.reviewed(pack.reviewedBy ?? '', pack.reviewedOn ?? '')
          )}
        </p>

        <section aria-labelledby="pack-list">
          <h2 id="pack-list" className={styles.sectionTitle}>
            {t.checklistTitle}
          </h2>
          <div className={styles.list}>
            <div className={styles.row}>
              <span className={styles.rowText}>
                <strong>{state.kind === 'not_applied' ? t.notApplied : state.kind === 'complete' ? t.complete : t.progress(state.checked, state.total)}</strong>
                {checklistHref && <small>{t.notPermission}</small>}
              </span>
            </div>
          </div>
          {checklistHref && (
            <p>
              <Link href={checklistHref} className={styles.secondary}>
                {t.openList}
              </Link>
            </p>
          )}
        </section>

        <section aria-labelledby="pack-mistakes">
          <h2 id="pack-mistakes" className={styles.sectionTitle}>
            {t.mistakesTitle}
          </h2>
          <ul className={styles.list}>
            {pack.mistakes.map((m) => (
              <li key={m} className={styles.item}>
                {m}
              </li>
            ))}
          </ul>
          {pack.source && <p className={styles.hint}>{t.source(pack.source)}</p>}
        </section>

        <nav className={styles.list} aria-label={t.title}>
          <Link href={calculatorsHref} className={styles.row}>
            <span className={styles.rowText}>
              <strong>{t.calculators}</strong>
            </span>
          </Link>
          {contractsHref && (
            <Link href={contractsHref} className={styles.row}>
              <span className={styles.rowText}>
                <strong>{t.contracts}</strong>
              </span>
            </Link>
          )}
        </nav>
        {!checklistHref && !canApply && <p className={styles.hint}>{t.readOnly}</p>}
        <p className={styles.hint}>{t.engineerNote}</p>
      </div>

      {!checklistHref && canApply && (
        <div className={styles.actions}>
          <ApplyPackForm trade={pack.trade} phaseId={phase.id} />
        </div>
      )}
    </main>
  );
}
