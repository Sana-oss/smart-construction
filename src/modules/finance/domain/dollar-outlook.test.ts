import { describe, expect, it } from 'vitest';
import { addMonths, DOLLAR_STALE_DAYS, dollarOutlook, latestDollar } from './dollar-outlook';

// Made-up weekly rates (test fixtures, not market data).
const day = (days: number) => new Date(Date.UTC(2026, 0, 1) + days * 86_400_000).toISOString().slice(0, 10);
const weekly = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ date: day(i * 7), value: String(f(i)) }));

describe('addMonths', () => {
  it('moves by calendar months and keeps the day, or the month’s last day', () => {
    expect(addMonths('2026-12-04', 1)).toBe('2027-01-04');
    expect(addMonths('2026-12-04', 6)).toBe('2027-06-04');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
  });
});

describe('dollarOutlook', () => {
  it('gives the latest rate and a forecast 1, 3 and 6 months ahead, as plain strings', () => {
    const rows = weekly(60, (i) => 7 + i / 100); // 60 weeks, a straight rise
    const today = day(59 * 7);
    const o = dollarOutlook(rows, today);
    expect(o.latest).toEqual({ date: today, rate: '7.590', ageDays: 0, stale: false });
    expect(o).toMatchObject({ points: 60, fromDate: day(0) });
    expect(o.horizons.map((h) => h.months)).toEqual([1, 3, 6]);
    const first = o.horizons[0]!;
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.target).toBe(addMonths(today, 1));
    expect(typeof first.expected).toBe('string');
    expect(Number(first.expected)).toBeGreaterThan(7.59);
    expect(first.range).toBe('past_errors');
  });

  it(`flags a latest rate older than ${DOLLAR_STALE_DAYS} days`, () => {
    const rows = weekly(60, () => 7);
    expect(dollarOutlook(rows, day(59 * 7 + DOLLAR_STALE_DAYS)).latest?.stale).toBe(false);
    expect(dollarOutlook(rows, day(59 * 7 + DOLLAR_STALE_DAYS + 1)).latest?.stale).toBe(true);
  });

  it('says why there is no forecast when the history is too short, and copes with no rows at all', () => {
    const o = dollarOutlook(weekly(4, () => 7), day(21));
    expect(o.horizons.every((h) => !h.ok)).toBe(true);
    expect(o.horizons[0]).toMatchObject({ ok: false, reason: 'too_few_points' });
    expect(dollarOutlook([], day(0))).toMatchObject({ latest: null, points: 0, fromDate: null });
  });
});

describe('latestDollar', () => {
  it('gives nothing when no rate is stored', () => {
    expect(latestDollar([])).toBeNull();
  });

  it('gives the latest rate and no change when no reading is a week older', () => {
    expect(latestDollar([{ date: '2026-12-01', value: '9.5' }, { date: '2026-12-06', value: '9.6' }])).toEqual({
      date: '2026-12-06',
      rate: '9.600',
      weekChange: null,
    });
  });

  it('compares with the latest reading at least seven days before, as the weekly report does (0055)', () => {
    const rows = [
      { date: '2026-12-06', value: '9.62' },
      { date: '2026-11-22', value: '9.10' },
      { date: '2026-11-29', value: '9.50' },
      { date: '2026-12-01', value: '9.80' },
    ];
    expect(latestDollar(rows)).toEqual({ date: '2026-12-06', rate: '9.620', weekChange: '+0.120' });
    expect(latestDollar([{ date: '2026-11-29', value: '9.7' }, { date: '2026-12-06', value: '9.65' }])?.weekChange).toBe('-0.050');
  });
});
