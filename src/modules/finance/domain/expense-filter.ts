import { isIsoDate, isUuid } from '@/shared-kernel';
import { EXPENSE_TYPES, type ExpenseType } from './expense';
import { monthOf, type MonthRange } from './expense-list';

// Filtering the expenses list (design S13.2 «تصفية المصروفات»; groundwork for FR-FIN-05: expenses by phase, type and
// period, whose total must match the expenses). Pure: the filter arrives as the address's text (?q=&period=...),
// and every value is checked here; anything unknown is dropped, never passed to the database as it is.

/**
 * The «الفترة» choices. The design shows only «هذا الشهر» as an example; this list is a project decision of
 * 19 Nov 2026 (change register), easy to change. «custom» (owner's decision of 21 Nov 2026, FR-FIN-05): two dates the owner
 * picks, both included.
 */
export const EXPENSE_PERIODS = ['all', 'this_month', 'last_month', 'last_3_months', 'this_year', 'custom'] as const;
export type ExpensePeriod = (typeof EXPENSE_PERIODS)[number];

/** Longest search text kept (characters as a person counts them). */
export const EXPENSE_SEARCH_MAX = 40;

/** Why the two dates of «فترة محددة» were not used: one is missing or not a date, or the end is before the start. */
export type PeriodError = 'dates_required' | 'dates_reversed';

export interface ExpenseFilter {
  /** Letters, digits and single spaces only, or '' for no search. */
  search: string;
  period: ExpensePeriod;
  /** The first and the last day of a «custom» period, both included ("YYYY-MM-DD"); null for every other period. */
  from: string | null;
  to: string | null;
  /** Set when «custom» was asked for with wrong dates: the period then falls back to «all», and the screen says why. */
  periodError: PeriodError | null;
  phaseId: string | null;
  expenseType: ExpenseType | null;
}

export const NO_FILTER: ExpenseFilter = { search: '', period: 'all', from: null, to: null, periodError: null, phaseId: null, expenseType: null };

/** The address's values, as Next.js gives them (a value may repeat, so it may be a list). */
export type ExpenseFilterParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/**
 * Search text -> only letters, digits and spaces. This removes the characters that mean something to the database's
 * pattern matching (% _ * , ( ) and quotes), so the search is always a plain "contains this text".
 */
export function cleanSearch(raw: string): string {
  const kept = raw.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  return [...kept].slice(0, EXPENSE_SEARCH_MAX).join('').trim();
}

export function parseExpenseFilter(params: ExpenseFilterParams): ExpenseFilter {
  const period = first(params.period);
  const phase = first(params.phase).trim().toLowerCase();
  const type = first(params.type);
  const asked = (EXPENSE_PERIODS as readonly string[]).includes(period) ? (period as ExpensePeriod) : 'all';

  // «custom» needs two real dates, the first not after the last. Otherwise it is NOT used (falling back to «all» would show
  // a total that looks like the period asked for), and the reason is kept so the screen can say it.
  let from: string | null = null;
  let to: string | null = null;
  let periodError: PeriodError | null = null;
  let chosen: ExpensePeriod = asked;
  if (asked === 'custom') {
    const a = first(params.from).trim();
    const b = first(params.to).trim();
    if (!isIsoDate(a) || !isIsoDate(b)) periodError = 'dates_required';
    else if (a > b) periodError = 'dates_reversed';
    else {
      from = a;
      to = b;
    }
    if (periodError) chosen = 'all';
  }
  return {
    search: cleanSearch(first(params.q)),
    period: chosen,
    from,
    to,
    periodError,
    phaseId: isUuid(phase) ? phase : null,
    expenseType: (EXPENSE_TYPES as readonly string[]).includes(type) ? (type as ExpenseType) : null,
  };
}

export function isFiltered(f: ExpenseFilter): boolean {
  return f.search !== '' || f.period !== 'all' || f.phaseId !== null || f.expenseType !== null;
}

/** The filter as the address's query (only what is set), e.g. "q=حديد&type=materials". Empty for no filter. */
export function filterQuery(f: ExpenseFilter): string {
  const p = new URLSearchParams();
  if (f.search) p.set('q', f.search);
  if (f.period !== 'all') p.set('period', f.period);
  if (f.period === 'custom' && f.from && f.to) {
    p.set('from', f.from);
    p.set('to', f.to);
  }
  if (f.phaseId) p.set('phase', f.phaseId);
  if (f.expenseType) p.set('type', f.expenseType);
  return p.toString();
}

const shiftMonths = (range: MonthRange, months: number): string => {
  const y = Number(range.from.slice(0, 4));
  const m = Number(range.from.slice(5, 7)) - 1 + months; // 0-based, may be negative
  const year = y + Math.floor(m / 12);
  const month = ((m % 12) + 12) % 12;
  return `${year}-${String(month + 1).padStart(2, '0')}-01`;
};

/**
 * The period as a half-open range of dates (from <= paid_on < to), or null for «كل الفترات». Months are the
 * owner's months in Libya: `today` is todayInTripoli(). "Last 3 months" = this month and the two before it.
 */
export function periodRange(period: ExpensePeriod, today: string, custom: { from: string | null; to: string | null } = { from: null, to: null }): MonthRange | null {
  const month = monthOf(today);
  switch (period) {
    case 'all':
      return null;
    case 'this_month':
      return month;
    case 'last_month':
      return { from: shiftMonths(month, -1), to: month.from };
    case 'last_3_months':
      return { from: shiftMonths(month, -2), to: month.to };
    case 'this_year':
      return { from: `${today.slice(0, 4)}-01-01`, to: `${Number(today.slice(0, 4)) + 1}-01-01` };
    case 'custom':
      // Both days are included: the range is half-open, so it ends the day AFTER the last one. Without two good dates there
      // is no custom range (parseExpenseFilter never gives «custom» without them).
      return custom.from !== null && custom.to !== null && isIsoDate(custom.from) && isIsoDate(custom.to) && custom.from <= custom.to
        ? { from: custom.from, to: nextDay(custom.to) }
        : null;
  }
}

/** "2026-12-31" -> "2027-01-01". The date is a calendar date, so the time zone plays no part. */
export function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
