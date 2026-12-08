import type { PhaseBudgetRow } from './allocation';

// The «المخصص مقابل المصروف» chart of the budget per phase (S15.2; FR-FIN-11; owner's decision of 8 Dec 2026, change
// register). Pure: it turns the budget plan's rows into bar fills, so the screen only draws them (rule R5).
// Drawn like the design prototype's own chart (S15.1 «توزيع مصروفات نوفمبر»): one thin bar per row. Here the full bar is
// the phase's allocation and the fill is the share of it spent, stopping at the full bar; spending past the allocation is
// told by FR-FIN-11's warning, not by a longer bar. A fill is a share of the bar's width (0–100), not money.

export interface PhaseChartBar {
  phaseId: string;
  /** Share of the allocation spent, 0–100 (stops at 100); null when the phase has no allocation (or a zero one). */
  fillPct: number | null;
  /** FR-FIN-11's warning (spent > allocated × (1 + D5)), copied from the plan so the chart and the list agree. */
  over: boolean;
}

export interface PhaseChart {
  bars: PhaseChartBar[];
}

/**
 * @param rows the budget plan's rows, in plan order. A phase with no allocation and nothing spent has nothing to show and
 *   is left out; the list under the chart still names it.
 */
export function phaseChart(rows: readonly PhaseBudgetRow[]): PhaseChart {
  const bars = rows
    .filter((r) => (r.allocated !== null && r.allocated.gt(0)) || r.spent.gt(0))
    .map((r): PhaseChartBar => {
      if (r.allocated === null || !r.allocated.gt(0)) return { phaseId: r.phaseId, fillPct: null, over: r.over };
      const share = r.spent.times(100).dividedBy(r.allocated).toDecimalPlaces(1);
      return { phaseId: r.phaseId, fillPct: share.gt(100) ? 100 : share.toNumber(), over: r.over };
    });
  return { bars };
}
