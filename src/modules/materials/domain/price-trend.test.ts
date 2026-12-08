import { describe, expect, it } from 'vitest';
import type { PriceRecord } from './price';
import { MIN_CHART_POINTS, priceTrend } from './price-trend';

let n = 0;
function rec(recordedOn: string, priceLyd: string, more: Partial<PriceRecord> = {}): PriceRecord {
  n += 1;
  return {
    id: `id-${n}`,
    material: 'حديد التسليح',
    unit: 'طن',
    priceLyd,
    kind: 'paid',
    supplier: null,
    recordedOn,
    expiresOn: null,
    transportLyd: null,
    note: null,
    createdAt: `${recordedOn}T10:00:${String(n % 60).padStart(2, '0')}Z`,
    ...more,
  };
}

const short = (t: ReturnType<typeof priceTrend>) => t.points.map((p) => [p.recordedOn, p.priceLyd.toFixed(3), p.xPct, p.yPct]);

describe('priceTrend (FR-MAT-09)', () => {
  it('places paid prices oldest first, by the days between them and between the lowest and highest price', () => {
    const t = priceTrend([
      rec('2026-11-30', '2100'),
      rec('2026-09-01', '1800'),
      rec('2026-10-01', '1750'),
      rec('2026-10-31', '1900'),
    ]);
    expect(short(t)).toEqual([
      ['2026-09-01', '1800.000', 0, 14.3],
      ['2026-10-01', '1750.000', 33.3, 0],
      ['2026-10-31', '1900.000', 66.7, 42.9],
      ['2026-11-30', '2100.000', 100, 100],
    ]);
    expect(t.chart).toBe(true);
    expect([t.low?.toFixed(3), t.high?.toFixed(3)]).toEqual(['1750.000', '2100.000']);
    expect(t.change?.toFixed(3)).toBe('300.000');
    expect(t.changePct).toBe(16.7);
    expect(t.direction).toBe('up');
  });

  it('leaves supplier quotes out, and keeps the last payment recorded on a day', () => {
    const t = priceTrend([
      rec('2026-09-01', '1800'),
      rec('2026-09-01', '1850', { createdAt: '2026-09-01T18:00:00Z' }),
      rec('2026-09-02', '900', { kind: 'quote' }),
      rec('2026-09-10', '1700'),
    ]);
    expect(short(t).map(([d, p]) => [d, p])).toEqual([
      ['2026-09-01', '1850.000'],
      ['2026-09-10', '1700.000'],
    ]);
    expect(t.direction).toBe('down');
    expect(t.changePct).toBe(-8.1);
  });

  it(`asks for ${MIN_CHART_POINTS} paid prices before drawing a line, but still tells the change`, () => {
    const t = priceTrend([rec('2026-09-01', '100'), rec('2026-09-05', '110'), rec('2026-09-09', '120')]);
    expect(t.chart).toBe(false);
    expect(t.changePct).toBe(20);
  });

  it('puts every point in the middle when the price never changed', () => {
    const t = priceTrend(['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01'].map((d) => rec(d, '50')));
    expect(t.points.map((p) => p.yPct)).toEqual([50, 50, 50, 50]);
    expect(t.direction).toBe('flat');
    expect(t.changePct).toBe(0);
  });

  it('has no change for one price, and no percent from a first price of 0', () => {
    const one = priceTrend([rec('2026-09-01', '100')]);
    expect([one.change, one.changePct, one.direction, one.chart]).toEqual([null, null, null, false]);
    const fromZero = priceTrend([rec('2026-09-01', '0'), rec('2026-09-02', '10')]);
    expect(fromZero.change?.toFixed(3)).toBe('10.000');
    expect(fromZero.changePct).toBeNull();
  });

  it('is empty when there is no paid price', () => {
    const t = priceTrend([rec('2026-09-01', '100', { kind: 'quote' })]);
    expect(t.points).toEqual([]);
    expect([t.first, t.last, t.low, t.high, t.direction]).toEqual([null, null, null, null, null]);
  });
});
