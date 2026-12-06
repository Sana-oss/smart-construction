// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { createServerSupabase } from '@/platform/supabase/server';
import type { FactLine } from '@/modules/knowledge';
import { getCashflowView, getContractsView, getDollarRates, latestDollar } from '@/modules/finance';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { getQuantityTableView } from '@/modules/materials';
import { getProjectTasks, type MyProject } from '@/modules/projects';
import { getChecklistCountsView, getConcreteLogView, getOpenIssueCounts } from '@/modules/quality';
import { recordedExpensesLyd } from '../infra/recorded-expenses';
import { assistantFacts } from './assistant-facts';

export async function getRecordedExpensesLyd(projectId: string): Promise<string> {
  return recordedExpensesLyd(await createServerSupabase(), projectId);
}

/**
 * The assistant's facts sheet for the signed-in user's project (3.6 slice 2). Reads what the home dashboard reads, with the user's
 * session (RLS); money and materials only for those who may see money.
 */
export async function getAssistantFacts(project: MyProject, today: string): Promise<FactLine[]> {
  const withMoney = project.access.canSeeMoney;
  // The D16 reads (6 Dec 2026) are best effort: a failed one leaves its lines out, it never hides the rest.
  const maybe = <T,>(p: Promise<T>): Promise<T | null> => p.catch(() => null);
  const [tasks, issues, expenses, quantities, checklists, pours, contracts, cashflow, dollarRates] = await Promise.all([
    getProjectTasks(project.id),
    getOpenIssueCounts(project.id),
    withMoney ? getRecordedExpensesLyd(project.id) : Promise.resolve('0'),
    withMoney ? getQuantityTableView(project.id) : Promise.resolve(null),
    maybe(getChecklistCountsView(project.id)),
    maybe(getConcreteLogView(project.id)),
    withMoney ? maybe(getContractsView(project.id)) : Promise.resolve(null),
    withMoney ? maybe(getCashflowView(project, today)) : Promise.resolve(null),
    // The market dollar (0051), as the decision screen shows it: money access and the flag 'forecast' (R6).
    withMoney ? maybe(isFeatureEnabled('forecast').then((on) => (on ? getDollarRates() : []))) : Promise.resolve(null),
  ]);
  return assistantFacts({
    project,
    tasks,
    today,
    openIssues: issues.total,
    recordedExpensesLyd: expenses,
    materials: (quantities?.items ?? []).map((r) => ({ material: r.item.material, unit: r.item.unit, progress: r.progress })),
    checklists: checklists ?? undefined,
    pours: pours ? { count: pours.count, totalM3: pours.totalM3.toString(), reminders: pours.reminders.length } : undefined,
    contracts: contracts?.contracts.map((c) => ({
      title: c.title,
      value: c.summary.value.toString(),
      paid: c.summary.paid.toString(),
      remaining: c.summary.remaining.toString(),
      retained: c.summary.retained.toString(),
    })),
    contractsTotal: contracts?.totalValue.toString(),
    cashflow: cashflow
      ? {
          until: cashflow.window.until,
          income: cashflow.window.income.toString(),
          obligations: cashflow.window.obligations.toString(),
          overdue: cashflow.items.filter((m) => m.overdue).length,
        }
      : undefined,
    dollar: dollarRates ? latestDollar(dollarRates) : undefined,
  });
}
