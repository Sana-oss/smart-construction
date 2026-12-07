'use server';

// Server Actions: save or remove where the plot is (FR-PRJ-07). Run as the signed-in user: RLS lets only the owner write (0060); the
// point is checked again by the domain rules.

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { isUuid } from '@/shared-kernel';
import { createServerSupabase } from '@/platform/supabase/server';
import { removeSiteLocation, saveSiteLocation } from '../application/site-location';
import type { SiteLocation } from '../domain/site-location';
import { supabaseSiteLocationStore } from '../infra/supabase-site-location-store';
import { siteTextAr as t } from './messages.ar';
import { SITE_PATH } from './routes';

type Field = keyof SiteLocation;

export interface SiteFormState {
  formError?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  values?: Partial<Record<Field, string>>;
}

/** Bound to the project id by the page. */
export async function saveSiteAction(projectId: string, _prev: SiteFormState, form: FormData): Promise<SiteFormState> {
  const values: Partial<Record<Field, string>> = {};
  for (const f of ['latitude', 'longitude'] as const) {
    const v = form.get(f);
    if (typeof v === 'string') values[f] = v;
  }
  if (!isUuid(projectId)) return { formError: t.failed, values };
  const result = await saveSiteLocation(supabaseSiteLocationStore(await createServerSupabase()), projectId, values);
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: t.failed, values };
    const fieldErrors: SiteFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= t.errors[e.code];
    return { fieldErrors, values };
  }
  revalidatePath(SITE_PATH);
  redirect(`${SITE_PATH}?saved=1`);
}

export interface RemoveSiteState {
  error?: string;
}

/** Called by the form with the project id; redirects when done, so it returns only on an error. */
export async function removeSiteAction(projectId: string): Promise<RemoveSiteState> {
  if (!isUuid(projectId)) return { error: t.removeFailed };
  const removed = await removeSiteLocation(supabaseSiteLocationStore(await createServerSupabase()), projectId);
  if (!removed) return { error: t.removeFailed };
  revalidatePath(SITE_PATH);
  redirect(`${SITE_PATH}?removed=1`);
}
