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

/**
 * Where the forecast starts from (owner's decision q23, 3 Dec 2026):
 *   'line'       the trend line itself at the target date;
 *   'last_trend' the latest recorded value, moved by the line's slope for the days to the target. It follows a price that sits
 *                far from its long-run line (the dollar in December 2026) instead of pulling it back to the line.
 * forecastSeries backtests both and keeps the one that was less wrong on the past.
 */
export type ForecastMethod = 'line' | 'last_trend';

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
export function forecastAt(values: readonly DatedValue[], target: string, method: ForecastMethod = 'line'): Forecast {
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
  const expected = method === 'line' ? line(x0) : latest.y.plus(slope.times(targetDay - latest.day));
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

/** The values from the last `windowDays` days before (and including) `untilDay`; all values up to it when the window is null. */
function inWindow<T extends { date: string }>(pts: readonly T[], untilDay: number, windowDays: number | null): T[] {
  return pts.filter((p) => {
    const d = dayNumber(p.date);
    return d <= untilDay && (windowDays === null || d >= untilDay - windowDays);
  });
}

interface PastTrial {
  /** (actual − expected) / expected: how far off the forecast was, as a fraction of what it said. */
  relError: Decimal;
  /** |expected − actual| / actual × 100, the error the owner reads. */
  absErrorPct: Decimal;
  /** Whether the actual value fell inside the formula's range. */
  insideFormula: boolean;
}

/** Every past value that could be "forecast" `horizonDays` ahead from the values known then (within the window), and how it went. */
function pastTrials(
  values: readonly DatedValue[],
  horizonDays: number,
  windowDays: number | null,
  method: ForecastMethod = 'line',
): PastTrial[] {
  const pts = [...values].sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  const trials: PastTrial[] = [];
  for (const actual of pts) {
    const known = inWindow(pts, dayNumber(actual.date) - horizonDays, windowDays);
    const f = forecastAt(known, actual.date, method);
    if (!f.ok) continue;
    const y = new D(actual.value);
    if (y.isZero() || f.expected.isZero()) continue;
    trials.push({
      relError: y.minus(f.expected).div(f.expected),
      absErrorPct: f.expected.minus(y).abs().div(y).times(100),
      insideFormula: y.gte(f.low) && y.lte(f.high),
    });
  }
  return trials;
}

const meanPct = (trials: readonly PastTrial[]) =>
  trials.reduce((s, t) => s.plus(t.absErrorPct), new D(0)).div(trials.length);

/**
 * How wrong this method would have been on the past: for each recorded value, forecast it `horizonDays` ahead from the values known
 * that many days before it (only the last `windowDays` of them, when given), and compare. The screen shows this next to the forecast
 * (D13), so the owner sees how far to trust it.
 */
export function backtest(values: readonly DatedValue[], horizonDays: number, windowDays: number | null = null): Backtest {
  const trials = pastTrials(values, horizonDays, windowDays);
  if (trials.length === 0) return { tested: 0, meanErrorPct: null, insideRangePct: null };
  const inside = trials.filter((t) => t.insideFormula).length;
  return {
    tested: trials.length,
    meanErrorPct: meanPct(trials).toFixed(2),
    insideRangePct: new D(inside).div(trials.length).times(100).toFixed(0),
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The forecast the screen shows (owner's decisions q21 and q22, 3 Dec 2026; docs/forecast_plan.md section 6.1).
//
// The first test on the real dollar series showed the textbook range above is too narrow: it says "95%" but caught only 35–72% of the
// real values, because the Libyan dollar jumps. So the range shown is built from the method's own past mistakes instead (q21):
//   1. Backtest: forecast every past value from what was known `horizon` days before it, and note how far off it was, as a fraction.
//   2. Sort those fractions and cut off the most extreme 5% at each end; what is left is where 90% of past mistakes fell.
//   3. The range = expected × (1 + smallest kept fraction) .. expected × (1 + largest kept fraction).
// The screen then says, honestly, "in the past the real value fell inside this range N times out of 10".
// Which part of the past to draw the line through (q22), and whether to start from the line or from the latest value (q23), are
// chosen the same way: each candidate is backtested, and the one with the smallest mean error wins; the screen shows which was used.
// ---------------------------------------------------------------------------------------------------------------------------------

/** Candidate windows in days (null = all the history), longest first, so a tie keeps more data. Design values (q22). */
export const FORECAST_WINDOWS: readonly (number | null)[] = [null, 365, 180];
/** Candidate methods, simplest first, so a tie keeps the line (q23). */
export const FORECAST_METHODS: readonly ForecastMethod[] = ['line', 'last_trend'];
/** Share of past mistakes the range should cover (q21: "9 times out of 10"). */
export const FORECAST_RANGE_COVERAGE = '0.9';
/** Below this many past trials, the past mistakes say too little: the range falls back to the formula, and the screen says so. */
export const FORECAST_MIN_TRIALS = 10;

export type SeriesForecast =
  | (Extract<Forecast, { ok: true }> & {
      /** How many days of history the line was drawn through; null = all of it. */
      windowDays: number | null;
      /** Whether the forecast starts from the line or from the latest value (q23). */
      method: ForecastMethod;
      /** Days from the latest value to the target. */
      horizonDays: number;
      /** Where the range came from: the method's past mistakes (q21), or the formula when the past is too short to test. */
      range: 'past_errors' | 'formula';
      /** The backtest at this window and horizon: how many past values were tried, the mean error, and how often the actual value
       *  fell inside a range built the same way as this one. */
      tested: number;
      meanErrorPct: string | null;
      insideRangePct: string | null;
    })
  | { ok: false; reason: NotEnoughReason; points: number };

/** The fractions at the two ends of the middle `coverage` share of the sorted errors (nearest rank, no interpolation). */
function middleShare(sorted: readonly Decimal[], coverage: Decimal): { lo: Decimal; hi: Decimal } {
  const m = sorted.length;
  const tail = new D(1).minus(coverage).div(2).times(m);
  const loIdx = Math.min(m - 1, tail.floor().toNumber());
  const hiIdx = Math.max(0, m - 1 - tail.floor().toNumber());
  return { lo: sorted[loIdx]!, hi: sorted[hiIdx]! };
}

/**
 * The value expected on `target`, with a range from the method's own past mistakes and the window that did best on the past; or why
 * the data is not enough. This is what the screen shows (FR-DEC-06).
 */
export function forecastSeries(values: readonly DatedValue[], target: string): SeriesForecast {
  const all = [...values].sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  const plain = forecastAt(all, target);
  if (!plain.ok) return plain;
  const latestDay = dayNumber(all[all.length - 1]!.date);
  const horizonDays = Math.max(1, dayNumber(target) - latestDay);

  // q22, q23: backtest every window and method that can still forecast this far ahead; keep the smallest mean error (a tie keeps
  // the one tried first: the longer window, then the line).
  type Candidate = { windowDays: number | null; method: ForecastMethod; forecast: Extract<Forecast, { ok: true }>; trials: PastTrial[] };
  let best: Candidate | null = null;
  for (const windowDays of FORECAST_WINDOWS) {
    for (const method of FORECAST_METHODS) {
      const forecast = forecastAt(inWindow(all, latestDay, windowDays), target, method);
      if (!forecast.ok) continue;
      const trials = pastTrials(all, horizonDays, windowDays, method);
      if (trials.length < FORECAST_MIN_TRIALS) continue;
      if (best === null || meanPct(trials).lt(meanPct(best.trials))) best = { windowDays, method, forecast, trials };
    }
  }

  if (best === null) {
    // Too little past to test: the formula's range on all the data, labelled as such on the screen.
    const b = backtest(all, horizonDays);
    return { ...plain, windowDays: null, method: 'line', horizonDays, range: 'formula', ...b };
  }

  // q21: the range from where 90% of the past mistakes fell.
  const { forecast, trials } = best;
  const sorted = trials.map((t) => t.relError).sort((a, b) => a.comparedTo(b));
  const { lo, hi } = middleShare(sorted, new D(FORECAST_RANGE_COVERAGE));
  const inside = trials.filter((t) => t.relError.gte(lo) && t.relError.lte(hi)).length;
  const expected = forecast.expected;
  // The range always contains the expected value, and a price is never below zero.
  const low = Decimal.max(Decimal.min(expected.times(new D(1).plus(lo)), expected), 0);
  const high = Decimal.max(expected.times(new D(1).plus(hi)), expected);
  return {
    ...forecast,
    low: money(low),
    high: money(high),
    lowPct: pct(forecast.last, low),
    highPct: pct(forecast.last, high),
    windowDays: best.windowDays,
    method: best.method,
    horizonDays,
    range: 'past_errors',
    tested: trials.length,
    meanErrorPct: meanPct(trials).toFixed(2),
    insideRangePct: new D(inside).div(trials.length).times(100).toFixed(0),
  };
}
