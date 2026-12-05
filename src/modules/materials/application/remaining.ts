import { remainingLines, type RemainingLine } from '../domain/remaining';
import type { MarketStore } from './market';
import type { PriceStore } from './prices';
import type { QuantityStore } from './quantities';

/**
 * What is still to buy with its last known price (FR-DEC-07), for the completion forecast. Reads the quantity table, its purchases,
 * the price log and the approved market prices of the linked materials, as the signed-in user (RLS).
 * @param today the date in Libya, "YYYY-MM-DD".
 */
export async function getRemainingLines(
  stores: { quantities: Pick<QuantityStore, 'listItems' | 'listPurchases'>; prices: Pick<PriceStore, 'list'>; market: Pick<MarketStore, 'listMaterials' | 'listPrices'> },
  project: { id: string; city: string | null },
  today: string,
): Promise<RemainingLine[]> {
  const [items, purchases, priceLog] = await Promise.all([
    stores.quantities.listItems(project.id),
    stores.quantities.listPurchases(project.id),
    stores.prices.list(project.id),
  ]);
  const linked = [...new Set(items.map((i) => i.marketMaterialId).filter((id): id is string => !!id))];
  const [marketMaterials, marketPrices] =
    linked.length > 0 ? await Promise.all([stores.market.listMaterials(), stores.market.listPrices(linked)]) : [[], []];
  return remainingLines({ items, purchases, priceLog, marketMaterials, marketPrices, projectCity: project.city, today });
}
