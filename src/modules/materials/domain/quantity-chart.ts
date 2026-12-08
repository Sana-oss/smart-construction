import Decimal from 'decimal.js';
import type { ItemProgress } from './quantities';

// «المطلوب مقابل المشترى» (S20.1; FR-MAT-02, FR-MAT-03; decision of 8 Dec 2026): a thin bar in each line of the quantity
// table, and «بقي شراء N» in the table's heading. Kept light at the owner's request, so the page is not crowded. Pure: no
// React, no database. The bar only draws what itemProgress already says in words; it never suggests a quantity or a waste.
//
// The bar's full width is the larger of the allowed quantity (planned + the engineer's waste) and what was bought, so a
// line bought past its allowance still fits: the part within the allowance is solid, the part above it is striped.

export type BarState = 'none' | 'partial' | 'done' | 'over';

export interface QuantityBar {
  state: BarState;
  /** Bought within the allowance, as a share of the bar (0–100, one decimal). */
  boughtPct: number;
  /** Bought above the allowance (0 unless state = 'over'). */
  overPct: number;
}

const pct = (part: Decimal, whole: Decimal) => (whole.lte(0) ? 0 : part.div(whole).times(100).toDecimalPlaces(1).toNumber());

export function quantityBar(p: ItemProgress): QuantityBar {
  const scale = Decimal.max(p.allowedQty, p.purchasedQty);
  const within = Decimal.min(p.purchasedQty, p.allowedQty);
  const state: BarState = p.isOver ? 'over' : p.purchasedQty.lte(0) ? 'none' : p.purchasedQty.lt(p.plannedQty) ? 'partial' : 'done';
  return { state, boughtPct: pct(within, scale), overPct: p.isOver ? pct(p.overBy, scale) : 0 };
}

export interface QuantitySummary {
  total: number;
  /** Lines with something of the planned quantity still to buy. */
  toBuy: number;
}

export function quantitySummary(rows: readonly ItemProgress[]): QuantitySummary {
  return { total: rows.length, toBuy: rows.filter((p) => p.remainingQty.gt(0)).length };
}
