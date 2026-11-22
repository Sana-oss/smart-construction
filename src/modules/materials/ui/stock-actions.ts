'use server';

// Server Actions for the stock count (3.23 slice 1; FR-MAT-07; design S25.1). Run on the server as the signed-in user, under
// RLS (0038): the owner and the engineer count; the owner deletes any count, the engineer only his own. The project comes
// from the session, never from the form; the use cases check every value; the database audits every deletion.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getMyProject } from '@/modules/projects';
import { createServerSupabase } from '@/platform/supabase/server';
import { deleteStockCount, recordStockCount } from '../application/stock';
import { supabaseStockStore } from '../infra/supabase-stock-store';
import { qtyFailedAr, stockErrorsAr } from './messages.ar';
import { STOCK_PATH, stockItemPath } from './routes';

const FIELDS = ['remaining', 'phaseId', 'clientOpId'] as const;
type Field = (typeof FIELDS)[number];

export interface StockFormState {
  fieldErrors?: Partial<Record<'remaining' | 'phaseId', string>>;
  formError?: string;
  /** What was typed, sent back after an error (React resets the form). */
  values?: Partial<Record<Field, string>>;
}

/** Bound to one line. */
export async function recordStockCountAction(itemId: string, _prev: StockFormState, form: FormData): Promise<StockFormState> {
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? '')])) as Record<Field, string>;
  const project = await getMyProject();
  if (!project) return { formError: qtyFailedAr.no_project, values };
  // The phase must be one of this project's (the database checks again, 0038).
  if (values.phaseId && !project.phases.some((p) => p.id === values.phaseId.trim().toLowerCase())) {
    return { fieldErrors: { phaseId: stockErrorsAr.invalid_reference }, values };
  }
  const result = await recordStockCount(supabaseStockStore(await createServerSupabase()), project.id, itemId, values);
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: qtyFailedAr[result.reason], values };
    const fieldErrors: StockFormState['fieldErrors'] = {};
    if (result.errors.remaining) fieldErrors.remaining = stockErrorsAr[result.errors.remaining as keyof typeof stockErrorsAr];
    if (result.errors.phaseId) fieldErrors.phaseId = stockErrorsAr.invalid_reference;
    return { fieldErrors, values };
  }
  revalidatePath(STOCK_PATH, 'layout');
  redirect(`${stockItemPath(itemId)}?done=saved`);
}

/** Bound to one count of one line. */
export async function deleteStockCountAction(itemId: string, countId: string): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(STOCK_PATH);
  const result = await deleteStockCount(supabaseStockStore(await createServerSupabase()), project.id, countId);
  revalidatePath(STOCK_PATH, 'layout');
  redirect(`${stockItemPath(itemId)}?done=${result.status === 'done' ? 'deleted' : 'not_deleted'}`);
}
