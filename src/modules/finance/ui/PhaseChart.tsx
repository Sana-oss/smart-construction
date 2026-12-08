// The «المخصص مقابل المصروف» chart of the budget per phase (S15.2; FR-FIN-11; owner's decision of 8 Dec 2026, change
// register). Server Component: the fills come from the finance domain (phaseChart) and the amounts from the plan; this
// file only draws them (rule R5). Plain HTML and CSS, no chart library.
// Drawn like the design prototype's own chart (S15.1 «توزيع مصروفات نوفمبر»): a card with a title and a note, then per
// row the name and the amount on one line above a thin rounded bar. Here the full bar is the phase's allocation and the
// fill what was spent. A phase over its allocation (FR-FIN-11) gets a striped fill AND the word «تجاوز», so the warning
// does not rely on colour alone. Screen readers hear one sentence per phase with the amounts; the bars are hidden from them.

import type { CSSProperties } from 'react';
import { formatAmount } from '@/shared-kernel';
import type { BudgetView } from '../application/budget-plan';
import { budgetTextAr } from './messages.ar';
import styles from './expense.module.css';

const t = budgetTextAr.phases.chart;

interface Props {
  view: BudgetView;
  /** Phase names come from the projects module (the page passes them in). */
  phaseName: (id: string) => string;
}

const width = (pct: number): CSSProperties => ({ inlineSize: `${pct}%` });

export function PhaseChart({ view, phaseName }: Props) {
  const { chart, plan } = view;
  if (chart.bars.length === 0) return null;
  const rowOf = (id: string) => plan.rows.find((r) => r.phaseId === id);
  // The note explains the bar; when no phase has an allocation there is no bar to explain (owner's request, 8 Dec 2026).
  const anyBar = chart.bars.some((b) => b.fillPct !== null);

  return (
    <section className={styles.chart} aria-labelledby="phase-chart-title">
      <h2 id="phase-chart-title" className={styles.chartTitle}>
        {t.title}
      </h2>
      {anyBar && <p className={styles.chartNote}>{t.subtitle}</p>}

      <ul className={styles.chartRows}>
        {chart.bars.map((bar) => {
          const row = rowOf(bar.phaseId);
          const name = phaseName(bar.phaseId);
          const spent = formatAmount(row?.spent ?? '0');
          const allocated = bar.fillPct !== null && row?.allocated ? formatAmount(row.allocated) : null;
          return (
            <li key={bar.phaseId} className={styles.chartRow}>
              <span className={styles.visuallyHidden}>{t.rowLabel(name, allocated, spent)}</span>
              <span className={styles.chartLine} aria-hidden="true">
                <span className={styles.chartName}>
                  {name}
                  {bar.over && <b className={styles.chartOverTag}>{t.overTag}</b>}
                </span>
                <span className={styles.chartAmount}>
                  <bdi dir="ltr">{spent}</bdi> <small>{allocated !== null ? t.ofAllocation(allocated) : t.noAllocation}</small>
                </span>
              </span>
              {bar.fillPct !== null && (
                <span className={styles.chartTrack} aria-hidden="true">
                  <i data-over={bar.over || undefined} style={width(bar.fillPct)} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
