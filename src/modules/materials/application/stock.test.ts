import { describe, expect, it, vi } from 'vitest';
import { toStockCountRow } from '../infra/supabase-stock-store';
import type { ItemRecord, PurchaseRecord, QuantityStore } from './quantities';
import { deleteStockCount, getStockItem, getUncountedLinesOfPhase, getStockOverview, recordStockCount, type StockCountRow, type StockStore } from './stock';

const PROJECT = '11111111-1111-4111-8111-111111111111';
const SAND = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CEMENT = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OP = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const item = (id: string, material: string, planned: string, waste: string): ItemRecord => ({
  id, material, unit: 'م3', plannedQty: planned, wastePct: waste, phaseId: null, source: null, verifiedBy: null,
});
const purchase = (itemId: string, qty: string): PurchaseRecord => ({
  id: `${itemId}-${qty}`, itemId, qty, unitPriceLyd: '10.000', supplier: null, purchasedOn: '2026-11-10', expenseRef: 'x', createdAt: '2026-11-10T10:00:00Z',
});
const count = (id: string, itemId: string, remaining: string, at: string): StockCountRow => ({
  id, quantityItemId: itemId, phaseId: null, remainingQty: remaining, countedAt: at, countedBy: null,
});

function stores(counts: StockCountRow[]) {
  const quantities = {
    listItems: vi.fn(async () => [item(SAND, 'رمل', '10', '10'), item(CEMENT, 'أسمنت', '100', '0')]),
    listPurchases: vi.fn(async () => [purchase(SAND, '12'), purchase(CEMENT, '100')]),
  } as unknown as QuantityStore;
  const stock: StockStore = {
    listCounts: vi.fn(async () => counts),
    recordCount: vi.fn(async () => ({ status: 'done' as const, id: 'n', created: true })),
    deleteCount: vi.fn(async () => ({ status: 'done' as const })),
  };
  return { quantities, stock };
}

describe('getStockOverview (S25.1)', () => {
  const counts = [count('1', SAND, '3', '2026-11-20T10:00:00Z'), count('2', SAND, '0.5', '2026-11-21T10:00:00Z')];

  it('shows the newest count of each line and, for someone who sees money, consumed against allowed', async () => {
    const { quantities, stock } = stores(counts);
    const v = await getStockOverview(quantities, stock, PROJECT, true);
    expect(v.lines.map((l) => l.item.material)).toEqual(['أسمنت', 'رمل']);
    const sand = v.lines[1];
    expect([sand.latest?.id, sand.result?.consumedQty.toString(), sand.result?.isOverAllowance]).toEqual(['2', '11.5', true]);
    expect([v.lines[0].latest, v.lines[0].result]).toEqual([null, null]);
    expect([v.countedLines, v.overLines]).toEqual([1, 1]);
  });

  it('without money: the counts only, and the purchases are never asked for', async () => {
    const { quantities, stock } = stores(counts);
    const v = await getStockOverview(quantities, stock, PROJECT, false);
    expect(quantities.listPurchases).not.toHaveBeenCalled();
    expect([v.lines[1].latest?.remainingQty, v.lines[1].result, v.overLines]).toEqual(['0.5', null, 0]);
  });
});

describe('getStockItem', () => {
  it('gives the history newest first; an unknown or malformed id is null', async () => {
    const { quantities, stock } = stores([count('1', SAND, '3', '2026-11-20T10:00:00Z'), count('2', SAND, '1', '2026-11-21T10:00:00Z'), count('3', CEMENT, '5', '2026-11-22T10:00:00Z')]);
    const v = await getStockItem(quantities, stock, PROJECT, SAND.toUpperCase(), true);
    expect([v?.history.map((c) => c.id), v?.result?.consumedQty.toString(), v?.result?.surplusQty.toString()]).toEqual([['2', '1'], '11', '1']);
    expect(await getStockItem(quantities, stock, PROJECT, '99999999-9999-4999-8999-999999999999', true)).toBeNull();
    expect(await getStockItem(quantities, stock, PROJECT, 'x', true)).toBeNull();
  });
});

describe('recordStockCount (FR-MAT-07)', () => {
  it('sends a decimal string with 3 places and lowercase ids', async () => {
    const { stock } = stores([]);
    expect(await recordStockCount(stock, PROJECT, SAND, { remaining: '٢٫٥', phaseId: '', clientOpId: OP.toUpperCase() })).toEqual({ ok: true, id: 'n', duplicate: false });
    expect(stock.recordCount).toHaveBeenCalledWith({ projectId: PROJECT, itemId: SAND, remainingQty: '2.500', phaseId: null, clientOpId: OP });
  });
  it('wrong answers, a bad line or a missing client_op_id never reach the store', async () => {
    const { stock } = stores([]);
    expect(await recordStockCount(stock, PROJECT, SAND, { remaining: '', clientOpId: OP })).toEqual({ ok: false, kind: 'invalid', errors: { remaining: 'required' } });
    expect(await recordStockCount(stock, PROJECT, 'x', { remaining: '1', clientOpId: OP })).toEqual({ ok: false, kind: 'failed', reason: 'not_found' });
    expect(await recordStockCount(stock, PROJECT, SAND, { remaining: '1', clientOpId: null })).toEqual({ ok: false, kind: 'failed', reason: 'rejected' });
    expect(stock.recordCount).not.toHaveBeenCalled();
  });
  it('reports a refusal of the database', async () => {
    const { stock } = stores([]);
    stock.recordCount = vi.fn(async () => ({ status: 'failed' as const, reason: 'not_allowed' as const }));
    expect(await recordStockCount(stock, PROJECT, SAND, { remaining: '1', clientOpId: OP })).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
  });
});

describe('deleteStockCount and the adapter', () => {
  it('never calls the database with a bad id', async () => {
    const { stock } = stores([]);
    expect(await deleteStockCount(stock, PROJECT, 'x')).toEqual({ status: 'failed', reason: 'not_found' });
    expect(stock.deleteCount).not.toHaveBeenCalled();
    await deleteStockCount(stock, PROJECT, OP.toUpperCase());
    expect(stock.deleteCount).toHaveBeenCalledWith(PROJECT, OP);
  });
  it('maps a row', () => {
    expect(toStockCountRow({ id: 'i', quantity_item_id: SAND, phase_id: null, remaining_qty: '1.000', counted_at: 't', counted_by: 'u' })).toEqual({
      id: 'i', quantityItemId: SAND, phaseId: null, remainingQty: '1.000', countedAt: 't', countedBy: 'u',
    });
  });
});

describe('getUncountedLinesOfPhase', () => {
  it('names the lines of the phase that were never counted, by material', async () => {
    const PHASE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    const quantities = {
      listItems: vi.fn(async () => [
        { ...item(SAND, 'رمل', '10', '0'), phaseId: PHASE },
        { ...item(CEMENT, 'أسمنت', '10', '0'), phaseId: PHASE },
        { ...item(OP, 'حديد', '10', '0'), phaseId: null },
      ]),
      listPurchases: vi.fn(),
    } as unknown as QuantityStore;
    const { stock } = stores([count('1', SAND, '1', '2026-11-20T10:00:00Z')]);
    expect((await getUncountedLinesOfPhase(quantities, stock, PROJECT, PHASE)).map((i) => i.material)).toEqual(['أسمنت']);
    expect(quantities.listPurchases).not.toHaveBeenCalled();
  });
});
