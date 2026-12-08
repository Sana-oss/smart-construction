// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { unstable_cache } from 'next/cache';
import { createServerSupabase } from '@/platform/supabase/server';
import { toDb, type DatedValue } from '@/shared-kernel';
import { dollarOutlook, type DollarOutlook } from '../domain/dollar-outlook';
import { contractsStillToPay } from '../domain/contracts';
import { readMarketRates } from '../infra/supabase-market-rates';
import { getCashflow, type CashflowView } from '../application/cashflow';
import { getBudgetView, type BudgetView, type ProjectBudget } from '../application/budget-plan';
import { supabaseBudgetStore } from '../infra/supabase-budget-store';
import { getMonthlySpending } from '../application/monthly-spending';
import type { MonthlySpending } from '../domain/monthly-spending';
import { supabaseMonthlyStore } from '../infra/supabase-monthly-store';
import { getContract, getContracts, type ContractDetail, type ContractsView } from '../application/contracts';
import { getExtras, type ExtrasView } from '../application/extras';
import { contractExtras, type ContractExtras } from '../domain/extras';
import { supabaseContractStore } from '../infra/supabase-contract-store';
import { supabaseExtraStore } from '../infra/supabase-extra-store';
import { startRates, type StartRates } from '../domain/currency';
import { supabaseCashflowStore } from '../infra/supabase-cashflow-store';
import { supabaseFileStore } from '@/platform/supabase/storage';
import type { ExpenseFilter } from '../domain/expense-filter';
import { findExpense, listExpenses, type ExpenseList, type ExpenseListItem } from '../application/list-expenses';
import { supabaseExpenseReader } from '../infra/supabase-expense-reader';
import { getExpenseReport, type ExpenseReportView } from '../application/expense-report';
import { supabaseReportStore } from '../infra/supabase-report-store';

/**
 * The expenses list of a project (design S13.1), filtered when `filter` is given (S13.2).
 * `today` is the date in Libya ("YYYY-MM-DD").
 */
export async function getExpenseList(projectId: string, today: string, filter?: ExpenseFilter): Promise<ExpenseList> {
  const supabase = await createServerSupabase();
  return listExpenses(supabaseExpenseReader(supabase), projectId, today, supabaseFileStore(supabase), filter);
}

/** One expense of the project, for its edit screen; null when not found (or not visible to this user). */
export async function getExpense(projectId: string, expenseId: string): Promise<ExpenseListItem | null> {
  const supabase = await createServerSupabase();
  return findExpense(supabaseExpenseReader(supabase), projectId, expenseId, supabaseFileStore(supabase));
}

/** Obligations, expected income and the 30-day outlook (design S16.1). `today` is the date in Libya. */
export async function getCashflowView(
  project: { id: string; availableNowLyd: string | null; availableAsOf: string | null },
  today: string,
): Promise<CashflowView> {
  return getCashflow(supabaseCashflowStore(await createServerSupabase()), project, today);
}

/**
 * What the rate field of the expense forms starts with (decision of 6 Dec 2026, «Merge into the dollar»): the dollar starts at
 * the latest parallel market rate (0051, FR-FIN-14); the other currencies start empty. The owner can always change it, and the
 * rate saved with the expense is the one they confirm (FR-FIN-04). Empty when no rate is stored or the table cannot be read.
 */
export async function getStartRates(): Promise<StartRates> {
  return startRates(await getDollarRates());
}

/** The budget and its plan per phase (design S15.1, S15.2). `project` comes from the projects module (the page). */
export async function getProjectBudget(project: ProjectBudget): Promise<BudgetView> {
  return getBudgetView(supabaseBudgetStore(await createServerSupabase()), project);
}

/** The «الصرف شهرًا بشهر» chart of the budget screen (S15.1). `today` is the date in Libya. */
export async function getProjectMonthlySpending(projectId: string, today: string): Promise<MonthlySpending> {
  return getMonthlySpending(supabaseMonthlyStore(await createServerSupabase()), projectId, today);
}

/** Extra works and their effect on the contingency (FR-FIN-10). `project` comes from the projects module (the page). */
export async function getExtrasView(project: { id: string; totalBudgetLyd: string; contingencyPct: string }): Promise<ExtrasView> {
  return getExtras(supabaseExtraStore(await createServerSupabase()), project);
}

/** Every contract of the project with its figures (design S17.1). */
export async function getContractsView(projectId: string): Promise<ContractsView> {
  return getContracts(supabaseContractStore(await createServerSupabase()), projectId);
}

/** One contract with its payment schedule (design S17.2); null when not found (or not visible to this user). */
export async function getContractDetail(projectId: string, contractId: string): Promise<ContractDetail | null> {
  return getContract(supabaseContractStore(await createServerSupabase()), projectId, contractId);
}

/** The expenses report (FR-FIN-05). `project` (id, phases in plan order) comes from the projects module (the page). */
export async function getExpenseReportView(
  project: { id: string; phases: readonly { id: string }[] },
  filter: Pick<ExpenseFilter, 'period' | 'from' | 'to' | 'periodError'>,
  today: string,
): Promise<ExpenseReportView> {
  return getExpenseReport(supabaseReportStore(await createServerSupabase()), project, filter, today);
}

/** The extra works linked to one contract: shown on its page, never part of its numbers (3.16 deepening). */
export async function getContractExtras(projectId: string, contractId: string): Promise<ContractExtras> {
  const all = await supabaseExtraStore(await createServerSupabase()).list(projectId);
  return contractExtras(all.filter((e) => e.contractId === contractId.toLowerCase()));
}

// The forecast backtests every window and method on the whole history (about a second per horizon on 224 weeks), and its answer
// changes only when a new weekly rate arrives or the day changes. So it is computed once and kept: the cache key is the rows themselves
// (passed as arguments) and today's date. The rows are read first, outside the cache, with the user's session (RLS).
const cachedDollarOutlook = unstable_cache(async (rows: DatedValue[], today: string) => dollarOutlook(rows, today), ['dollar-outlook-v1'], {
  revalidate: 86_400,
});

/** The dollar's market rate and its forecast (FR-FIN-14, FR-DEC-06); null when nothing is stored or the table cannot be read. */
export async function getDollarOutlook(today: string): Promise<DollarOutlook | null> {
  try {
    const rows = await readMarketRates(await createServerSupabase(), 'USD', 'parallel');
    if (rows.length === 0) return null;
    return await cachedDollarOutlook(rows, today);
  } catch {
    return null;
  }
}

/** What the project's contracts still have to pay, by phase, in LYD (FR-DEC-07): for the completion forecast. */
export async function getContractsStillToPay(projectId: string): Promise<{ phaseId: string | null; amountLyd: string }[]> {
  const store = supabaseContractStore(await createServerSupabase());
  const [contracts, payments] = await Promise.all([store.listContracts(projectId), store.listPayments(projectId)]);
  return contractsStillToPay(contracts, payments).map((p) => ({ phaseId: p.phaseId, amountLyd: toDb(p.amountLyd) }));
}

/** The dollar's stored weekly market rates (0051), oldest first; empty when none or the table cannot be read. */
export async function getDollarRates(): Promise<DatedValue[]> {
  try {
    return await readMarketRates(await createServerSupabase(), 'USD', 'parallel');
  } catch {
    return [];
  }
}
