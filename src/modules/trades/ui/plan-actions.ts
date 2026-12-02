'use server';

// Saving a pack's plan in a phase (3.22 slice 2; design S29.2). The project, the phase and the contracts come from the session and the
// project's own data (finance's public query); RLS lets only those who may write money save it (0050).

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getContractsView } from '@/modules/finance';
import { getMyProject } from '@/modules/projects';
import { createServerSupabase } from '@/platform/supabase/server';
import { savePackPlan } from '../application/plan';
import { isTradeKey } from '../domain/packs';
import { supabasePlanStore } from '../infra/supabase-plan-store';
import { planTextAr as t } from './messages.ar';
import type { PlanFormState } from './plan-state';
import { tradePackPath } from './routes';

export async function savePackPlanAction(trade: string, phaseId: string, _prev: PlanFormState, form: FormData): Promise<PlanFormState> {
  const values = { budgetLyd: String(form.get('budgetLyd') ?? ''), contractId: String(form.get('contractId') ?? '') };
  const project = await getMyProject();
  if (!project || !isTradeKey(trade) || !project.phases.some((p) => p.id === phaseId) || !project.access.canWriteMoney) {
    return { formError: t.errors.failed, values };
  }
  const contracts = await getContractsView(project.id);
  const r = await savePackPlan(
    supabasePlanStore(await createServerSupabase()),
    project.id,
    phaseId,
    trade,
    values,
    contracts.contracts.map((c) => c.id),
  );
  if (!r.ok) {
    if (r.kind === 'failed') return { formError: t.errors.failed, values };
    const fieldErrors: PlanFormState['fieldErrors'] = {};
    for (const e of r.errors) fieldErrors[e.field] ??= t.errors[e.code];
    return { fieldErrors, values };
  }
  revalidatePath('/', 'layout');
  redirect(`${tradePackPath(trade, phaseId)}&plan=saved`);
}
