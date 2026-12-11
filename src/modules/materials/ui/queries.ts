// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { createServerSupabase } from '@/platform/supabase/server';
import {
  getCalculatorCoefficients,
  getRebarCalculator,
  runGeometricCalculator,
  type GeometricCalculation,
  type GeometricKind,
  type RebarCalculatorView,
} from '../application/calculators';
import { getLineMarketPrice, getMarketMaterials, getReviewQueue, type ReviewQueue } from '../application/market';
import { getItemDetail, getQuantityTable, type ItemDetail, type QuantityTable } from '../application/quantities';
import { getPriceHistory, getPriceLog, getPurchasePrices, type PriceLog, type PriceWithStatus } from '../application/prices';
import { getStockItem, getStockOverview, getUncountedLinesOfPhase, type StockItem, type StockOverview } from '../application/stock';
import { priceWarnings, type PriceWarnings } from '../domain/price';
import type { RebarInput } from '../domain/calculators';
import type { LineMarketPrice, MarketMaterial } from '../domain/market';
import { supabaseCoefficientReader } from '../infra/supabase-coefficient-reader';
import { supabaseMarketStore } from '../infra/supabase-market-store';
import { supabasePriceStore } from '../infra/supabase-price-store';
import { supabaseQuantityStore } from '../infra/supabase-quantity-store';
import { supabaseStockStore } from '../infra/supabase-stock-store';
import { stockTextAr } from './messages.ar';
import { getRemainingLines } from '../application/remaining';
import type { RemainingLine } from '../domain/remaining';

/** The price log (design S24.1). `today` is the date in Libya. */
export async function getProjectPriceLog(projectId: string, today: string): Promise<PriceLog> {
  const supabase = await createServerSupabase();
  return getPriceLog(supabasePriceStore(supabase), projectId, today, await getPurchasePrices(supabaseQuantityStore(supabase), projectId));
}

/** One material's history (design S24.2). */
export async function getProjectPriceHistory(projectId: string, material: string, unit: string, today: string): Promise<PriceWithStatus[]> {
  const supabase = await createServerSupabase();
  const bought = await getPurchasePrices(supabaseQuantityStore(supabase), projectId);
  return getPriceHistory(supabasePriceStore(supabase), projectId, material, unit, today, bought);
}

/** What the price log says should not be trusted as it is (for the 3.7 comparison, FR-DEC-03). */
export async function getProjectPriceWarnings(projectId: string, today: string): Promise<PriceWarnings> {
  // A recent purchase is a recent price too (one rule, 11 Dec 2026): it keeps a material from being called «قديم».
  const supabase = await createServerSupabase();
  const [logged, bought] = await Promise.all([supabasePriceStore(supabase).list(projectId), getPurchasePrices(supabaseQuantityStore(supabase), projectId)]);
  return priceWarnings([...logged, ...bought], today);
}

/** The rebar calculator (design S22): the stored coefficient, and the calculation when the form was sent. */
export async function getRebarCalculatorView(input: RebarInput | null): Promise<RebarCalculatorView> {
  return getRebarCalculator(supabaseCoefficientReader(await createServerSupabase()), input);
}

/** The quantity table (design S20.1 «بنود المواد»). */
/**
 * One of the other calculators (design S23): the calculation when the form was sent, null otherwise. Cement and sand read their
 * two stored coefficients (0047) first; a failed read shows the «no coefficient» notice, never a guessed number.
 */
export async function getGeometricCalculatorView(
  kind: GeometricKind,
  values: Partial<Record<string, string>>,
  rows = 1,
): Promise<GeometricCalculation | null> {
  if (Object.keys(values).length === 0) return null;
  const coefficients = await getCalculatorCoefficients(supabaseCoefficientReader(await createServerSupabase()), kind).catch(() => null);
  return runGeometricCalculator(kind, values, coefficients, rows);
}

export async function getQuantityTableView(projectId: string): Promise<QuantityTable> {
  return getQuantityTable(supabaseQuantityStore(await createServerSupabase()), projectId);
}

/** One line (design S20.2). null = not in this project. */
export async function getItemDetailView(projectId: string, itemId: string): Promise<ItemDetail | null> {
  const supabase = await createServerSupabase();
  return getItemDetail(supabaseQuantityStore(supabase), projectId, itemId, await supabasePriceStore(supabase).list(projectId));
}

/** Stock count (design S25.1). `withMoney`: may this user see money? Only then are purchases read and consumption shown. */
export async function getStockOverviewView(projectId: string, withMoney: boolean): Promise<StockOverview> {
  const supabase = await createServerSupabase();
  return getStockOverview(supabaseQuantityStore(supabase), supabaseStockStore(supabase), projectId, withMoney);
}

/** One line's counts. null = not in this project. */
export async function getStockItemView(projectId: string, itemId: string, withMoney: boolean): Promise<StockItem | null> {
  const supabase = await createServerSupabase();
  return getStockItem(supabaseQuantityStore(supabase), supabaseStockStore(supabase), projectId, itemId, withMoney);
}

/** FR-PRJ-06: one line per material of the phase never counted, for the warning when the phase is finished. Empty = none. */
export async function getUncountedLinesOfPhaseAr(projectId: string, phaseId: string): Promise<string[]> {
  const supabase = await createServerSupabase();
  const lines = await getUncountedLinesOfPhase(supabaseQuantityStore(supabase), supabaseStockStore(supabase), projectId, phaseId);
  return lines.map((l) => stockTextAr.gapNotCounted(l.material));
}

/** The review screen (FR-MAT-14). null = the signed-in user is not a reviewer. */
export async function getMarketReviewView(): Promise<ReviewQueue | null> {
  return getReviewQueue(supabaseMarketStore(await createServerSupabase()));
}

/** The market materials a quantity line picks from (FR-MAT-11). */
export async function getMarketMaterialsView(): Promise<MarketMaterial[]> {
  return getMarketMaterials(supabaseMarketStore(await createServerSupabase()));
}

/** One line's market price (FR-MAT-12): its city's, else the general one (plan q5); none in another unit (plan q6). */
export async function getItemMarketView(
  line: { unit: string; marketMaterialId?: string | null },
  projectCity: string | null,
): Promise<{ materials: MarketMaterial[]; market: LineMarketPrice }> {
  return getLineMarketPrice(supabaseMarketStore(await createServerSupabase()), line, projectCity);
}

/** What is still to buy and its last known price (FR-DEC-07), for the completion forecast. `today` is the date in Libya. */
export async function getRemainingMaterials(project: { id: string; city: string | null }, today: string): Promise<RemainingLine[]> {
  const supabase = await createServerSupabase();
  return getRemainingLines(
    { quantities: supabaseQuantityStore(supabase), prices: supabasePriceStore(supabase), market: supabaseMarketStore(supabase) },
    project,
    today,
  );
}
