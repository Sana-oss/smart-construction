// The «الصرف شهرًا بشهر» chart of the project budget (S15.1; owner's decision of 8 Dec 2026, change register: «see what
// suits this section», not bound to the prototype). Server Component: the sums, the column heights and the average come
// from the finance domain (monthlySpending); this file only draws them (rule R5). Plain HTML and CSS, no chart library.
// Designed with the ui-ux-pro-max skill: monthly totals are separate sums, so columns (one per month), not a line that would
// suggest spending flows between them; one colour for one series; the current month, not finished, is striped AND said
// in words. Right to left: the oldest month at the right, like the reading order (as in the price chart).
// Screen readers hear the two sentences and one line per month; the columns are hidden from them.

import type { CSSProperties } from 'react';
import { formatAmount } from '@/shared-kernel';
import { CHART_MONTHS, type MonthlySpending } from '../domain/monthly-spending';
import { budgetTextAr } from './messages.ar';
import styles from './expense.module.css';

const t = budgetTextAr.overview.months;

const monthAr = (yearMonth: string) =>
  new Intl.DateTimeFormat('ar-LY', { month: 'long', timeZone: 'Africa/Tripoli' }).format(new Date(`${yearMonth}-15T12:00:00Z`));

const height = (pct: number): CSSProperties => ({ blockSize: `${pct}%` });

export function MonthlyChart({ spending }: { spending: MonthlySpending }) {
  return (
    <section className={styles.chart} aria-labelledby="months-chart-title">
      <h2 id="months-chart-title" className={styles.chartTitle}>
        {t.title}
      </h2>

      {!spending.any ? (
        <p className={styles.chartNote}>{t.empty(CHART_MONTHS)}</p>
      ) : (
        <>
          <p className={styles.monthsSummary}>
            {t.thisMonth(formatAmount(spending.thisMonth))}
            {spending.average !== null && (
              <>
                <br />
                {t.average(formatAmount(spending.average), spending.averageMonths)}
              </>
            )}
          </p>

          <ul className={styles.visuallyHidden}>
            {spending.columns.map((c) => (
              <li key={c.month}>{t.column(monthAr(c.month), formatAmount(c.total), c.current)}</li>
            ))}
          </ul>

          <div className={styles.monthsPlot} aria-hidden="true">
            {spending.columns.map((c) => (
              <div key={c.month} className={styles.monthsCol}>
                {/* An empty month shows its flat line only; a «0» over it would draw the eye to nothing. */}
                <span className={styles.monthsValue}>{c.heightPct === 0 ? ' ' : c.thousands}</span>
                <span className={styles.monthsBar}>
                  <i data-current={c.current || undefined} data-empty={c.heightPct === 0 || undefined} style={height(c.heightPct)} />
                </span>
                <span className={styles.monthsName}>{monthAr(c.month)}</span>
              </div>
            ))}
          </div>

          <p className={styles.chartNote}>{t.unit}</p>
          <p className={styles.chartNote}>{t.recordedOnly}</p>
        </>
      )}
    </section>
  );
}
