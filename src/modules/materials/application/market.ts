import { isUuid, toDb } from '@/shared-kernel';
import {
  lineMarketPrice,
  pickMarketMaterial,
  validateMarketMaterial,
  validateReview,
  validateSuggestion,
  type LineMarketPrice,
  type MarketErrorCode,
  type MarketMaterial,
  type MarketMaterialError,
  type MarketPrice,
  type PriceBasis,
  type ReviewDecision,
  type SuggestionError,
  type SourceKind,
  type SuggestionInput,
} from '../domain/market';

// Use cases: market materials, the review queue and market prices (FR-MAT-11, FR-MAT-12, FR-MAT-14; slice 2 of
// docs/forecast_plan.md). Run on the server as the signed-in user, under RLS (0052): only reviewers see the queue or write to it;
// an approved suggestion becomes a price inside the database, never through the app.

export type MarketFailure =
  | 'not_allowed' // not a reviewer, or no write access to this project's line
  | 'duplicate' // a material with this name already exists
  | 'rejected' // the database refused the values, or the suggestion was already reviewed
  | 'not_found'
  | 'unavailable';

export type MarketOutcome = { status: 'done'; id: string } | { status: 'failed'; reason: MarketFailure };

export interface PendingSuggestion {
  id: string;
  materialId: string;
  priceLyd: string;
  city: string | null;
  observedOn: string;
  sourceKind: SourceKind;
  sourceUrl: string | null;
  sourcePlace: string | null;
  priceBasis: PriceBasis | null;
  note: string | null;
  suggestedAt: string;
}

/** Port. The Supabase adapter is infra/supabase-market-store.ts; tests use a fake. */
export interface MarketStore {
  /** Is the signed-in user in market_reviewers? (They read only their own row.) */
  isReviewer(): Promise<boolean>;
  listMaterials(): Promise<MarketMaterial[]>;
  /** Approved prices of these materials, ALL of them, or throw. */
  listPrices(materialIds: readonly string[]): Promise<MarketPrice[]>;
  /** Pending suggestions, oldest first (reviewers only; RLS gives others none). */
  listPending(): Promise<PendingSuggestion[]>;
  addMaterial(m: { name: string; unit: string }): Promise<MarketOutcome>;
  addSuggestion(s: {
    materialId: string;
    priceLyd: string;
    city: string | null;
    observedOn: string;
    sourceKind: SourceKind;
    sourceUrl: string | null;
    sourcePlace: string | null;
    priceBasis: PriceBasis | null;
    note: string | null;
  }): Promise<MarketOutcome>;
  review(id: string, decision: ReviewDecision, approvedPriceLyd: string | null): Promise<MarketOutcome>;
  /** Links (or unlinks, null) a quantity line of this project to a market material. */
  linkItem(projectId: string, itemId: string, marketMaterialId: string | null): Promise<MarketOutcome>;
}

// ---------------------------------------------------------------------------------------------------------------
// Reads

export interface ReviewQueue {
  materials: MarketMaterial[];
  /** Oldest first, each with its material. */
  pending: (PendingSuggestion & { material: MarketMaterial | null })[];
}

/** The review screen (FR-MAT-14). null = the user is not a reviewer: the screen is not shown at all. */
export async function getReviewQueue(store: MarketStore): Promise<ReviewQueue | null> {
  if (!(await store.isReviewer())) return null;
  const [materials, pending] = await Promise.all([store.listMaterials(), store.listPending()]);
  return {
    materials: [...materials].sort((a, b) => a.name.localeCompare(b.name, 'ar')),
    pending: pending.map((s) => ({ ...s, material: materials.find((m) => m.id === s.materialId) ?? null })),
  };
}

/** The list a quantity line picks from (FR-MAT-11), by name. */
export async function getMarketMaterials(store: MarketStore): Promise<MarketMaterial[]> {
  return [...(await store.listMaterials())].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
}

/** What one quantity line shows about its market price (FR-MAT-12; plan q5 and q6). */
export async function getLineMarketPrice(
  store: MarketStore,
  line: { unit: string; marketMaterialId?: string | null },
  projectCity: string | null,
): Promise<{ materials: MarketMaterial[]; market: LineMarketPrice }> {
  const materials = await getMarketMaterials(store);
  const id = line.marketMaterialId ?? null;
  const prices = id ? await store.listPrices([id]) : [];
  return { materials, market: lineMarketPrice({ unit: line.unit, marketMaterialId: id }, materials, prices, projectCity) };
}

// ---------------------------------------------------------------------------------------------------------------
// Writes (reviewers; the database checks again)

export type AddMarketMaterialResult =
  | { ok: true; id: string }
  | { ok: false; kind: 'invalid'; errors: MarketMaterialError[] }
  | { ok: false; kind: 'failed'; reason: MarketFailure };

export async function addMarketMaterial(store: MarketStore, input: { name?: string | null; unit?: string | null }): Promise<AddMarketMaterialResult> {
  const v = validateMarketMaterial(input);
  if (!v.ok) return { ok: false, kind: 'invalid', errors: v.errors };
  const r = await store.addMaterial(v.value);
  return r.status === 'done' ? { ok: true, id: r.id } : { ok: false, kind: 'failed', reason: r.reason };
}

export type SuggestPriceResult =
  | { ok: true; id: string }
  | { ok: false; kind: 'invalid'; errors: SuggestionError[] }
  | { ok: false; kind: 'failed'; reason: MarketFailure };

/**
 * @param today the date in Libya, "YYYY-MM-DD".
 * @param cities the cities a price may name: the project wizard's list, so a price always matches a project's city (4 Dec 2026).
 */
export async function suggestPrice(store: MarketStore, input: SuggestionInput, today: string, cities: readonly string[]): Promise<SuggestPriceResult> {
  const materials = await store.listMaterials();
  const v = validateSuggestion(input, today, materials.map((m) => m.id), cities);
  if (!v.ok) return { ok: false, kind: 'invalid', errors: v.errors };
  const r = await store.addSuggestion({ ...v.value, priceLyd: toDb(v.value.priceLyd) });
  return r.status === 'done' ? { ok: true, id: r.id } : { ok: false, kind: 'failed', reason: r.reason };
}

export type ReviewResult =
  | { ok: true; decision: ReviewDecision }
  | { ok: false; kind: 'invalid'; field: 'decision' | 'correctedPrice'; code: MarketErrorCode }
  | { ok: false; kind: 'failed'; reason: MarketFailure };

/** FR-MAT-14: approve (as suggested or with the price corrected) or reject, once. The database signs who and when. */
export async function reviewSuggestion(
  store: MarketStore,
  suggestionId: string,
  input: { decision?: string | null; correctedPrice?: string | null },
): Promise<ReviewResult> {
  if (!isUuid(suggestionId)) return { ok: false, kind: 'failed', reason: 'not_found' };
  const v = validateReview(input);
  if (!v.ok) return { ok: false, kind: 'invalid', field: v.field, code: v.code };
  const price = v.value.correctedPriceLyd ? toDb(v.value.correctedPriceLyd) : null;
  const r = await store.review(suggestionId.toLowerCase(), v.value.decision, price);
  return r.status === 'done' ? { ok: true, decision: v.value.decision } : { ok: false, kind: 'failed', reason: r.reason };
}

/** FR-MAT-11: an older line is linked to a market material later (optional), or unlinked (empty). */
export async function linkItemToMarket(
  store: MarketStore,
  projectId: string,
  itemId: string,
  marketMaterialId: string | null,
): Promise<{ ok: true } | { ok: false; reason: MarketFailure }> {
  if (!isUuid(itemId)) return { ok: false, reason: 'not_found' };
  const picked = pickMarketMaterial({ marketMaterialId, material: 'x', unit: 'x' }, await store.listMaterials());
  if (!picked.ok) return { ok: false, reason: 'rejected' };
  const r = await store.linkItem(projectId, itemId.toLowerCase(), picked.value.marketMaterialId);
  return r.status === 'done' ? { ok: true } : { ok: false, reason: r.reason };
}
