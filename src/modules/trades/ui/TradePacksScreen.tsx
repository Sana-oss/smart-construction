// The trade packs of one phase «حزم التشطيب» (3.22 slice 1; FR-TRD-01, FR-TRD-02; design S29.1). Server Component: the state of each
// pack comes from the trades domain (packState); this file only displays it. The design's per-pack budget is slice 2.

import Link from 'next/link';
import type { PhasePackView } from '../application/packs';
import { BackIcon } from './icons';
import { tradesTextAr as t } from './messages.ar';
import { tradePackPath } from './routes';
import styles from './trades.module.css';

interface Props {
  phase: { id: string; name: string };
  packs: PhasePackView[];
  backHref: string;
}

const stateAr = (v: PhasePackView) =>
  v.state.kind === 'not_applied' ? t.notApplied : v.state.kind === 'complete' ? t.complete : t.progress(v.state.checked, v.state.total);

export function TradePacksScreen({ phase, packs, backHref }: Props) {
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle(phase.name)}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        <p className={styles.hint}>{t.intro}</p>
        <nav className={styles.list} aria-label={t.title}>
          {packs.map((v) => (
            <Link key={v.pack.trade} href={tradePackPath(v.pack.trade, phase.id)} className={styles.row}>
              <span className={styles.rowText}>
                <strong>{v.pack.title}</strong>
                <small>{stateAr(v)}</small>
              </span>
              {v.pack.status === 'unreviewed' && <span className={styles.tag}>{t.unreviewed}</span>}
            </Link>
          ))}
        </nav>
        <p className={styles.info}>{t.notPermission}</p>
        <p className={styles.hint}>{t.engineerNote}</p>
      </div>
    </main>
  );
}
