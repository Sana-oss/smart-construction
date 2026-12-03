import Decimal from 'decimal.js';
import { money, type Money } from './money';

// Price forecasting (owner's decision D13, 3 Dec 2026; change register). Pure: no React, no database, no I/O.
// One generic function for any dated series of values (a material's price, the exchange rate), so the materials and finance modules
// can both use it without importing each other (rule R2).
//
// The method is deliberately simple, so it can be explained line by line to the committee:
//   1. A straight trend line through the points, by least squares (x = days since the first point, y = the value).
//   2. The expected value is that line at the target date.
//   3. The range is a 95% prediction interval: expected ± t × (how far the points sit from the line), widened the further the target
//      is from the data (the textbook formula; t from Student's table, because there are few points).
// Safeguards (D13): a range, never one number; "not enough data" instead of a guess; no forecast further ahead than the data's own span;
// and a backtest (how wrong this method would have been on the past) that the screen shows next to every forecast.
// It is a statistical estimate from recorded prices, not a guarantee, and it never decides for the owner (FR-DEC-05).

const D = Decimal.clone({ precision: 30, rounding: Decimal.ROUND_HALF_UP });

export interface DatedValue {
  /** Calendar date "YYYY-MM-DD". */
  date: string;
  /** The value as a decimal string (or Decimal): never a JS number. */
  value: string | Decimal;
}

/**
 * Design values (not engineering claims), proposed with D13 and open to the owner's change: below these, the screen says the data is
 * not enough instead of drawing a line through two or three points.
 */
export const FORECAST_MIN_POINTS = 6;
export const FORECAST_MIN_SPAN_DAYS = 60;

export type NotEnoughReason = 'too_few_points' | 'too_short_span' | 'too_far_ahead' | 'target_before_data';

export type Forecast =
  | {
      ok: true;
      expected: Money;
      low: Money;
      high: Money;
      /** The latest recorded value, and the change from it to expected/low/high, in percent with 2 places ("12.50"). */
      last: Money;
      changePct: string;
      lowPct: string;
      highPct: string;
      /** What the forecast rests on, for the screen. */
      points: number;
      fromDate: string;
      toDate: string;
    }
  | { ok: false; reason: NotEnoughReason; points: number };

/** Two-sided 95% Student t values for 1..30 degrees of freedom; beyond 30 the value for 30 (slightly wider, on the safe side). */
const T95 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086,
  2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042,
].map((t) => new D(String(t)));
const tValue = (df: number) => T95[Math.min(df, 30) - 1]!;

const DAY_MS = 86_400_000;
/** Whole days from 1970-01-01 for a "YYYY-MM-DD" date (UTC, so no time zone shifts a calendar date). */
function dayNumber(date: string): number {
  const [y, m, d] = date.split('-').map((p) => Number.parseInt(p, 10));
  return Math.round(Date.UTC(y!, m! - 1, d!) / DAY_MS);
}

const pct = (from: Decimal, to: Decimal) => to.minus(from).div(from).times(100).toFixed(2);

/** The value expected on `target` ("YYYY-MM-DD"), with its range, from the dated values; or why the data is not enough. */
export function forecastAt(values: readonly DatedValue[], target: string): Forecast {
  const pts = [...values].map((v) => ({ day: dayNumber(v.date), date: v.date, y: new D(v.value) })).sort((a, b) => a.day - b.day);
  const n = pts.length;
  if (n < FORECAST_MIN_POINTS) return { ok: false, reason: 'too_few_points', points: n };
  const first = pts[0]!;
  const latest = pts[n - 1]!;
  const span = latest.day - first.day;
  if (span < FORECAST_MIN_SPAN_DAYS) return { ok: false, reason: 'too_short_span', points: n };
  const targetDay = dayNumber(target);
  if (targetDay < first.day) return { ok: false, reason: 'target_before_data', points: n };
  // No forecast further ahead than the data looks back.
  if (targetDay - latest.day > span) return { ok: false, reason: 'too_far_ahead', points: n };

  // Least squares on x = days since the first point.
  const xs = pts.map((p) => new D(p.day - first.day));
  const meanX = xs.reduce((s, x) => s.plus(x), new D(0)).div(n);
  const meanY = pts.reduce((s, p) => s.plus(p.y), new D(0)).div(n);
  let sxx = new D(0);
  let sxy = new D(0);
  pts.forEach((p, i) => {
    const dx = xs[i]!.minus(meanX);
    sxx = sxx.plus(dx.times(dx));
    sxy = sxy.plus(dx.times(p.y.minus(meanY)));
  });
  const slope = sxy.div(sxx);
  const intercept = meanY.minus(slope.times(meanX));
  const line = (x: Decimal) => intercept.plus(slope.times(x));

  // How far the points sit from the line (residual standard error, n - 2 degrees of freedom).
  const sse = pts.reduce((s, p, i) => s.plus(p.y.minus(line(xs[i]!)).pow(2)), new D(0));
  const s = sse.div(n - 2).sqrt();

  const x0 = new D(targetDay - first.day);
  const expected = line(x0);
  const spread = tValue(n - 2).times(s).times(new D(1).plus(new D(1).div(n)).plus(x0.minus(meanX).pow(2).div(sxx)).sqrt());
  const low = Decimal.max(expected.minus(spread), 0); // a price is never below zero
  const high = expected.plus(spread);
  const expectedSafe = Decimal.max(expected, 0);

  return {
    ok: true,
    expected: money(expectedSafe),
    low: money(low),
    high: money(high),
    last: money(latest.y),
    changePct: pct(latest.y, expectedSafe),
    lowPct: pct(latest.y, low),
    highPct: pct(latest.y, high),
    points: n,
    fromDate: first.date,
    toDate: latest.date,
  };
}

export interface Backtest {
  /** How many past values could be "forecast" from the values before them. 0 = no backtest possible yet. */
  tested: number;
  /** Mean of |expected − actual| / actual, in percent with 2 places; null when nothing was tested. */
  meanErrorPct: string | null;
  /** Share of the actual values that fell inside the forecast range, in percent with 0 places; null when nothing was tested. */
  insideRangePct: string | null;
}

/**
 * How wrong this method would have been on the past: for each recorded value, forecast it `horizonDays` ahead from the values known
 * that many days before it, and compare. The screen shows this next to the forecast (D13), so the owner sees how far to trust it.
 */
export function backtest(values: readonly DatedValue[], horizonDays: number): Backtest {
  const pts = [...values].sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  let tested = 0;
  let errorSum = new D(0);
  let inside = 0;
  for (const actual of pts) {
    const cutoff = dayNumber(actual.date) - horizonDays;
    const known = pts.filter((p) => dayNumber(p.date) <= cutoff);
    const f = forecastAt(known, actual.date);
    if (!f.ok) continue;
    const y = new D(actual.value);
    if (y.isZero()) continue;
    tested += 1;
    errorSum = errorSum.plus(f.expected.minus(y).abs().div(y).times(100));
    if (y.gte(f.low) && y.lte(f.high)) inside += 1;
  }
  if (tested === 0) return { tested: 0, meanErrorPct: null, insideRangePct: null };
  return {
    tested,
    meanErrorPct: errorSum.div(tested).toFixed(2),
    insideRangePct: new D(inside).div(tested).times(100).toFixed(0),
  };
}
