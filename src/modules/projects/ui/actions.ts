'use server';

// Server Action for the wizard's last step: create the first project (FR-PRJ-01). Runs as the signed-in owner
// (RLS); the browser's answers are re-validated here by the same domain rules, never trusted as they are.

import { revalidatePath } from 'next/cache';
import { writeActiveProjectCookie } from '@/platform/active-project';
import { createServerSupabase } from '@/platform/supabase/server';
import { createFirstProject, type WizardDraft } from '../application/create-first-project';
import { supabaseProjectGateway } from '../infra/supabase-project-gateway';
import { toFieldErrors } from './field-errors';
import { createFailedAr, wizardTextAr, type SetupFieldErrors } from './messages.ar';

export type CreateProjectState =
  // firstProject: the owner had no project before (none active, owned or invited): the home screen opens the guided tour once.
  | { ok: true; firstProject: boolean }
  | { ok: false; message: string; fieldErrors?: SetupFieldErrors; needsConfirmation?: boolean };

const TEXT_FIELDS = [
  'name',
  'city',
  'otherCity',
  'projectType',
  'buildingArea',
  'totalBudget',
  'availableNow',
  'spentBefore',
  'contingencyPct',
] as const;

/** Keep only the known fields, as strings: whatever else the browser sends is dropped. */
function sanitize(raw: unknown): WizardDraft {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const draft: WizardDraft = {};
  for (const k of TEXT_FIELDS) if (typeof src[k] === 'string') draft[k] = src[k] as string;
  if (typeof src.currentPhase === 'number' && Number.isInteger(src.currentPhase)) draft.currentPhase = src.currentPhase;
  // Positions of earlier phases marked "not finished": whole numbers only, at most a template's worth.
  if (Array.isArray(src.unfinishedPhases)) {
    draft.unfinishedPhases = src.unfinishedPhases.filter((p): p is number => typeof p === 'number' && Number.isInteger(p)).slice(0, 50);
  }
  draft.overBudgetConfirmed = src.overBudgetConfirmed === true;
  return draft;
}

export async function createFirstProjectAction(raw: unknown): Promise<CreateProjectState> {
  const gateway = supabaseProjectGateway(await createServerSupabase());
  const firstProject = (await gateway.activeProjectIds()).length === 0;
  const result = await createFirstProject(gateway, sanitize(raw));

  if (result.ok) {
    // The new project is the one the owner works on now.
    await writeActiveProjectCookie(result.projectId);
    revalidatePath('/', 'layout');
    return { ok: true, firstProject };
  }
  switch (result.kind) {
    case 'invalid':
      return { ok: false, message: wizardTextAr.review.incomplete, fieldErrors: toFieldErrors(result.errors) };
    case 'needs_confirmation':
      return { ok: false, message: wizardTextAr.review.overBudgetNeeded, needsConfirmation: true };
    case 'failed':
      return { ok: false, message: createFailedAr[result.reason] };
  }
}
