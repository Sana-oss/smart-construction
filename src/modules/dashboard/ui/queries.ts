// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { createServerSupabase } from '@/platform/supabase/server';
import type { FactLine } from '@/modules/knowledge';
import { getQuantityTableView } from '@/modules/materials';
import { getProjectTasks, type MyProject } from '@/modules/projects';
import { getOpenIssueCounts } from '@/modules/quality';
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
  const [tasks, issues, expenses, quantities] = await Promise.all([
    getProjectTasks(project.id),
    getOpenIssueCounts(project.id),
    withMoney ? getRecordedExpensesLyd(project.id) : Promise.resolve('0'),
    withMoney ? getQuantityTableView(project.id) : Promise.resolve(null),
  ]);
  return assistantFacts({
    project,
    tasks,
    today,
    openIssues: issues.total,
    recordedExpensesLyd: expenses,
    materials: (quantities?.items ?? []).map((r) => ({ material: r.item.material, unit: r.item.unit, progress: r.progress })),
  });
}
