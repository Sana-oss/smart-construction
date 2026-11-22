import Decimal from 'decimal.js';
import { isUuid, parseDecimalInput } from '@/shared-kernel';
import type { ItemProgress } from './quantities';

// Stock count «جرد المتبقي» (3.23 slice 1; FR-MAT-07; UC-21; design S25.1; owner's decisions of 22 Nov 2026, change register).
// Pure: no React, no database.
//
// The owner or the engineer counts what is left of a material on site, at any time (each count is kept, newest wins).
// consumed = purchased − remaining, compared with the allowed quantity (planned × (1 + waste %), the same figure as
// FR-MAT-03). A remaining quantity is a surplus to carry to the next phase: the app suggests it, it never moves anything.
// The system documents and warns; it never blocks (decision D2).

const D = Decimal.clone({ precision: 30, rounding: Decimal.ROUND_HALF_UP });
/** numeric(14,3): at most 11 digits before the decimal point. */
const QTY_MAX = new D('99999999999.999');

export type StockCountErrorCode = 'required' | 'invalid_number' | 'too_many_decimals' | 'too_large' | 'invalid_reference';

export interface StockCountInput {
  quantityItemId: string;
  remaining: string;
  /** Optional: the phase this count closes. Empty = no phase. */
  phaseId?: string | null;
}

export interface StockCountCommand {
  quantityItemId: string;
  /** Decimal string with 3 places (never a JS number). */
  remainingQty: string;
  phaseId: string | null;
}

export type StockCountValidation =
  | { ok: true; value: StockCountCommand }
  | { ok: false; errors: Partial<Record<'remaining' | 'quantityItemId' | 'phaseId', StockCountErrorCode>> };

/** Reads «الكمية المتبقية». Zero is a valid count (nothing left); a sign is not a number here (parseDecimalInput). */
export function readRemaining(raw: string | null | undefined): { ok: true; value: Decimal } | { ok: false; code: StockCountErrorCode } {
  if ((raw ?? '').trim() === '') return { ok: false, code: 'required' };
  const parsed = parseDecimalInput(raw);
  if (parsed === null) return { ok: false, code: 'invalid_number' };
  if ((parsed.split('.')[1] ?? '').length > 3) return { ok: false, code: 'too_many_decimals' };
  const value = new D(parsed);
  if (value.gt(QTY_MAX)) return { ok: false, code: 'too_large' };
  return { ok: true, value };
}

export function validateStockCount(input: StockCountInput): StockCountValidation {
  const errors: Partial<Record<'remaining' | 'quantityItemId' | 'phaseId', StockCountErrorCode>> = {};
  const remaining = readRemaining(input.remaining);
  if (!remaining.ok) errors.remaining = remaining.code;
  const itemId = (input.quantityItemId ?? '').trim().toLowerCase();
  if (!isUuid(itemId)) errors.quantityItemId = 'invalid_reference';
  const phaseRaw = (input.phaseId ?? '').trim().toLowerCase();
  const phaseId = phaseRaw === '' ? null : phaseRaw;
  if (phaseId !== null && !isUuid(phaseId)) errors.phaseId = 'invalid_reference';
  if (!remaining.ok || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { quantityItemId: itemId, remainingQty: remaining.value.toFixed(3), phaseId } };
}

export interface StockCountResult {
  remainingQty: Decimal;
  /** purchased − remaining, never below 0. */
  consumedQty: Decimal;
  /** The allowed quantity of the line (planned × (1 + waste %)). */
  allowedQty: Decimal;
  /** More counted on site than was ever bought: a counting or recording mistake to check, not a consumption. */
  countAbovePurchases: boolean;
  /** FR-MAT-07: consumed above the allowed quantity (warn the owner; decision D2). */
  isOverAllowance: boolean;
  /** How much consumed above the allowed quantity, or 0. */
  overBy: Decimal;
  /** What is left is a surplus to carry to the next phase (a suggestion only). */
  surplusQty: Decimal;
}

/** Where a line stands after a count. `progress` is the line's purchases (itemProgress, FR-MAT-02). */
export function stockCountResult(progress: ItemProgress, remainingQty: Decimal.Value): StockCountResult {
  const remaining = new D(remainingQty);
  const consumed = Decimal.max(progress.purchasedQty.minus(remaining), 0);
  const over = consumed.minus(progress.allowedQty);
  return {
    remainingQty: remaining,
    consumedQty: consumed,
    allowedQty: progress.allowedQty,
    countAbovePurchases: remaining.gt(progress.purchasedQty),
    isOverAllowance: over.gt(0),
    overBy: Decimal.max(over, 0),
    surplusQty: remaining,
  };
}

/** Something left on site is a surplus to carry to the next phase (a suggestion; works without money). */
export function hasSurplus(remainingQty: Decimal.Value): boolean {
  return new D(remainingQty).gt(0);
}

export interface StockCountRecord {
  id: string;
  quantityItemId: string;
  phaseId: string | null;
  remainingQty: string;
  countedAt: string;
}

/** The latest count of each line (history is kept; the newest one is the line's current count). */
export function latestCounts<T extends StockCountRecord>(records: T[]): Map<string, T> {
  const latest = new Map<string, T>();
  for (const r of records) {
    const seen = latest.get(r.quantityItemId);
    const t = Date.parse(r.countedAt);
    const s = seen ? Date.parse(seen.countedAt) : Number.NEGATIVE_INFINITY;
    if (!seen || t > s || (t === s && r.id > seen.id)) latest.set(r.quantityItemId, r);
  }
  return latest;
}

/**
 * FR-PRJ-06 (3.23 slice 2): the lines of a phase never counted, for the warning when the phase is finished. Only lines linked to
 * this phase count; a count of any date counts (the owner's decision: «a line of this phase was never counted»). Same order.
 */
export function uncountedLines<T extends { id: string; phaseId: string | null }>(lines: T[], counts: Pick<StockCountRecord, 'quantityItemId'>[], phaseId: string): T[] {
  const counted = new Set(counts.map((c) => c.quantityItemId));
  return lines.filter((l) => l.phaseId === phaseId && !counted.has(l.id));
}
