import { describe, expect, it } from 'vitest';
import { CHART_MONTHS, chartRange, monthlySpending } from './monthly-spending';

const e = (paidOn: string, amountLyd: string) => ({ paidOn, amountLyd });
const short = (s: ReturnType<typeof monthlySpending>) => s.columns.map((c) => [c.month, c.total.toFixed(3), c.thousands, c.heightPct, c.current]);

describe('monthlySpending (S15.1, FR-FIN-05)', () => {
  it(`covers the ${CHART_MONTHS} months that end with this month, across a new year`, () => {
    expect(chartRange('2026-12-08')).toEqual({ from: '2026-07-01', to: '2027-01-01' });
    expect(chartRange('2027-02-28')).toEqual({ from: '2026-09-01', to: '2027-03-01' });
  });

  it('sums each month, sizes the columns against the highest, and marks the current month', () => {
    const s = monthlySpending(
      [
        e('2026-08-03', '10000'),
        e('2026-08-20', '2500.500'),
        e('2026-10-15', '25000'),
        e('2026-11-01', '5000'),
        e('2026-12-02', '800'),
        e('2026-06-30', '99999'), // before the window: ignored
      ],
      '2026-12-08',
    );
    expect(short(s)).toEqual([
      ['2026-07', '0.000', '0', 0, false],
      ['2026-08', '12500.500', '12.5', 50, false],
      ['2026-09', '0.000', '0', 0, false],
      ['2026-10', '25000.000', '25', 100, false],
      ['2026-11', '5000.000', '5', 20, false],
      ['2026-12', '800.000', '0.8', 3.2, true],
    ]);
    expect(s.thisMonth.toFixed(3)).toBe('800.000');
    expect(s.any).toBe(true);
  });

  it('averages the finished months from the first one with an expense, empty months after it included', () => {
    const s = monthlySpending([e('2026-08-03', '12000'), e('2026-10-15', '24000')], '2026-12-08');
    // August to November: 4 finished months (September and November spent nothing), 36000 / 4.
    expect(s.average?.toFixed(3)).toBe('9000.000');
    expect(s.averageMonths).toBe(4);
  });

  it('has no average when only the current month has spending', () => {
    const s = monthlySpending([e('2026-12-01', '300')], '2026-12-08');
    expect([s.average, s.averageMonths, s.any]).toEqual([null, 0, true]);
  });

  it('says there is nothing to draw when the window has no expense', () => {
    const s = monthlySpending([], '2026-12-08');
    expect(s.any).toBe(false);
    expect(s.columns.every((c) => c.heightPct === 0)).toBe(true);
  });
});
