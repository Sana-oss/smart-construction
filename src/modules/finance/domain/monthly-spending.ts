import { addMoney, money, type Money, type MoneyInput } from '@/shared-kernel';
import { monthOf, type MonthRange } from './expense-list';

// The «الصرف شهرًا بشهر» chart of the project budget (S15.1 «ميزانية المشروع»; FR-FIN-05; owner's decision of 8 Dec 2026,
// change register: «see what suits this section», not bound to the prototype). It answers «when did my money go?», next to
// the per-phase chart (where it went, S15.2) and the price chart (what a material cost, FR-MAT-09).
// Pure: it sums the expenses per month and sizes the columns, so the screen only draws them (rule R5).
// Recorded expenses only: the money spent before using the app has no date, so it is in the budget card, not here.
// No forecast: the chart stops at the current month, which is not finished and is marked as such.

/** How many months the chart shows, the current one included. */
export const CHART_MONTHS = 6;

export interface MonthColumn {
  /** "YYYY-MM" */
  month: string;
  total: Money;
  /** The total in thousands of dinars, one decimal ("12.5", "3", "0"), for the label over the column. */
  thousands: string;
  /** Height of the column, 0–100, as a share of the highest month. */
  heightPct: number;
  /** The month that contains today: not finished yet. */
  current: boolean;
}

export interface MonthlySpending {
  /** Oldest first, CHART_MONTHS of them, the last one the current month. */
  columns: MonthColumn[];
  /** The dates the chart covers (from <= paid_on < to). */
  range: MonthRange;
  /** Spent so far in the current month. */
  thisMonth: Money;
  /**
   * The average of the finished months, counted from the first of them with an expense (a project that started three
   * months ago is not averaged over six). Null when no finished month in the window has an expense.
   */
  average: Money | null;
  /** How many finished months the average covers. */
  averageMonths: number;
  /** False when no expense at all falls in the window: the screen says so instead of drawing empty columns. */
  any: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12" minus 2 -> "2026-10". */
function monthsBack(yearMonth: string, back: number): string {
  const index = Number(yearMonth.slice(0, 4)) * 12 + (Number(yearMonth.slice(5, 7)) - 1) - back;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** The CHART_MONTHS months that end with the month of `today` ("YYYY-MM-DD", the date in Libya). */
export function chartRange(today: string): MonthRange {
  const current = monthOf(today);
  return { from: `${monthsBack(current.from.slice(0, 7), CHART_MONTHS - 1)}-01`, to: current.to };
}

/**
 * @param expenses the date and amount of every expense paid in chartRange(today); any outside it are ignored.
 * @param today the date in Libya ("YYYY-MM-DD").
 */
export function monthlySpending(expenses: readonly { paidOn: string; amountLyd: MoneyInput }[], today: string): MonthlySpending {
  const range = chartRange(today);
  const currentMonth = monthOf(today).from.slice(0, 7);
  const months = Array.from({ length: CHART_MONTHS }, (_, i) => monthsBack(currentMonth, CHART_MONTHS - 1 - i));

  const sums = new Map<string, Money>(months.map((m) => [m, money('0')]));
  for (const e of expenses) {
    const key = e.paidOn.slice(0, 7);
    const sum = sums.get(key);
    if (sum) sums.set(key, addMoney(sum, e.amountLyd));
  }

  const totals = months.map((m) => sums.get(m)!);
  const highest = totals.reduce((a, b) => (b.gt(a) ? b : a), money('0'));
  const columns = months.map(
    (m, i): MonthColumn => ({
      month: m,
      total: totals[i]!,
      thousands: totals[i]!.dividedBy(1000).toDecimalPlaces(1).toString(),
      heightPct: highest.isZero() ? 0 : totals[i]!.times(100).dividedBy(highest).toDecimalPlaces(1).toNumber(),
      current: m === currentMonth,
    }),
  );

  const finished = totals.slice(0, -1);
  const start = finished.findIndex((t) => t.gt(0));
  const counted = start === -1 ? [] : finished.slice(start);
  return {
    columns,
    range,
    thisMonth: totals[totals.length - 1]!,
    average: counted.length === 0 ? null : addMoney('0', ...counted).dividedBy(counted.length).toDecimalPlaces(3),
    averageMonths: counted.length,
    any: highest.gt(0),
  };
}
