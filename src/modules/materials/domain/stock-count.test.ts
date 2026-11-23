import { describe, expect, it } from 'vitest';
import { itemProgress } from './quantities';
import { hasSurplus, latestCounts, uncountedLines, readRemaining, stockCountResult, validateStockCount, type StockCountRecord } from './stock-count';

const ITEM = '7f1c0d2e-5b8a-4c3d-9e6f-1a2b3c4d5e6f';
const PHASE = 'a1b2c3d4-5b8a-4c3d-9e6f-1a2b3c4d5e6f';

describe('readRemaining (S25.1 «الكمية المتبقية»)', () => {
  it('accepts zero, Arabic digits and up to 3 decimals', () => {
    expect(readRemaining('0')).toMatchObject({ ok: true });
    const r = readRemaining('١٢٫٥');
    expect(r.ok && r.value.toString()).toBe('12.5');
  });
  it('refuses empty, negative, text, 4 decimals and numbers beyond numeric(14,3)', () => {
    expect(readRemaining('')).toEqual({ ok: false, code: 'required' });
    expect(readRemaining('-1')).toEqual({ ok: false, code: 'invalid_number' });
    expect(readRemaining('abc')).toEqual({ ok: false, code: 'invalid_number' });
    expect(readRemaining('1.2345')).toEqual({ ok: false, code: 'too_many_decimals' });
    expect(readRemaining('100000000000')).toEqual({ ok: false, code: 'too_large' });
  });
});

describe('validateStockCount', () => {
  it('gives a decimal string with 3 places, lowercase ids, and no phase when empty', () => {
    expect(validateStockCount({ quantityItemId: ITEM.toUpperCase(), remaining: '3.5', phaseId: '' })).toEqual({
      ok: true,
      value: { quantityItemId: ITEM, remainingQty: '3.500', phaseId: null },
    });
    expect(validateStockCount({ quantityItemId: ITEM, remaining: '0', phaseId: PHASE })).toMatchObject({ ok: true, value: { phaseId: PHASE } });
  });
  it('reports every wrong field', () => {
    expect(validateStockCount({ quantityItemId: 'x', remaining: '-2', phaseId: 'y' })).toEqual({
      ok: false,
      errors: { remaining: 'invalid_number', quantityItemId: 'invalid_reference', phaseId: 'invalid_reference' },
    });
  });
});

describe('stockCountResult (FR-MAT-07)', () => {
  // A line typed by the owner: 10 planned, 10 % waste → 11 allowed.
  const progress = (purchased: string[]) => itemProgress('10', '10', purchased);

  it('consumed = purchased − remaining, within the allowed quantity; what is left is a surplus to carry', () => {
    const r = stockCountResult(progress(['8', '4']), '2');
    expect([r.consumedQty.toString(), r.allowedQty.toString(), r.isOverAllowance, r.surplusQty.toString(), r.countAbovePurchases]).toEqual([
      '10', '11', false, '2', false,
    ]);
  });

  it('warns when consumed is above the allowed quantity (11.5 of 11), and says by how much', () => {
    const r = stockCountResult(progress(['12']), '0.5');
    expect([r.consumedQty.toString(), r.isOverAllowance, r.overBy.toString()]).toEqual(['11.5', true, '0.5']);
  });

  it('exactly the allowed quantity is not a warning', () => {
    expect(stockCountResult(progress(['12']), '1').isOverAllowance).toBe(false);
  });

  it('more on site than was bought is flagged as a mistake to check, and never a negative consumption', () => {
    const r = stockCountResult(progress(['3']), '5');
    expect([r.countAbovePurchases, r.consumedQty.toString(), r.isOverAllowance]).toEqual([true, '0', false]);
  });

  it('nothing bought and nothing left: consumed 0', () => {
    const r = stockCountResult(progress([]), '0');
    expect([r.consumedQty.toString(), r.countAbovePurchases, r.surplusQty.toString()]).toEqual(['0', false, '0']);
  });
});

describe('latestCounts', () => {
  const rec = (id: string, item: string, at: string): StockCountRecord => ({ id, quantityItemId: item, phaseId: null, remainingQty: '1.000', countedAt: at });
  it('keeps the newest count of each line, whatever the order or the time zone of the text', () => {
    const m = latestCounts([
      rec('1', 'a', '2026-11-20T10:00:00Z'),
      rec('2', 'a', '2026-11-21T09:00:00+02:00'),
      rec('3', 'b', '2026-11-19T10:00:00Z'),
      rec('4', 'a', '2026-11-21T06:00:00Z'),
    ]);
    expect([m.get('a')?.id, m.get('b')?.id, m.size]).toEqual(['2', '3', 2]); // 09:00+02:00 is 07:00Z, after 06:00Z
  });
});

describe('hasSurplus', () => {
  it('anything above zero is a surplus to carry', () => {
    expect([hasSurplus('0.000'), hasSurplus('0.001'), hasSurplus('3')]).toEqual([false, true, true]);
  });
});

describe('uncountedLines (FR-PRJ-06)', () => {
  it('the lines of this phase with no count at all, in their order; other phases and lines without a phase are left out', () => {
    const lines = [
      { id: 'a', phaseId: 'p1', material: 'رمل' },
      { id: 'b', phaseId: 'p1', material: 'حصى' },
      { id: 'c', phaseId: 'p2', material: 'حديد' },
      { id: 'd', phaseId: null, material: 'أسمنت' },
      { id: 'e', phaseId: 'p1', material: 'بلوك' },
    ];
    expect(uncountedLines(lines, [{ quantityItemId: 'b' }, { quantityItemId: 'c' }], 'p1').map((l) => l.material)).toEqual(['رمل', 'بلوك']);
    expect(uncountedLines(lines, [], 'p3')).toEqual([]);
  });
});
