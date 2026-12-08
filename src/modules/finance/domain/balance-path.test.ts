import { describe, expect, it } from 'vitest';
import { balancePath } from './balance-path';
import { cashflowOutlook, type Movement } from './cashflow';

const mv = (kind: Movement['kind'], date: string, amountLyd: string): Movement => ({ kind, date, amountLyd });
const short = (p: ReturnType<typeof balancePath>) => p.steps.map((s) => [s.day, s.kind, s.balance.toFixed(3), s.xPct, s.yPct]);

describe('balancePath (S16.1, FR-DEC-01)', () => {
  it('steps through the window in the outlook order, with zero inside the axis', () => {
    const movements = [
      mv('income', '2026-12-20', '15000'),
      mv('obligation', '2026-12-14', '30000'),
      mv('obligation', '2026-12-20', '5000'), // same day: paid before the income arrives
      mv('obligation', '2027-01-30', '99999'), // after the window: left out
    ];
    const p = balancePath('20000', movements, '2026-12-08');
    // Balances: start 20000, then -10000, -15000, 0. Axis from -15000 to 20000 (span 35000).
    expect(short(p)).toEqual([
      ['2026-12-14', 'obligation', '-10000.000', 20, 14.3],
      ['2026-12-20', 'obligation', '-15000.000', 40, 0],
      ['2026-12-20', 'income', '0.000', 40, 42.9],
    ]);
    expect([p.from, p.until, p.start.yPct, p.zeroPct, p.any]).toEqual(['2026-12-08', '2027-01-07', 100, 42.9, true]);
    expect([p.low.balance.toFixed(3), p.low.day]).toEqual(['-15000.000', '2026-12-20']);
    // The chart and the outlook never disagree: same lowest balance, same end.
    const o = cashflowOutlook('20000', movements, '2026-12-08');
    expect(o.shortfall?.lowest.toFixed(3)).toBe(p.low.balance.toFixed(3));
    expect(o.balanceAtEnd.toFixed(3)).toBe(p.steps.at(-1)!.balance.toFixed(3));
  });

  it('counts an overdue obligation on today, and keeps zero at the bottom when the balance stays positive', () => {
    const p = balancePath('10000', [mv('obligation', '2026-12-01', '4000'), mv('income', '2027-01-07', '2000')], '2026-12-08');
    expect(short(p)).toEqual([
      ['2026-12-08', 'obligation', '6000.000', 0, 60],
      ['2027-01-07', 'income', '8000.000', 100, 80],
    ]);
    expect([p.zeroPct, p.start.yPct]).toEqual([0, 100]);
    expect([p.low.balance.toFixed(3), p.low.day]).toEqual(['6000.000', '2026-12-08']);
  });

  it('has nothing to draw when no movement falls in the window', () => {
    const p = balancePath('5000', [mv('income', '2027-03-01', '100')], '2026-12-08');
    expect([p.any, p.steps.length, p.low.day]).toEqual([false, 0, '2026-12-08']);
  });
});
