import { chartRange, monthlySpending, type MonthlySpending } from '../domain/monthly-spending';
import type { MonthRange } from '../domain/expense-list';

// Use case: the «الصرف شهرًا بشهر» chart of the project budget (S15.1; owner's decision of 8 Dec 2026). Runs on the server
// as the signed-in user, under RLS.

/** Port. The Supabase adapter is infra/supabase-monthly-store.ts; tests use a fake. */
export interface MonthlySpendingStore {
  /** The date and amount of every expense paid in `range`. ALL of them, or throw: a missing row would shorten a column. */
  expensesIn(projectId: string, range: MonthRange): Promise<{ paidOn: string; amountLyd: string }[]>;
}

/** @param today the date in Libya ("YYYY-MM-DD"), so the current month is the owner's month. */
export async function getMonthlySpending(store: MonthlySpendingStore, projectId: string, today: string): Promise<MonthlySpending> {
  return monthlySpending(await store.expensesIn(projectId, chartRange(today)), today);
}
