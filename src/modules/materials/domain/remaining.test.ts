import { describe, expect, it } from 'vitest';
import type { MarketPrice } from './market';
import type { PriceRecord } from './price';
import { remainingLines, type RemainingInput } from './remaining';

const TODAY = '2026-12-05';
const STEEL = { id: 'm1', name: 'حديد 12 مصراتة', unit: 'قنطار' };

const market = (over: Partial<MarketPrice> = {}): MarketPrice => ({
  materialId: 'm1',
  priceLyd: '400',
  city: null,
  observedOn: '2026-11-20',
  sourceKind: 'web',
  sourceUrl: 'https://example.com/b',
  sourcePlace: null,
  priceBasis: null,
  approvedAt: '2026-11-21T10:00:00Z',
  ...over,
});

const logPrice = (over: Partial<PriceRecord> = {}): PriceRecord => ({
  id: 'r1',
  material: 'حديد 12 مصراتة',
  unit: 'قنطار',
  priceLyd: '410',
  kind: 'paid',
  supplier: null,
  recordedOn: '2026-11-25',
  expiresOn: null,
  transportLyd: null,
  note: null,
  createdAt: '2026-11-25T10:00:00Z',
  ...over,
});

const base = (over: Partial<RemainingInput> = {}): RemainingInput => ({
  items: [{ id: 'i1', material: 'حديد 12 مصراتة', unit: 'قنطار', plannedQty: '100', wastePct: '5', phaseId: 'p1', marketMaterialId: 'm1' }],
  purchases: [],
  priceLog: [],
  marketMaterials: [STEEL],
  marketPrices: [],
  projectCity: 'مصراتة',
  today: TODAY,
  ...over,
});

describe('remainingLines (FR-DEC-07)', () => {
  it('still to buy = planned with waste − bought; a line fully bought is left out', () => {
    const r = remainingLines(base({ purchases: [{ itemId: 'i1', qty: '40', unitPriceLyd: '380', purchasedOn: '2026-10-01', createdAt: 'x' }] }));
    expect(r[0]).toMatchObject({ remainingQty: '65.000', lastPrice: { priceLyd: '380', date: '2026-10-01', source: 'purchase' } });
    expect(remainingLines(base({ purchases: [{ itemId: 'i1', qty: '105', unitPriceLyd: '1', purchasedOn: TODAY, createdAt: 'x' }] }))).toEqual([]);
  });

  it('the newest known price wins, whichever its source', () => {
    const r = remainingLines(
      base({
        purchases: [{ itemId: 'i1', qty: '10', unitPriceLyd: '380', purchasedOn: '2026-10-01', createdAt: 'x' }],
        priceLog: [logPrice()],
        marketPrices: [market({ observedOn: '2026-12-01', priceLyd: '420' })],
      }),
    );
    expect(r[0]!.lastPrice).toEqual({ priceLyd: '420', date: '2026-12-01', source: 'market' });
  });

  it('on the same day: a purchase, then the price log, then the market', () => {
    const day = '2026-11-25';
    const r = remainingLines(
      base({ priceLog: [logPrice({ recordedOn: day })], marketPrices: [market({ observedOn: day })] }),
    );
    expect(r[0]!.lastPrice!.source).toBe('price_log');
  });

  it('an expired quote is never used (FR-DEC-03); a market price in another unit is not used', () => {
    const r = remainingLines(
      base({
        priceLog: [logPrice({ kind: 'quote', expiresOn: '2026-12-01' })],
        marketMaterials: [{ ...STEEL, unit: 'طن' }],
        marketPrices: [market()],
      }),
    );
    expect(r[0]!.lastPrice).toBeNull();
  });

  it("the market price of the project's city before the general one", () => {
    const r = remainingLines(
      base({ marketPrices: [market({ priceLyd: '400' }), market({ priceLyd: '395', city: 'مصراتة', observedOn: '2026-11-10' })] }),
    );
    expect(r[0]!.lastPrice).toMatchObject({ priceLyd: '395', source: 'market' });
  });
});
