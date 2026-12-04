import { isIsoDate, isUuid, readMoneyInput, type Money, type MoneyInputError } from '@/shared-kernel';
import { MATERIAL_MAX, MATERIAL_MIN, UNIT_MAX } from './price';

// Market materials and their market prices (FR-MAT-11, FR-MAT-12, FR-MAT-14; owner's decisions D12 and D13, 3 Dec 2026;
// slice 2 of docs/forecast_plan.md). Pure: no React, no database.
//
// A market price is NOT the owner's data: a reviewer (the owner or her teammate, plan q17) types what a published bulletin
// says, with its link, as a suggestion; a reviewer approves it, and only then does it count (plan q2, q3, q20). The user of a
// project never types a market price. Unit conversions (ton and bag, plan q6) are engineering data the engineer confirms: until
// then a quantity line whose unit differs from the market unit gets no market price at all, never a converted one.

export const SOURCE_URL_MAX = 500;
export const SOURCE_PLACE_MIN = 2;
export const SOURCE_PLACE_MAX = 80;
export const MARKET_NOTE_MAX = 200;

/**
 * Where a price was seen (owner's decision, 4 Dec 2026): a bulletin on the web, with its link; or the market itself (a shop, a
 * yard), with the place, because many prices are known on site and never published.
 */
export const SOURCE_KINDS = ['web', 'market'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/**
 * What a price includes, when its source says (owner's decision, 4 Dec 2026; docs/libya_market_terms.md): «في مكانه» at the
 * supplier, «راكب ع السيارة» loaded on the truck, «شامل النقل» delivered. Not stated = null. Two prices on different bases are
 * not the same price, so the basis is shown with the price.
 */
export const PRICE_BASES = ['at_supplier', 'loaded', 'delivered'] as const;
export type PriceBasis = (typeof PRICE_BASES)[number];

export type MarketErrorCode = MoneyInputError | 'too_short' | 'too_long' | 'unknown_choice' | 'invalid_date' | 'date_in_future' | 'invalid_url';

const clean = (s: string | null | undefined) => (s ?? '').trim().replace(/\s+/g, ' ');
const length = (s: string) => [...s].length;

/** Two names or units are the same whatever the spacing or Latin letter case. */
export const sameText = (a: string, b: string) => clean(a).toLowerCase() === clean(b).toLowerCase();

// ---------------------------------------------------------------------------------------------------------------
// A market material (added by a reviewer)

export interface MarketMaterial {
  id: string;
  name: string;
  /** The unit the market sells it by, as bulletins quote it («قنطار», «غرفة», «قطعة»), never converted. */
  unit: string;
}

export type MarketMaterialField = 'name' | 'unit';
export interface MarketMaterialError {
  field: MarketMaterialField;
  code: MarketErrorCode;
}

export function validateMarketMaterial(input: {
  name?: string | null;
  unit?: string | null;
}): { ok: true; value: { name: string; unit: string } } | { ok: false; errors: MarketMaterialError[] } {
  const errors: MarketMaterialError[] = [];
  const name = clean(input.name);
  if (name === '') errors.push({ field: 'name', code: 'required' });
  else if (length(name) < MATERIAL_MIN) errors.push({ field: 'name', code: 'too_short' });
  else if (length(name) > MATERIAL_MAX) errors.push({ field: 'name', code: 'too_long' });
  const unit = clean(input.unit);
  if (unit === '') errors.push({ field: 'unit', code: 'required' });
  else if (length(unit) > UNIT_MAX) errors.push({ field: 'unit', code: 'too_long' });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { name, unit } };
}

// ---------------------------------------------------------------------------------------------------------------
// A suggested price (waits for review)

export type SuggestionField = 'materialId' | 'price' | 'city' | 'observedOn' | 'sourceKind' | 'sourceUrl' | 'sourcePlace' | 'priceBasis' | 'note';
export interface SuggestionError {
  field: SuggestionField;
  code: MarketErrorCode;
}

export interface SuggestionInput {
  materialId?: string | null;
  price?: string | null;
  /** One of `cities` (the districts the project wizard offers), or empty = a general price, for every city (plan q5). */
  city?: string | null;
  /** The day the price was seen. */
  observedOn?: string | null;
  /** No price without its source (FR-MAT-12): a web bulletin's link, or the place in the market. */
  sourceKind?: string | null;
  sourceUrl?: string | null;
  sourcePlace?: string | null;
  /** One of PRICE_BASES, or empty = not stated. */
  priceBasis?: string | null;
  note?: string | null;
}

export interface NewSuggestion {
  materialId: string;
  priceLyd: Money;
  city: string | null;
  observedOn: string;
  sourceKind: SourceKind;
  /** Set for 'web' only. */
  sourceUrl: string | null;
  /** Set for 'market' only. */
  sourcePlace: string | null;
  priceBasis: PriceBasis | null;
  note: string | null;
}

/** A link a person can open: http or https, with a host. */
export function isWebLink(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

/**
 * @param today the date in Libya, "YYYY-MM-DD": a bulletin is something already published.
 * @param materialIds the market materials that exist: the price must be for one of them.
 * @param cities the cities a price may name (the project wizard's list), so it always matches a project's city.
 */
export function validateSuggestion(
  input: SuggestionInput,
  today: string,
  materialIds: readonly string[],
  cities: readonly string[],
): { ok: true; value: NewSuggestion } | { ok: false; errors: SuggestionError[] } {
  const errors: SuggestionError[] = [];
  const push = (field: SuggestionField, code: MarketErrorCode) => errors.push({ field, code });

  const materialId = clean(input.materialId).toLowerCase();
  if (materialId === '') push('materialId', 'required');
  else if (!isUuid(materialId) || !materialIds.includes(materialId)) push('materialId', 'unknown_choice');

  const price = readMoneyInput(input.price); // a market price is above zero
  if (!price.ok) push('price', price.code);

  const city = clean(input.city) || null;
  if (city !== null && !cities.includes(city)) push('city', 'unknown_choice');

  const observedOn = clean(input.observedOn);
  if (observedOn === '') push('observedOn', 'required');
  else if (!isIsoDate(observedOn)) push('observedOn', 'invalid_date');
  else if (observedOn > today) push('observedOn', 'date_in_future');

  const sourceKind = clean(input.sourceKind) || 'web';
  let sourceUrl: string | null = null;
  let sourcePlace: string | null = null;
  if (!(SOURCE_KINDS as readonly string[]).includes(sourceKind)) push('sourceKind', 'unknown_choice');
  else if (sourceKind === 'web') {
    const url = (input.sourceUrl ?? '').trim();
    if (url === '') push('sourceUrl', 'required');
    else if (url.length > SOURCE_URL_MAX) push('sourceUrl', 'too_long');
    else if (!isWebLink(url)) push('sourceUrl', 'invalid_url');
    else sourceUrl = url;
  } else {
    const place = clean(input.sourcePlace);
    if (place === '') push('sourcePlace', 'required');
    else if (length(place) < SOURCE_PLACE_MIN) push('sourcePlace', 'too_short');
    else if (length(place) > SOURCE_PLACE_MAX) push('sourcePlace', 'too_long');
    else sourcePlace = place;
  }

  const priceBasis = clean(input.priceBasis) || null;
  if (priceBasis !== null && !(PRICE_BASES as readonly string[]).includes(priceBasis)) push('priceBasis', 'unknown_choice');

  const note = clean(input.note) || null;
  if (note !== null && length(note) > MARKET_NOTE_MAX) push('note', 'too_long');

  if (errors.length > 0 || !price.ok) return { ok: false, errors };
  return { ok: true, value: { materialId, priceLyd: price.value, city, observedOn, sourceKind: sourceKind as SourceKind, sourceUrl, sourcePlace, priceBasis: priceBasis as PriceBasis | null, note } };
}

// ---------------------------------------------------------------------------------------------------------------
// A review: approve (as suggested, or with the price corrected) or reject (FR-MAT-14)

export type ReviewDecision = 'approved' | 'rejected';

export function validateReview(input: {
  decision?: string | null;
  correctedPrice?: string | null;
}): { ok: true; value: { decision: ReviewDecision; correctedPriceLyd: Money | null } } | { ok: false; field: 'decision' | 'correctedPrice'; code: MarketErrorCode } {
  const decision = clean(input.decision);
  if (decision !== 'approved' && decision !== 'rejected') return { ok: false, field: 'decision', code: 'unknown_choice' };
  if (clean(input.correctedPrice) === '' || decision === 'rejected') return { ok: true, value: { decision, correctedPriceLyd: null } };
  const price = readMoneyInput(input.correctedPrice);
  if (!price.ok) return { ok: false, field: 'correctedPrice', code: price.code };
  return { ok: true, value: { decision, correctedPriceLyd: price.value } };
}

// ---------------------------------------------------------------------------------------------------------------
// The market price a project sees (plan q5: its city's price when a bulletin gives one, else the general price)

export interface MarketPrice {
  materialId: string;
  /** Decimal string, LYD for one market unit. */
  priceLyd: string;
  /** null = a general price. */
  city: string | null;
  observedOn: string;
  sourceKind: SourceKind;
  /** The bulletin's link ('web'), or null. */
  sourceUrl: string | null;
  /** The place in the market ('market'), or null. */
  sourcePlace: string | null;
  /** What the price includes, or null when the source does not say. */
  priceBasis: PriceBasis | null;
  /** ISO timestamp; orders two prices of the same day. */
  approvedAt: string;
}

export type ProjectMarketPrice = { price: MarketPrice; scope: 'city' | 'general' };

const newest = (a: MarketPrice, b: MarketPrice) =>
  a.observedOn === b.observedOn ? b.approvedAt.localeCompare(a.approvedAt) : a.observedOn < b.observedOn ? 1 : -1;

/**
 * The latest approved price of one material for a project: of the project's city if there is one, else the latest general
 * price. Another city's price is never shown in place of the project's. null = no price yet.
 */
export function marketPriceFor(prices: readonly MarketPrice[], materialId: string, projectCity: string | null): ProjectMarketPrice | null {
  const mine = prices.filter((p) => p.materialId === materialId);
  const city = clean(projectCity);
  if (city !== '') {
    const local = mine.filter((p) => p.city !== null && sameText(p.city, city)).sort(newest);
    if (local.length > 0) return { price: local[0], scope: 'city' };
  }
  const general = mine.filter((p) => p.city === null).sort(newest);
  return general.length > 0 ? { price: general[0], scope: 'general' } : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Picking the material of a quantity line from the market list (FR-MAT-11)

export interface PickedMaterial {
  material: string;
  unit: string;
  marketMaterialId: string | null;
}

/**
 * The quantity-line form may name a market material. Its name and market unit fill what the owner left empty (plan q6: the
 * market unit, so the price applies as is); what the owner typed wins. No pick = a free-text line, as before.
 */
export function pickMarketMaterial(
  input: { marketMaterialId?: string | null; material?: string | null; unit?: string | null },
  materials: readonly MarketMaterial[],
): { ok: true; value: PickedMaterial } | { ok: false; code: 'unknown_choice' } {
  const material = clean(input.material);
  const unit = clean(input.unit);
  const id = clean(input.marketMaterialId).toLowerCase();
  if (id === '') return { ok: true, value: { material, unit, marketMaterialId: null } };
  const picked = materials.find((m) => m.id === id);
  if (!picked) return { ok: false, code: 'unknown_choice' };
  return { ok: true, value: { material: material || picked.name, unit: unit || picked.unit, marketMaterialId: picked.id } };
}

export type LineMarketPrice =
  | { kind: 'not_linked' }
  | { kind: 'no_price' }
  /** The line's unit is not the market's: no price until the engineer confirms the conversion (plan q6). */
  | { kind: 'other_unit'; marketUnit: string }
  | ({ kind: 'price'; marketUnit: string } & ProjectMarketPrice);

/** What a quantity line shows about its market price. */
export function lineMarketPrice(
  line: { unit: string; marketMaterialId: string | null },
  materials: readonly MarketMaterial[],
  prices: readonly MarketPrice[],
  projectCity: string | null,
): LineMarketPrice {
  const material = line.marketMaterialId ? materials.find((m) => m.id === line.marketMaterialId) : undefined;
  if (!material) return { kind: 'not_linked' };
  if (!sameText(line.unit, material.unit)) return { kind: 'other_unit', marketUnit: material.unit };
  const found = marketPriceFor(prices, material.id, projectCity);
  return found ? { kind: 'price', marketUnit: material.unit, ...found } : { kind: 'no_price' };
}
