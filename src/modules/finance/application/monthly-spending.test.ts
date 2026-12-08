import { describe, expect, it } from 'vitest';
import { getMonthlySpending, type MonthlySpendingStore } from './monthly-spending';

describe('getMonthlySpending (S15.1)', () => {
  it('asks the store for the six months that end with this month, and sums them', async () => {
    const asked: unknown[] = [];
    const store: MonthlySpendingStore = {
      async expensesIn(projectId, range) {
        asked.push([projectId, range]);
        return [
          { paidOn: '2026-11-03', amountLyd: '4000' },
          { paidOn: '2026-12-01', amountLyd: '1000.250' },
        ];
      },
    };
    const s = await getMonthlySpending(store, 'p1', '2026-12-08');
    expect(asked).toEqual([['p1', { from: '2026-07-01', to: '2027-01-01' }]]);
    expect(s.thisMonth.toFixed(3)).toBe('1000.250');
    expect(s.average?.toFixed(3)).toBe('4000.000');
  });
});
