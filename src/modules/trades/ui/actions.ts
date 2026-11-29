'use server';

// Applying a trade pack to a phase (3.22; FR-TRD-01, FR-TRD-03). The project and the phase come from the session and the project's
// phases; the lists' progress from quality's public query. With plaster gaps, nothing is saved until the owner confirms (D2); then the
// database logs the gaps in the words the owner saw.

import { redirect } from 'next/navigation';
import { getTradeListsView, checklistPath } from '@/modules/quality';
import { getMyProject } from '@/modules/projects';
import { createServerSupabase } from '@/platform/supabase/server';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { applyPack } from '../application/packs';
import { isTradeKey } from '../domain/packs';
import { supabaseTradeStore } from '../infra/supabase-trade-store';
import type { ApplyPackState } from './apply-state';
import { gapTextAr, tradesTextAr as t } from './messages.ar';

export async function applyPackAction(_prev: ApplyPackState, form: FormData): Promise<ApplyPackState> {
  const [project, on] = await Promise.all([getMyProject(), isFeatureEnabled('trades')]);
  const trade = form.get('trade');
  const phaseId = form.get('phaseId');
  const confirmed = form.get('confirmed') === 'yes';
  const canConfirm = project?.access.canWriteMoney ?? false;
  if (!project || !on || !isTradeKey(trade) || typeof phaseId !== 'string' || !project.phases.some((p) => p.id === phaseId)) {
    return { gaps: null, canConfirm, error: t.errors.unknown };
  }
  const store = supabaseTradeStore(await createServerSupabase());
  const r = await applyPack(store, { projectId: project.id, phaseId, trade, confirmed, lists: await getTradeListsView(project.id) }, gapTextAr);
  if (r.kind === 'done') redirect(checklistPath(r.checklistId));
  if (r.kind === 'needs_confirmation') {
    const packs = await store.listPacks();
    return { gaps: r.gaps.map((g) => gapTextAr(g, packs)), canConfirm, error: null };
  }
  return { gaps: null, canConfirm, error: t.errors[r.reason] };
}
