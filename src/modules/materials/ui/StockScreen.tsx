// Stock count of every line (design S25.1 «جرد المتبقي»; 3.23 slice 1; FR-MAT-07). Server Component: every number comes from
// the materials domain (stockCountResult); this file only displays it (rule R5). The comparison with what was bought shows
// only to someone who may see money (the purchases are money, 0035).

import Link from 'next/link';
import { formatAmount } from '@/shared-kernel';
import type { StockOverview } from '../application/stock';
import { BackIcon } from './icons';
import { stockTextAr } from './messages.ar';
import { MATERIALS_PATH, stockItemPath } from './routes';
import styles from './materials.module.css';

const t = stockTextAr;
const dayMonthAr = (ts: string) => new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', timeZone: 'Africa/Tripoli' }).format(new Date(ts));

export function StockScreen({ overview }: { overview: StockOverview }) {
  const { lines } = overview;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={MATERIALS_PATH} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        <p className={styles.hint}>{t.intro}</p>
        {overview.overLines > 0 && (
          <p role="status" className={styles.errorSummary}>
            {t.overCount(overview.overLines)}
          </p>
        )}
        {lines.length === 0 ? (
          <div className={styles.empty}>
            <strong>{t.empty}</strong>
            <p>{t.emptyNote}</p>
          </div>
        ) : (
          <section aria-labelledby="stock-title">
            <h2 id="stock-title" className={styles.label}>
              {t.counted(overview.countedLines, lines.length)}
            </h2>
            <ul className={styles.list} aria-label={t.title}>
              {lines.map(({ item, latest, result }) => (
                <li key={item.id} className={styles.listRow}>
                  <Link href={stockItemPath(item.id)} className={`${styles.rowText} ${styles.rowLink}`} aria-label={t.open(item.material)}>
                    <strong>{item.material}</strong>
                    <small>{latest ? t.lastCount(formatAmount(latest.remainingQty), item.unit, dayMonthAr(latest.countedAt)) : t.notCounted}</small>
                  </Link>
                  {result?.isOverAllowance && <span className={styles.rowValue}>{t.overShort(formatAmount(result.overBy), item.unit)}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
