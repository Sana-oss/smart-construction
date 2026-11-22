'use server';

// Server Actions for extra works (FR-FIN-10). Run on the server as the signed-in user, under RLS. The project comes from
// the session, never from the form; the use cases check every value; the database audits every change (0022).

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { getMyProject } from '@/modules/projects';
import { createServerSupabase } from '@/platform/supabase/server';
import { addExtra, linkExtraToContract, removeExtra, setExtraStatus, updateExtra } from '../application/extras';
import type { ExtraField } from '../domain/extras';
import { supabaseExtraStore } from '../infra/supabase-extra-store';
import { cashflowFailedAr, expenseErrorsAr } from './messages.ar';
import { EXTRAS_PATH } from './routes';

const FIELDS = ['title', 'cost', 'occurredOn', 'phaseId', 'contractId', 'status', 'note'] as const;

export interface ExtraFormState {
  fieldErrors?: Partial<Record<ExtraField, string>>;
  formError?: string;
  values?: Partial<Record<(typeof FIELDS)[number], string>>;
  /** Editing an approved work changes the contingency use: the owner confirms first (D2). */
  needsConfirmation?: boolean;
}

export async function addExtraAction(_prev: ExtraFormState, form: FormData): Promise<ExtraFormState> {
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? '')])) as Record<(typeof FIELDS)[number], string>;
  const project = await getMyProject();
  if (!project) return { formError: cashflowFailedAr.no_project, values };
  // The phase must be one of this project's (the database checks again, 0022).
  if (values.phaseId && !project.phases.some((p) => p.id === values.phaseId.trim().toLowerCase())) {
    return { fieldErrors: { phaseId: expenseErrorsAr.unknown_choice }, values };
  }
  const result = await addExtra(supabaseExtraStore(await createServerSupabase()), { ...values, projectId: project.id }, todayInTripoli());
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: cashflowFailedAr[result.reason], values };
    const fieldErrors: ExtraFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= expenseErrorsAr[e.code];
    return { fieldErrors, values };
  }
  revalidatePath('/', 'layout');
  redirect(`${EXTRAS_PATH}?done=added`);
}

/** Bound to one work by the page: edit every field (owner's decision of 22 Nov 2026). */
export async function updateExtraAction(id: string, _prev: ExtraFormState, form: FormData): Promise<ExtraFormState> {
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? '')])) as Record<(typeof FIELDS)[number], string>;
  const project = await getMyProject();
  if (!project) return { formError: cashflowFailedAr.no_project, values };
  if (values.phaseId && !project.phases.some((p) => p.id === values.phaseId.trim().toLowerCase())) {
    return { fieldErrors: { phaseId: expenseErrorsAr.unknown_choice }, values };
  }
  const result = await updateExtra(
    supabaseExtraStore(await createServerSupabase()),
    { ...values, projectId: project.id, id, confirmed: form.get('confirmed') === 'on' },
    todayInTripoli(),
  );
  if (!result.ok) {
    if (result.kind === 'needs_confirmation') return { needsConfirmation: true, values };
    if (result.kind === 'failed') return { formError: cashflowFailedAr[result.reason], values };
    const fieldErrors: ExtraFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= expenseErrorsAr[e.code];
    return { fieldErrors, values };
  }
  revalidatePath('/', 'layout');
  redirect(`${EXTRAS_PATH}?done=edited`);
}

/** Bound to one row and one status: approve, or reject. */
export async function setExtraStatusAction(id: string, status: string): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(EXTRAS_PATH);
  const result = await setExtraStatus(supabaseExtraStore(await createServerSupabase()), { projectId: project.id, id, status });
  revalidatePath('/', 'layout');
  redirect(result.ok ? `${EXTRAS_PATH}?done=changed` : EXTRAS_PATH);
}

/** Bound to one row: link the work to a contract, or unlink it (the empty choice). 3.16 deepening. */
export async function setExtraContractAction(id: string, form: FormData): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(EXTRAS_PATH);
  const contractId = String(form.get('contractId') ?? '');
  const result = await linkExtraToContract(supabaseExtraStore(await createServerSupabase()), { projectId: project.id, id, contractId });
  revalidatePath('/', 'layout');
  redirect(result.ok ? `${EXTRAS_PATH}?done=${contractId.trim() === '' ? 'unlinked' : 'linked'}` : EXTRAS_PATH);
}

export async function deleteExtraAction(id: string): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(EXTRAS_PATH);
  const result = await removeExtra(supabaseExtraStore(await createServerSupabase()), { projectId: project.id, id });
  revalidatePath('/', 'layout');
  redirect(result.ok ? `${EXTRAS_PATH}?done=deleted` : EXTRAS_PATH);
}
