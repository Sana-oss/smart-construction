import { isUuid } from '@/shared-kernel';
import { itemProgress } from '../domain/quantities';
import {
  hasSurplus,
  latestCounts,
  stockCountResult,
  uncountedLines,
  validateStockCount,
  type StockCountErrorCode,
  type StockCountRecord,
  type StockCountResult,
} from '../domain/stock-count';
import type { ItemRecord, QuantityFailure, QuantityStore } from './quantities';

// Use cases: the stock count «جرد المتبقي» (3.23 slice 1; FR-MAT-07; design S25.1). Run on the server as the signed-in user,
// under RLS (0038: members read; the owner and the engineer count; the owner deletes any count, the engineer his own).
// Consumption needs the purchases, which are money (0035): it is computed only for someone who may see money, and the
// purchases are not even asked for otherwise (an engineer without money would get an empty list and a wrong figure).

export interface StockCountRow extends StockCountRecord {
  /** Who counted (auth user id), to offer «حذف» on one's own counts. */
  countedBy: string | null;
}

export interface NewStockCount {
  projectId: string;
  itemId: string;
  remainingQty: string;
  phaseId: string | null;
  clientOpId: string;
}

/** Port. The Supabase adapter is infra/supabase-stock-store.ts; tests use a fake. */
export interface StockStore {
  listCounts(projectId: string): Promise<StockCountRow[]>;
  /** record_stock_count (0038): the count and its stock.counted event in one transaction; idempotent on clientOpId. */
  recordCount(c: NewStockCount): Promise<{ status: 'done'; id: string; created: boolean } | { status: 'failed'; reason: QuantityFailure }>;
  /** 'not_found' when nothing was deleted (not visible, or not one's own). */
  deleteCount(projectId: string, id: string): Promise<{ status: 'done' } | { status: 'failed'; reason: QuantityFailure }>;
}

export interface StockLine {
  item: ItemRecord;
  /** The newest count, or null if the line was never counted. */
  latest: StockCountRow | null;
  /** Only for someone who sees money, and only once counted. */
  result: StockCountResult | null;
  /** The newest count left something on site: suggest carrying it to the next phase. */
  surplus: boolean;
}

export interface StockOverview {
  /** By material, like the quantity table. */
  lines: StockLine[];
  countedLines: number;
  /** Lines whose consumption is above the allowed quantity (FR-MAT-07). 0 when money is hidden. */
  overLines: number;
}

async function readAll(quantities: QuantityStore, stock: StockStore, projectId: string, withMoney: boolean) {
  const [items, counts, purchases] = await Promise.all([
    quantities.listItems(projectId),
    stock.listCounts(projectId),
    withMoney ? quantities.listPurchases(projectId) : Promise.resolve([]),
  ]);
  const resultOf = (item: ItemRecord, remaining: string): StockCountResult | null =>
    withMoney
      ? stockCountResult(itemProgress(item.plannedQty, item.wastePct, purchases.filter((p) => p.itemId === item.id).map((p) => p.qty)), remaining)
      : null;
  return { items, counts, resultOf };
}

/** Design S25.1 «جرد المتبقي»: every line with its newest count. */
export async function getStockOverview(quantities: QuantityStore, stock: StockStore, projectId: string, withMoney: boolean): Promise<StockOverview> {
  const { items, counts, resultOf } = await readAll(quantities, stock, projectId, withMoney);
  const latest = latestCounts(counts);
  const lines = items
    .map((item): StockLine => {
      const l = latest.get(item.id) ?? null;
      return { item, latest: l, result: l ? resultOf(item, l.remainingQty) : null, surplus: l ? hasSurplus(l.remainingQty) : false };
    })
    .sort((a, b) => a.item.material.localeCompare(b.item.material, 'ar'));
  return {
    lines,
    countedLines: lines.filter((l) => l.latest !== null).length,
    overLines: lines.filter((l) => l.result?.isOverAllowance).length,
  };
}

export interface StockItem extends StockLine {
  /** Every count of the line, newest first. */
  history: StockCountRow[];
}

/** One line's counts. null = not in this project (or not visible to this user). */
export async function getStockItem(quantities: QuantityStore, stock: StockStore, projectId: string, itemId: string, withMoney: boolean): Promise<StockItem | null> {
  if (!isUuid(itemId)) return null;
  const { items, counts, resultOf } = await readAll(quantities, stock, projectId, withMoney);
  const item = items.find((i) => i.id === itemId.toLowerCase());
  if (!item) return null;
  const history = counts
    .filter((c) => c.quantityItemId === item.id)
    .sort((a, b) => Date.parse(b.countedAt) - Date.parse(a.countedAt) || b.id.localeCompare(a.id));
  const latest = history[0] ?? null;
  return { item, latest, result: latest ? resultOf(item, latest.remainingQty) : null, surplus: latest ? hasSurplus(latest.remainingQty) : false, history };
}

export interface StockCountCommand {
  remaining: string;
  phaseId?: string | null;
  /** Made once by the page for each form (crypto.randomUUID): a resent form records nothing new. */
  clientOpId?: string | null;
}

export type RecordStockCountResult =
  | { ok: true; id: string; duplicate: boolean }
  | { ok: false; kind: 'invalid'; errors: Partial<Record<'remaining' | 'phaseId', StockCountErrorCode>> }
  | { ok: false; kind: 'failed'; reason: QuantityFailure };

/** FR-MAT-07: records what is left of one line. */
export async function recordStockCount(store: StockStore, projectId: string, itemId: string, command: StockCountCommand): Promise<RecordStockCountResult> {
  if (!isUuid(projectId) || !isUuid(command.clientOpId)) return { ok: false, kind: 'failed', reason: 'rejected' };
  const v = validateStockCount({ quantityItemId: itemId, remaining: command.remaining, phaseId: command.phaseId });
  if (!v.ok) {
    if (v.errors.quantityItemId) return { ok: false, kind: 'failed', reason: 'not_found' };
    const { remaining, phaseId } = v.errors;
    return { ok: false, kind: 'invalid', errors: { ...(remaining && { remaining }), ...(phaseId && { phaseId }) } };
  }
  const r = await store.recordCount({
    projectId,
    itemId: v.value.quantityItemId,
    remainingQty: v.value.remainingQty,
    phaseId: v.value.phaseId,
    clientOpId: command.clientOpId!.toLowerCase(),
  });
  return r.status === 'done' ? { ok: true, id: r.id, duplicate: !r.created } : { ok: false, kind: 'failed', reason: r.reason };
}

export async function deleteStockCount(store: StockStore, projectId: string, id: string) {
  if (!isUuid(projectId) || !isUuid(id)) return { status: 'failed' as const, reason: 'not_found' as const };
  return store.deleteCount(projectId, id.toLowerCase());
}

/** FR-PRJ-06: the lines of a phase never counted (for the warning when the phase is finished). */
export async function getUncountedLinesOfPhase(quantities: QuantityStore, stock: StockStore, projectId: string, phaseId: string): Promise<ItemRecord[]> {
  const [items, counts] = await Promise.all([quantities.listItems(projectId), stock.listCounts(projectId)]);
  return uncountedLines(items, counts, phaseId).sort((a, b) => a.material.localeCompare(b.material, 'ar'));
}
