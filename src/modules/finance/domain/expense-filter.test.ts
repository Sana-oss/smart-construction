import { describe, expect, it } from 'vitest';
import {
  cleanSearch,
  EXPENSE_SEARCH_MAX,
  filterQuery,
  isFiltered,
  nextDay,
  NO_FILTER,
  parseExpenseFilter,
  periodRange,
} from './expense-filter';

const PHASE = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('parseExpenseFilter (design S13.2)', () => {
  it('reads the four fields of the address', () => {
    expect(parseExpenseFilter({ q: '  حديد ', period: 'this_month', phase: PHASE.toUpperCase(), type: 'materials' })).toEqual({
      search: 'حديد',
      period: 'this_month',
      from: null,
      to: null,
      periodError: null,
      phaseId: PHASE,
      expenseType: 'materials',
    });
  });

  it('drops anything unknown instead of passing it on', () => {
    expect(parseExpenseFilter({ q: '', period: 'forever', phase: "1' or 1=1", type: 'food' })).toEqual(NO_FILTER);
    expect(parseExpenseFilter({})).toEqual(NO_FILTER);
  });

  it('takes the first value when a field repeats', () => {
    expect(parseExpenseFilter({ type: ['labor', 'materials'] }).expenseType).toBe('labor');
  });
});

describe('the period between two dates (FR-FIN-05, decision of 21 Nov 2026)', () => {
  it('reads two good dates, both included', () => {
    expect(parseExpenseFilter({ period: 'custom', from: '2026-11-01', to: '2026-11-15' })).toMatchObject({
      period: 'custom',
      from: '2026-11-01',
      to: '2026-11-15',
      periodError: null,
    });
    expect(parseExpenseFilter({ period: 'custom', from: '2026-11-10', to: '2026-11-10' })).toMatchObject({ period: 'custom', periodError: null });
  });

  it('does NOT fall back to «كل الفترات» without saying so: the filter keeps the reason', () => {
    for (const bad of [{}, { from: '2026-11-01' }, { to: '2026-11-15' }, { from: 'x', to: '2026-11-15' }, { from: '2026-02-30', to: '2026-03-05' }]) {
      expect(parseExpenseFilter({ period: 'custom', ...bad })).toMatchObject({ period: 'all', from: null, to: null, periodError: 'dates_required' });
    }
    expect(parseExpenseFilter({ period: 'custom', from: '2026-11-15', to: '2026-11-01' })).toMatchObject({
      period: 'all',
      from: null,
      to: null,
      periodError: 'dates_reversed',
    });
  });

  it('ignores the two dates for every other period', () => {
    expect(parseExpenseFilter({ period: 'this_month', from: '2026-11-01', to: '2026-11-15' })).toMatchObject({ period: 'this_month', from: null, to: null, periodError: null });
  });

  it('is written to the address and read back to the same filter', () => {
    const f = { ...NO_FILTER, period: 'custom' as const, from: '2026-10-01', to: '2026-10-31' };
    expect(isFiltered(f)).toBe(true);
    const q = filterQuery(f);
    expect(q).toBe('period=custom&from=2026-10-01&to=2026-10-31');
    expect(parseExpenseFilter(Object.fromEntries(new URLSearchParams(q)))).toEqual(f);
  });

  it('is a half-open range that ends the day after the last day', () => {
    expect(periodRange('custom', '2026-11-21', { from: '2026-11-01', to: '2026-11-15' })).toEqual({ from: '2026-11-01', to: '2026-11-16' });
    expect(periodRange('custom', '2026-11-21', { from: '2026-12-01', to: '2026-12-31' })).toEqual({ from: '2026-12-01', to: '2027-01-01' });
    expect(periodRange('custom', '2026-11-21', { from: '2026-11-10', to: '2026-11-10' })).toEqual({ from: '2026-11-10', to: '2026-11-11' });
  });

  it('has no range without two good dates, in order', () => {
    expect(periodRange('custom', '2026-11-21')).toBeNull();
    expect(periodRange('custom', '2026-11-21', { from: '2026-11-15', to: '2026-11-01' })).toBeNull();
    expect(periodRange('custom', '2026-11-21', { from: null, to: '2026-11-01' })).toBeNull();
  });
});

describe('nextDay', () => {
  it('crosses the end of a month, a year, and February (leap and not)', () => {
    expect(nextDay('2026-11-30')).toBe('2026-12-01');
    expect(nextDay('2026-12-31')).toBe('2027-01-01');
    expect(nextDay('2026-02-28')).toBe('2026-03-01');
    expect(nextDay('2028-02-28')).toBe('2028-02-29');
    expect(nextDay('2028-02-29')).toBe('2028-03-01');
  });
});

describe('cleanSearch', () => {
  it('keeps Arabic and Latin letters, digits and single spaces', () => {
    expect(cleanSearch('  حديد   تسليح 12 mm ')).toBe('حديد تسليح 12 mm');
  });

  it('removes characters that mean something to pattern matching or filters', () => {
    expect(cleanSearch('%_*,()"\'\\حديد.')).toBe('حديد');
    expect(cleanSearch('a,title.eq.x')).toBe('a title eq x');
  });

  it('limits the length', () => {
    expect([...cleanSearch('ب'.repeat(100))]).toHaveLength(EXPENSE_SEARCH_MAX);
  });
});

describe('isFiltered and filterQuery', () => {
  it('no filter = no query', () => {
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(filterQuery(NO_FILTER)).toBe('');
  });

  it('writes only what is set, and reads back to the same filter', () => {
    const f = { ...NO_FILTER, search: 'حديد', expenseType: 'materials' as const };
    expect(isFiltered(f)).toBe(true);
    const q = filterQuery(f);
    expect(q).toBe('q=%D8%AD%D8%AF%D9%8A%D8%AF&type=materials');
    expect(parseExpenseFilter(Object.fromEntries(new URLSearchParams(q)))).toEqual(f);
  });
});

describe('periodRange (months in Libya)', () => {
  it('all periods', () => {
    expect(periodRange('all', '2026-11-19')).toBeNull();
    expect(periodRange('this_month', '2026-11-19')).toEqual({ from: '2026-11-01', to: '2026-12-01' });
    expect(periodRange('last_month', '2026-11-19')).toEqual({ from: '2026-10-01', to: '2026-11-01' });
    expect(periodRange('last_3_months', '2026-11-19')).toEqual({ from: '2026-09-01', to: '2026-12-01' });
    expect(periodRange('this_year', '2026-11-19')).toEqual({ from: '2026-01-01', to: '2027-01-01' });
  });

  it('crosses the year boundary', () => {
    expect(periodRange('last_month', '2027-01-05')).toEqual({ from: '2026-12-01', to: '2027-01-01' });
    expect(periodRange('last_3_months', '2027-02-28')).toEqual({ from: '2026-12-01', to: '2027-03-01' });
    expect(periodRange('this_month', '2026-12-31')).toEqual({ from: '2026-12-01', to: '2027-01-01' });
  });
});
