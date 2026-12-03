import { describe, expect, it } from 'vitest';
import {
  backtest,
  FORECAST_MIN_POINTS,
  FORECAST_MIN_SPAN_DAYS,
  FORECAST_MIN_TRIALS,
  forecastAt,
  forecastSeries,
  type DatedValue,
} from './forecast';

// Test fixtures only: made-up series to check the arithmetic, not prices of any real material.

/** "YYYY-MM-DD", `days` after 1 Jan 2026. */
const day = (days: number) => new Date(Date.UTC(2026, 0, 1) + days * 86_400_000).toISOString().slice(0, 10);

/** Seven points 15 days apart (span 90 days) on the exact line value = 100 + 0.5 × day. */
const straight: DatedValue[] = [0, 15, 30, 45, 60, 75, 90].map((d) => ({ date: day(d), value: String(100 + 0.5 * d) }));

/** The same line with deviations of ±4 around it. */
const noisy: DatedValue[] = [0, 15, 30, 45, 60, 75, 90].map((d, i) => ({ date: day(d), value: String(100 + 0.5 * d + (i % 2 === 0 ? 4 : -4)) }));

describe('forecastAt', () => {
  it('continues an exact straight line, with no spread', () => {
    const f = forecastAt(straight, day(120));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.expected.toFixed(3)).toBe('160.000');
    expect(f.low.toFixed(3)).toBe('160.000');
    expect(f.high.toFixed(3)).toBe('160.000');
    expect(f.last.toFixed(3)).toBe('145.000');
    expect(f.changePct).toBe('10.34'); // (160 − 145) / 145
    expect(f).toMatchObject({ points: 7, fromDate: day(0), toDate: day(90) });
  });

  it('gives a range around the expected value when the points scatter, wider the further ahead', () => {
    const near = forecastAt(noisy, day(100));
    const far = forecastAt(noisy, day(170));
    expect(near.ok && far.ok).toBe(true);
    if (!near.ok || !far.ok) return;
    expect(near.low.lt(near.expected) && near.expected.lt(near.high)).toBe(true);
    expect(far.high.minus(far.low).gt(near.high.minus(near.low))).toBe(true);
    expect(Number(near.lowPct)).toBeLessThan(Number(near.changePct));
    expect(Number(near.highPct)).toBeGreaterThan(Number(near.changePct));
  });

  it('does not depend on the order the values come in', () => {
    expect(forecastAt([...noisy].reverse(), day(120))).toEqual(forecastAt(noisy, day(120)));
  });

  it(`says the data is not enough below ${FORECAST_MIN_POINTS} points or ${FORECAST_MIN_SPAN_DAYS} days`, () => {
    expect(forecastAt(straight.slice(0, FORECAST_MIN_POINTS - 1), day(100))).toEqual({ ok: false, reason: 'too_few_points', points: 5 });
    const short = [0, 5, 10, 15, 20, 25].map((d) => ({ date: day(d), value: '100' }));
    expect(forecastAt(short, day(30))).toEqual({ ok: false, reason: 'too_short_span', points: 6 });
  });

  it('never forecasts further ahead than the data looks back, nor before it', () => {
    expect(forecastAt(straight, day(180)).ok).toBe(true); // 90 days after the last point, span 90
    expect(forecastAt(straight, day(181))).toEqual({ ok: false, reason: 'too_far_ahead', points: 7 });
    expect(forecastAt(straight, day(-1))).toEqual({ ok: false, reason: 'target_before_data', points: 7 });
  });

  it("'last_trend' starts from the latest value and adds the line's slope", () => {
    // The ±4 zig-zag is symmetric around the middle, so the slope stays 0.5 a day; the latest value is 145 + 4 = 149.
    const f = forecastAt(noisy, day(120), 'last_trend');
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.expected.toFixed(3)).toBe('164.000'); // 149 + 0.5 × 30
    expect(forecastAt(straight, day(120), 'last_trend')).toEqual(forecastAt(straight, day(120))); // the same on an exact line
  });

  it('never gives a price below zero', () => {
    const falling = [0, 15, 30, 45, 60, 75, 90].map((d, i) => ({ date: day(d), value: String(Math.max(1, 90 - d) + (i % 2 === 0 ? 3 : 0)) }));
    const f = forecastAt(falling, day(170));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.low.gte(0)).toBe(true);
    expect(f.expected.gte(0)).toBe(true);
  });
});

describe('backtest', () => {
  it('finds no error on an exact line, every actual value inside the range', () => {
    const long = Array.from({ length: 13 }, (_, i) => ({ date: day(i * 15), value: String(100 + 0.5 * i * 15) }));
    // Values 0..12, 15 days apart: the value at index k is forecast from indices 0..k−2 (30 days before it), which reach 6 points
    // (and 60 days) from k = 7 on, so indices 7..12 are tested.
    expect(backtest(long, 30)).toEqual({ tested: 6, meanErrorPct: '0.00', insideRangePct: '100' });
  });

  it('reports an error on scattered data', () => {
    const long = Array.from({ length: 13 }, (_, i) => ({ date: day(i * 15), value: String(100 + 0.5 * i * 15 + (i % 2 === 0 ? 4 : -4)) }));
    const b = backtest(long, 30);
    expect(b.tested).toBeGreaterThan(0);
    expect(Number(b.meanErrorPct)).toBeGreaterThan(0);
  });

  it('says nothing could be tested when the past is too short', () => {
    expect(backtest(straight, 30)).toEqual({ tested: 0, meanErrorPct: null, insideRangePct: null });
  });
});

/** `n` weekly values from day 0, value = f(week index). */
const weekly = (n: number, f: (i: number) => number): DatedValue[] =>
  Array.from({ length: n }, (_, i) => ({ date: day(i * 7), value: String(f(i)) }));

describe('forecastSeries (range from past mistakes, q21; window by backtest, q22)', () => {
  it('on an exact line: no past mistakes, so the range is the expected value itself', () => {
    const line = weekly(60, (i) => 100 + i);
    const f = forecastSeries(line, day(59 * 7 + 28));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.expected.toFixed(3)).toBe('163.000');
    expect(f.low.toFixed(3)).toBe('163.000');
    expect(f.high.toFixed(3)).toBe('163.000');
    // Both methods are exact on a line; the tie keeps the simpler one.
    expect(f).toMatchObject({ range: 'past_errors', windowDays: null, method: 'line', horizonDays: 28, meanErrorPct: '0.00', insideRangePct: '100' });
    expect(f.tested).toBeGreaterThanOrEqual(FORECAST_MIN_TRIALS);
  });

  it('builds the range from where about 9 in 10 past mistakes fell, around the expected value', () => {
    // A rising line with a repeating zig-zag of ±6, ±3, 0: the past mistakes vary, so the range has width.
    const zig = [6, -3, 0, 3, -6, 0];
    const f = forecastSeries(weekly(80, (i) => 200 + i + zig[i % 6]!), day(79 * 7 + 28));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.range).toBe('past_errors');
    expect(f.low.lt(f.expected) && f.expected.lt(f.high)).toBe(true);
    expect(Number(f.insideRangePct)).toBeGreaterThanOrEqual(90);
    expect(Number(f.lowPct)).toBeLessThan(Number(f.changePct));
    expect(Number(f.highPct)).toBeGreaterThan(Number(f.changePct));
  });

  it('picks the window that did best on the past: a recent window after the trend changed', () => {
    // Flat at 100 for two years, then rising 2 a week for the last 30 weeks: the whole history drags the line flat and misses.
    const regime = weekly(134, (i) => (i < 104 ? 100 : 100 + 2 * (i - 104)));
    const f = forecastSeries(regime, day(133 * 7 + 14));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.windowDays).toBe(180);
    expect(f.expected.toFixed(3)).toBe('162.000'); // the recent line: 100 + 2 × (135 − 104)
  });

  it('starts from the latest value when that was less wrong on the past (q23)', () => {
    // A rising line with a step up of 20 every 26 weeks: the line through all of it lags behind; starting from the latest value
    // and adding the slope does better a month ahead.
    const steps = weekly(130, (i) => 100 + 0.5 * i + 20 * Math.floor(i / 26));
    const f = forecastSeries(steps, day(129 * 7 + 28));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.method).toBe('last_trend');
    expect(f.expected.gt(f.last)).toBe(true);
  });

  it('with too short a past to test, keeps the formula range and says so', () => {
    const f = forecastSeries(straight, day(120));
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f).toMatchObject({ range: 'formula', windowDays: null, method: 'line', tested: 0, meanErrorPct: null });
    expect(f.expected.toFixed(3)).toBe('160.000');
  });

  it('says the data is not enough exactly as forecastAt does', () => {
    expect(forecastSeries(straight.slice(0, 3), day(100))).toEqual({ ok: false, reason: 'too_few_points', points: 3 });
    expect(forecastSeries(straight, day(181))).toEqual({ ok: false, reason: 'too_far_ahead', points: 7 });
  });
});
