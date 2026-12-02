// Reads for Server Components (pages). Server-only: the signed-in user's session (RLS applies).

import { getTradeListsView } from '@/modules/quality';
import { createServerSupabase } from '@/platform/supabase/server';
import { phasePacks, type PackRecord, type PhasePackView } from '../application/packs';
import { supabaseTradeStore } from '../infra/supabase-trade-store';
import { getPhasePlans, type PlanRecord } from '../application/plan';
import { supabasePlanStore } from '../infra/supabase-plan-store';

export async function getPacks(): Promise<PackRecord[]> {
  return supabaseTradeStore(await createServerSupabase()).listPacks();
}

/** The five packs with their state in this phase (S29.1). */
export async function getPhasePacksView(projectId: string, phaseId: string): Promise<PhasePackView[]> {
  const [packs, lists] = await Promise.all([getPacks(), getTradeListsView(projectId)]);
  return phasePacks(packs, lists, phaseId);
}

/** For the phase page's link: how many packs are applied to this phase. */
export async function getAppliedPackCount(projectId: string, phaseId: string): Promise<{ applied: number; total: number }> {
  const views = await getPhasePacksView(projectId, phaseId);
  return { applied: views.filter((v) => v.state.kind !== 'not_applied').length, total: views.length };
}

/** The packs' plans in this phase (3.22 slice 2); empty for those who may not see money (RLS). */
export async function getPhasePlansView(projectId: string, phaseId: string): Promise<PlanRecord[]> {
  return getPhasePlans(supabasePlanStore(await createServerSupabase()), projectId, phaseId);
}
