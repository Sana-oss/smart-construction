import { money, type Money } from '@/shared-kernel';
import type { PhaseBudgetRow } from './allocation';

// The «المخصص مقابل المصروف» chart of the budget per phase (design S15.2; FR-FIN-11; owner's decision of 8 Dec 2026,
// change register). Pure: it turns the budget plan's rows into bar lengths, so the screen only draws them (rule R5).
// Every bar is measured against the same scale, the largest allocation or spending of any phase, so the phases can be
// compared with each other. A length is a share of the chart's width (0–100), not money: a plain number is fine here.

export interface PhaseChartBar {
  phaseId: string;
  /** Length of the allocation bar, 0–100; null when the phase has no allocation. */
  allocatedPct: number | null;
  /** Length of the spending bar, 0–100. */
  spentPct: number;
  /** FR-FIN-11's warning (spent > allocated × (1 + D5)), copied from the plan so the chart and the list agree. */
  over: boolean;
}

export interface PhaseChart {
  bars: PhaseChartBar[];
  /** The amount a full-width bar stands for. Zero when there is nothing to draw. */
  scale: Money;
}

/** One decimal is enough for a bar's length on a phone screen. */
const lengthOf = (amount: Money, scale: Money): number => amount.times(100).dividedBy(scale).toDecimalPlaces(1).toNumber();

/**
 * @param rows the budget plan's rows, in plan order. A phase with no allocation and nothing spent has nothing to show and
 *   is left out; the list under the chart still names it.
 */
export function phaseChart(rows: readonly PhaseBudgetRow[]): PhaseChart {
  const shown = rows.filter((r) => r.allocated !== null || r.spent.gt(0));
  const scale = shown.reduce((max, r) => {
    const biggest = r.allocated !== null && r.allocated.gt(r.spent) ? r.allocated : r.spent;
    return biggest.gt(max) ? biggest : max;
  }, money('0'));
  if (!scale.gt(0)) return { bars: [], scale };
  return {
    scale,
    bars: shown.map((r) => ({
      phaseId: r.phaseId,
      allocatedPct: r.allocated === null ? null : lengthOf(r.allocated, scale),
      spentPct: lengthOf(r.spent, scale),
      over: r.over,
    })),
  };
}
