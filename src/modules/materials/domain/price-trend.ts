import { money, subMoney, type Money } from '@/shared-kernel';
import type { PriceRecord } from './price';

// FR-MAT-09: the chart of what the owner PAID for one material over time (design S24.2 «تاريخ سعر …»; priority 4; owner's
// decision of 8 Dec 2026, change register). Pure: it picks the points and places them, so the screen only draws (rule R5).
// Recorded prices only: no forecast, no trend line into the future (3.10). Supplier quotes are offers, not payments, so they
// stay out of the line; the list under the chart still shows them.
// Design guidance (ui-ux-pro-max, chart «Trend Over Time»): a line chart, and with fewer than 4 points a summary instead,
// because a line through two or three points suggests a trend that is not there.

/** Fewer paid prices than this: the screen shows the change in words, without a line. */
export const MIN_CHART_POINTS = 4;

export interface PricePoint {
  recordedOn: string;
  priceLyd: Money;
  /** Position on the time axis, 0 (first day) – 100 (last day), by the days between them. */
  xPct: number;
  /** Position on the price axis, 0 (lowest price) – 100 (highest); 50 when every price is the same. */
  yPct: number;
}

export interface PriceTrend {
  /** One point per day (the price recorded last that day), oldest first. */
  points: PricePoint[];
  /** points.length >= MIN_CHART_POINTS */
  chart: boolean;
  first: PricePoint | null;
  last: PricePoint | null;
  low: Money | null;
  high: Money | null;
  /** last − first; null with fewer than two points. */
  change: Money | null;
  /** The change as a percent of the first price, one decimal; null with fewer than two points or a first price of 0. */
  changePct: number | null;
  direction: 'up' | 'down' | 'flat' | null;
}

const DAY_MS = 86_400_000;
const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
const oneDecimal = (n: Money) => n.toDecimalPlaces(1).toNumber();

/** @param records one material and unit (as priceHistory returns them), in any order. */
export function priceTrend(records: readonly PriceRecord[]): PriceTrend {
  // The last payment recorded each day stands for that day (a second entry the same day is a correction or a later buy).
  const byDay = new Map<string, PriceRecord>();
  for (const r of records) {
    if (r.kind !== 'paid') continue;
    const kept = byDay.get(r.recordedOn);
    if (!kept || r.createdAt > kept.createdAt) byDay.set(r.recordedOn, r);
  }
  const days = [...byDay.values()].sort((a, b) => (a.recordedOn < b.recordedOn ? -1 : a.recordedOn > b.recordedOn ? 1 : 0));
  if (days.length === 0) {
    return { points: [], chart: false, first: null, last: null, low: null, high: null, change: null, changePct: null, direction: null };
  }

  const prices = days.map((d) => money(d.priceLyd));
  const low = prices.reduce((m, p) => (p.lt(m) ? p : m));
  const high = prices.reduce((m, p) => (p.gt(m) ? p : m));
  const span = high.minus(low);
  const start = dayNumber(days[0]!.recordedOn);
  const length = dayNumber(days[days.length - 1]!.recordedOn) - start;

  const points = days.map(
    (d, i): PricePoint => ({
      recordedOn: d.recordedOn,
      priceLyd: prices[i]!,
      xPct: length === 0 ? 0 : oneDecimal(money(String(dayNumber(d.recordedOn) - start)).times(100).dividedBy(length)),
      yPct: span.isZero() ? 50 : oneDecimal(prices[i]!.minus(low).times(100).dividedBy(span)),
    }),
  );
  const first = points[0]!;
  const last = points[points.length - 1]!;
  const change = points.length < 2 ? null : subMoney(last.priceLyd, first.priceLyd);
  return {
    points,
    chart: points.length >= MIN_CHART_POINTS,
    first,
    last,
    low,
    high,
    change,
    changePct: change === null || first.priceLyd.isZero() ? null : oneDecimal(change.times(100).dividedBy(first.priceLyd)),
    direction: change === null ? null : change.gt(0) ? 'up' : change.lt(0) ? 'down' : 'flat',
  };
}
