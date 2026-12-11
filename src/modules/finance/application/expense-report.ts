import { validateAllocations, type Allocations } from '../domain/allocation';
import type { ExpenseType } from '../domain/expense';
import { periodRange, type ExpenseFilter, type ExpensePeriod, type PeriodError } from '../domain/expense-filter';
import type { MonthRange } from '../domain/expense-list';
import { expenseReport, type ExpenseReport } from '../domain/expense-report';

// Use case: the expenses report (FR-FIN-05; owner's decisions of 21 Nov 2026). Runs on the server as the signed-in user,
// under RLS. Planned against actual only for «كل الفترات»: an allocation covers the whole project, and the app does not
// split it over months on its own (nor over two dates the owner picks).

/** One expense as the store gives it. The words and the date are for the printed report's itemised table only. */
export interface ReportStoreRow {
  phaseId: string | null;
  expenseType: ExpenseType | null;
  amountLyd: string;
  paidOn?: string | null;
  title?: string | null;
  payee?: string | null;
}

/** One line of the printed report's itemised table (owner's request of 11 Dec 2026: a letterhead and a tidier printed copy). */
export interface ReportLine {
  paidOn: string | null;
  title: string | null;
  payee: string | null;
  phaseId: string | null;
  expenseType: ExpenseType | null;
  /** Decimal string, as stored; the same rows as the totals, so the table adds up to report.total. */
  amountLyd: string;
}

/** Port. The Supabase adapter is infra/supabase-report-store.ts; tests use a fake. */
export interface ExpenseReportStore {
  /**
   * The phase, type and amount of every expense paid in `range` (null = all). ALL of them, or throw: a partial list
   * would give a wrong total without any sign of it (FR-FIN-05).
   */
  expensesIn(
    projectId: string,
    range: MonthRange | null,
  ): Promise<ReportStoreRow[]>;
  /** phase id -> allocation (decimal string). */
  allocations(projectId: string): Promise<Map<string, string>>;
}

export interface ExpenseReportView {
  period: ExpensePeriod;
  /** The first and last day of a «custom» period, both included; null for every other period. */
  from: string | null;
  to: string | null;
  /** «custom» was asked for with wrong dates: the report is for «كل الفترات» and the screen says why (never silently). */
  periodError: PeriodError | null;
  /** The dates the period covers (from <= paid_on < to), or null for «كل الفترات». */
  range: MonthRange | null;
  report: ExpenseReport;
  /** Every expense of the period, oldest first (then by title): the itemised table of the printed copy. */
  lines: ReportLine[];
}

/**
 * @param project its id and phases (in plan order) come from the projects module, through the page.
 * @param today the date in Libya ("YYYY-MM-DD"), so «هذا الشهر» is the owner's month.
 */
export async function getExpenseReport(
  store: ExpenseReportStore,
  project: { id: string; phases: readonly { id: string }[] },
  filter: Pick<ExpenseFilter, 'period' | 'from' | 'to' | 'periodError'>,
  today: string,
): Promise<ExpenseReportView> {
  const { period } = filter;
  const range = periodRange(period, today, filter);
  const withPlan = period === 'all';
  const [expenses, stored] = await Promise.all([
    store.expensesIn(project.id, range),
    withPlan ? store.allocations(project.id) : Promise.resolve(null),
  ]);
  let allocations: Allocations | null = null;
  if (stored) {
    allocations = new Map(project.phases.map((p) => [p.id, null]));
    const parsed = validateAllocations(Object.fromEntries(stored), project.phases.map((p) => p.id));
    if (parsed.ok) for (const [id, amount] of parsed.value) allocations.set(id, amount);
  }
  return {
    period,
    from: filter.from,
    to: filter.to,
    periodError: filter.periodError,
    range,
    report: expenseReport({ phases: project.phases, expenses, allocations }),
    lines: expenses
      .map((e) => ({
        paidOn: e.paidOn ?? null,
        title: e.title ?? null,
        payee: e.payee ?? null,
        phaseId: e.phaseId,
        expenseType: e.expenseType,
        amountLyd: e.amountLyd,
      }))
      .sort((a, b) => (a.paidOn ?? '').localeCompare(b.paidOn ?? '') || (a.title ?? '').localeCompare(b.title ?? '', 'ar')),
  };
}
