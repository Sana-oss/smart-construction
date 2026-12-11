import { describe, expect, it, vi } from 'vitest';
import { NO_FILTER } from '../domain/expense-filter';
import { getExpenseReport, type ExpenseReportStore } from './expense-report';

const PROJECT = '11111111-1111-4111-8111-111111111111';
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const project = { id: PROJECT, phases: [{ id: A }, { id: B }] };
const forPeriod = (period: (typeof NO_FILTER)['period']) => ({ ...NO_FILTER, period });

function fakeStore(allocations: [string, string][] = []) {
  const store: ExpenseReportStore = {
    expensesIn: vi.fn(async () => [
      { phaseId: A, expenseType: 'materials' as const, amountLyd: '700.000' },
      { phaseId: null, expenseType: null, amountLyd: '30.000' },
    ]),
    allocations: vi.fn(async () => new Map(allocations)),
  };
  return store;
}

describe('getExpenseReport (FR-FIN-05)', () => {
  it('«كل الفترات»: reads every expense and the allocations, and compares planned against actual', async () => {
    const store = fakeStore([[A, '600.000']]);
    const v = await getExpenseReport(store, project, forPeriod('all'), '2026-11-21');
    expect(store.expensesIn).toHaveBeenCalledWith(PROJECT, null);
    expect(v.range).toBeNull();
    expect(v.report.withPlan).toBe(true);
    expect(v.report.total.toFixed(3)).toBe('730.000');
    expect(v.report.rows[0].plan).toMatchObject({ usedPct: 116, over: true });
    expect(v.report.rows[1].plan).toMatchObject({ allocated: null });
  });

  it('a period: reads only its dates (months in Libya) and does not read or show the allocations', async () => {
    const store = fakeStore([[A, '600.000']]);
    const v = await getExpenseReport(store, project, forPeriod('last_month'), '2026-01-10');
    expect(store.expensesIn).toHaveBeenCalledWith(PROJECT, { from: '2025-12-01', to: '2026-01-01' });
    expect(store.allocations).not.toHaveBeenCalled();
    expect(v.period).toBe('last_month');
    expect(v.report.withPlan).toBe(false);
    expect(v.report.rows.every((r) => r.plan === null)).toBe(true);
  });

  it('ignores a stored allocation of a phase the project no longer lists', async () => {
    const store = fakeStore([
      [A, '600.000'],
      ['dddddddd-dddd-4ddd-8ddd-dddddddddddd', '5.000'],
    ]);
    const v = await getExpenseReport(store, project, forPeriod('all'), '2026-11-21');
    // The whole stored set is refused by the validation, so no phase shows an allocation rather than a wrong one.
    expect(v.report.rows.map((r) => r.plan?.allocated ?? null)).toEqual([null, null, null]);
  });

  it('passes on a refused (incomplete) read instead of showing a wrong total', async () => {
    const store = fakeStore();
    store.expensesIn = vi.fn(async () => {
      throw new Error('expenses incomplete: got 1000 of 1200');
    });
    await expect(getExpenseReport(store, project, forPeriod('this_month'), '2026-11-21')).rejects.toThrow('incomplete');
  });
});

describe('getExpenseReport, a period between two dates (decision of 21 Nov 2026)', () => {
  const custom = { ...NO_FILTER, period: 'custom' as const, from: '2026-11-01', to: '2026-11-15' };

  it('reads both days included, shows no plan, and gives the dates back', async () => {
    const store = fakeStore([[A, '600.000']]);
    const v = await getExpenseReport(store, project, custom, '2026-11-21');
    expect(store.expensesIn).toHaveBeenCalledWith(PROJECT, { from: '2026-11-01', to: '2026-11-16' });
    expect(store.allocations).not.toHaveBeenCalled();
    expect([v.period, v.from, v.to, v.periodError]).toEqual(['custom', '2026-11-01', '2026-11-15', null]);
    expect(v.report.withPlan).toBe(false);
  });

  it('reports wrong dates instead of passing for «كل الفترات»: the report is of all periods, with the reason', async () => {
    const store = fakeStore();
    const v = await getExpenseReport(store, project, { ...NO_FILTER, periodError: 'dates_reversed' }, '2026-11-21');
    expect(v.periodError).toBe('dates_reversed');
    expect(v.period).toBe('all');
    expect(store.expensesIn).toHaveBeenCalledWith(PROJECT, null);
  });
});


describe('the printed copy\u2019s itemised lines (11 Dec 2026)', () => {
  it('lists every expense of the period, oldest first, with its words; the lines add up to the total', async () => {
    const store: ExpenseReportStore = {
      expensesIn: vi.fn(async () => [
        { phaseId: A, expenseType: 'labor' as const, amountLyd: '4000.500', paidOn: '2026-12-11', title: 'عمال', payee: null },
        { phaseId: null, expenseType: 'services' as const, amountLyd: '2000.000', paidOn: '2026-11-20', title: 'نقل', payee: 'سائق' },
        { phaseId: A, expenseType: 'materials' as const, amountLyd: '12345.678', paidOn: '2026-12-11', title: 'حديد', payee: 'مورد أ' },
      ]),
      allocations: vi.fn(async () => new Map()),
    };
    const v = await getExpenseReport(store, project, forPeriod('all'), '2026-12-11');
    expect(v.lines.map((l) => l.title)).toEqual(['نقل', 'حديد', 'عمال']);
    expect(v.lines[0]).toEqual({ paidOn: '2026-11-20', title: 'نقل', payee: 'سائق', phaseId: null, expenseType: 'services', amountLyd: '2000.000' });
    const sum = v.lines.reduce((s, l) => s + BigInt(l.amountLyd.replace('.', '')), 0n);
    expect(sum).toBe(BigInt(v.report.total.toFixed(3).replace('.', '')));
  });
});
