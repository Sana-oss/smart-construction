// The «المخصص مقابل المصروف» chart of the budget per phase (design S15.2; FR-FIN-11; owner's decision of 8 Dec 2026,
// change register). Server Component: the bar lengths come from the finance domain (phaseChart); this file only draws
// them (rule R5). Plain HTML and CSS, no chart library: light on a weak network and easy to explain.
// Each phase gets one track: an outlined box is its allocation, the filled bar inside it is what was spent. A phase over
// its allocation (FR-FIN-11) gets a striped bar AND the word «تجاوز», so the warning does not rely on colour alone.
// Screen readers hear one sentence per phase with the amounts; the bars themselves are hidden from them.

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

  return (
    <figure className={styles.chart} aria-labelledby="phase-chart-title">
      <figcaption>
        <strong id="phase-chart-title" className={styles.chartTitle}>
          {t.title}
        </strong>
        <span className={styles.chartLegend} aria-hidden="true">
          <span>
            <i className={styles.keyAllocated} /> {t.legendAllocated}
          </span>
          <span>
            <i className={styles.keySpent} /> {t.legendSpent}
          </span>
          <span>
            <i className={styles.keyOver} /> {t.legendOver}
          </span>
        </span>
      </figcaption>

      <ul className={styles.chartRows}>
        {chart.bars.map((bar) => {
          const row = rowOf(bar.phaseId);
          const name = phaseName(bar.phaseId);
          const allocated = row?.allocated ? formatAmount(row.allocated) : null;
          return (
            <li key={bar.phaseId} className={styles.chartRow}>
              <span className={styles.visuallyHidden}>{t.rowLabel(name, allocated, formatAmount(row?.spent ?? '0'))}</span>
              <span className={styles.chartName} aria-hidden="true">
                {name}
                {bar.over && <b className={styles.chartOverTag}>{t.overTag}</b>}
              </span>
              <span className={styles.chartTrack} aria-hidden="true">
                {bar.allocatedPct !== null && <span className={styles.chartAllocated} style={width(bar.allocatedPct)} />}
                <span className={styles.chartSpent} data-over={bar.over || undefined} style={width(bar.spentPct)} />
              </span>
            </li>
          );
        })}
      </ul>

      <p className={styles.chartScale}>{t.scale(formatAmount(chart.scale))}</p>
    </figure>
  );
}
