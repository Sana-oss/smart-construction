import { lineMarketPrice, type MarketMaterial, type MarketPrice } from './market';
import { materialKey, quoteStatus, type PriceRecord } from './price';
import { itemProgress } from './quantities';

// What is still to buy, and the last price known for it (FR-DEC-07; slice 3 of docs/forecast_plan.md, owner's decision of
// 5 Dec 2026: the dollar moves that price to the phase's day, in the decisions module). Pure: no database.
//
// Still to buy = the allowed quantity (planned + the owner's waste) − what was bought, never below zero: itemProgress's
// remainingQty, the same figure the materials screens show (owner's decision of 11 Dec 2026).
// The last known price is the NEWEST of: the line's own purchases, the owner's price log for the same material and unit (an
// expired quote is never used: FR-DEC-03), and the approved market price when its unit is the line's (the project's city, else
// general). On the same day: a purchase, then the price log, then the market. Units are never converted.

export type PriceSource = 'purchase' | 'price_log' | 'market';

export interface RemainingLine {
  itemId: string;
  phaseId: string | null;
  material: string;
  unit: string;
  /** Canonical decimal string, above zero. */
  remainingQty: string;
  lastPrice: { priceLyd: string; date: string; source: PriceSource } | null;
}

export interface RemainingInput {
  items: readonly {
    id: string;
    material: string;
    unit: string;
    plannedQty: string;
    wastePct: string;
    phaseId: string | null;
    marketMaterialId?: string | null;
  }[];
  purchases: readonly { itemId: string; qty: string; unitPriceLyd: string; purchasedOn: string; createdAt: string }[];
  priceLog: readonly PriceRecord[];
  marketMaterials: readonly MarketMaterial[];
  marketPrices: readonly MarketPrice[];
  projectCity: string | null;
  today: string;
}

const RANK: Record<PriceSource, number> = { purchase: 0, price_log: 1, market: 2 };

export function remainingLines(input: RemainingInput): RemainingLine[] {
  const out: RemainingLine[] = [];
  for (const item of input.items) {
    const own = input.purchases.filter((p) => p.itemId === item.id);
    const progress = itemProgress(item.plannedQty, item.wastePct, own.map((p) => p.qty));
    const left = progress.remainingQty; // allowed − bought: the figure the materials screens show
    if (left.lte(0)) continue;

    const candidates: { priceLyd: string; date: string; source: PriceSource; at: string }[] = [];
    for (const p of own) candidates.push({ priceLyd: p.unitPriceLyd, date: p.purchasedOn, source: 'purchase', at: p.createdAt });
    const key = materialKey(item.material, item.unit);
    for (const p of input.priceLog) {
      if (materialKey(p.material, p.unit) !== key) continue;
      if (quoteStatus(p, input.today).kind === 'expired') continue;
      candidates.push({ priceLyd: p.priceLyd, date: p.recordedOn, source: 'price_log', at: p.createdAt });
    }
    const market = lineMarketPrice(
      { unit: item.unit, marketMaterialId: item.marketMaterialId ?? null },
      input.marketMaterials,
      input.marketPrices,
      input.projectCity,
    );
    if (market.kind === 'price') {
      candidates.push({ priceLyd: market.price.priceLyd, date: market.price.observedOn, source: 'market', at: market.price.approvedAt });
    }
    candidates.sort((a, b) =>
      a.date !== b.date ? (a.date < b.date ? 1 : -1) : RANK[a.source] !== RANK[b.source] ? RANK[a.source] - RANK[b.source] : b.at.localeCompare(a.at),
    );
    const best = candidates[0];
    out.push({
      itemId: item.id,
      phaseId: item.phaseId,
      material: item.material,
      unit: item.unit,
      remainingQty: left.toFixed(3),
      lastPrice: best ? { priceLyd: best.priceLyd, date: best.date, source: best.source } : null,
    });
  }
  return out;
}
