'use server';

// Server Actions for market materials and market prices (FR-MAT-11, FR-MAT-14; 0052). Run on the server as the signed-in user,
// under RLS: only reviewers may add materials, suggest or review prices (the database refuses anyone else); a project's writer may
// link one of its lines. The use cases check every value first; the database checks again and signs every review.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getMyProject, LIBYA_DISTRICTS } from '@/modules/projects';
import { createServerSupabase } from '@/platform/supabase/server';
import { todayInTripoli } from '@/shared-kernel';
import { addMarketMaterial, linkItemToMarket, reviewSuggestion, suggestPrice } from '../application/market';
import type { MarketMaterialField, SuggestionField } from '../domain/market';
import { supabaseMarketStore } from '../infra/supabase-market-store';
import { marketErrorsAr, marketFailedAr } from './messages.ar';
import { itemPath, MARKET_REVIEW_PATH, MATERIALS_PATH } from './routes';

const store = async () => supabaseMarketStore(await createServerSupabase());
const text = (form: FormData, key: string) => String(form.get(key) ?? '');

export interface MarketFormState<F extends string> {
  fieldErrors?: Partial<Record<F, string>>;
  formError?: string;
  /** What the reviewer typed, sent back after an error (React resets the form). */
  values?: Partial<Record<F, string>>;
}

const SUGGESTION_FIELDS = ['materialId', 'price', 'city', 'observedOn', 'sourceKind', 'sourceUrl', 'sourcePlace', 'priceBasis', 'note'] as const;

export async function suggestPriceAction(_prev: MarketFormState<SuggestionField>, form: FormData): Promise<MarketFormState<SuggestionField>> {
  const values = Object.fromEntries(SUGGESTION_FIELDS.map((k) => [k, text(form, k)])) as Record<SuggestionField, string>;
  // The city is one of the project wizard's districts, so a price always matches a project's city (owner, 4 Dec 2026).
  const result = await suggestPrice(await store(), values, todayInTripoli(), LIBYA_DISTRICTS);
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: marketFailedAr[result.reason], values };
    const fieldErrors: MarketFormState<SuggestionField>['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= marketErrorsAr[e.code];
    return { fieldErrors, values };
  }
  revalidatePath(MARKET_REVIEW_PATH);
  redirect(`${MARKET_REVIEW_PATH}?done=suggested`);
}

export async function addMarketMaterialAction(_prev: MarketFormState<MarketMaterialField>, form: FormData): Promise<MarketFormState<MarketMaterialField>> {
  const values = { name: text(form, 'name'), unit: text(form, 'unit') };
  const result = await addMarketMaterial(await store(), values);
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: marketFailedAr[result.reason], values };
    const fieldErrors: MarketFormState<MarketMaterialField>['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= marketErrorsAr[e.code];
    return { fieldErrors, values };
  }
  revalidatePath(MARKET_REVIEW_PATH);
  redirect(`${MARKET_REVIEW_PATH}?done=material_added`);
}

/** One suggestion's row: the pressed button says approve or reject; the corrected price is optional. */
export async function reviewSuggestionAction(suggestionId: string, form: FormData): Promise<void> {
  const result = await reviewSuggestion(await store(), suggestionId, { decision: text(form, 'decision'), correctedPrice: text(form, 'correctedPrice') });
  revalidatePath(MARKET_REVIEW_PATH);
  redirect(`${MARKET_REVIEW_PATH}?done=${result.ok ? result.decision : 'review_failed'}`);
}

/** FR-MAT-11: link one line of the signed-in user's project to a market material, or unlink it (empty). */
export async function linkItemToMarketAction(itemId: string, form: FormData): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(MATERIALS_PATH);
  const materialId = text(form, 'marketMaterialId').trim() || null;
  const result = await linkItemToMarket(await store(), project.id, itemId, materialId);
  revalidatePath(MATERIALS_PATH, 'layout');
  redirect(`${itemPath(itemId)}?done=${!result.ok ? 'link_failed' : materialId ? 'linked' : 'unlinked'}`);
}
