import { describe, expect, it } from 'vitest';
import {
  isWebLink,
  lineMarketPrice,
  marketPriceFor,
  pickMarketMaterial,
  validateMarketMaterial,
  validateReview,
  validateSuggestion,
  type MarketMaterial,
  type MarketPrice,
} from './market';

// Made-up materials and prices (test fixtures, not market data).
const CEMENT = '11111111-1111-4111-8111-111111111111';
const STEEL = '22222222-2222-4222-8222-222222222222';
const materials: MarketMaterial[] = [
  { id: CEMENT, name: 'مادة أ', unit: 'طن' },
  { id: STEEL, name: 'مادة ب', unit: 'متر مكعب' },
];
const price = (p: Partial<MarketPrice>): MarketPrice => ({
  materialId: CEMENT,
  priceLyd: '100.000',
  city: null,
  observedOn: '2026-11-01',
  sourceKind: 'web',
  sourceUrl: 'https://example.com/a',
  sourcePlace: null,
  priceBasis: null,
  approvedAt: '2026-11-02T10:00:00Z',
  ...p,
});
const TODAY = '2026-12-04';
const CITIES = ['طرابلس', 'بنغازي', 'مصراتة'];
const good = { materialId: CEMENT, price: '1250.5', city: ' طرابلس ', observedOn: '2026-12-01', sourceUrl: 'https://example.com/bulletin' };

describe('validateMarketMaterial', () => {
  it('cleans the name and unit', () => {
    expect(validateMarketMaterial({ name: '  مادة   أ ', unit: ' طن ' })).toEqual({ ok: true, value: { name: 'مادة أ', unit: 'طن' } });
  });
  it('needs a name of 2 to 60 characters and a unit', () => {
    const r = validateMarketMaterial({ name: 'أ', unit: '' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual([{ field: 'name', code: 'too_short' }, { field: 'unit', code: 'required' }]);
    expect(validateMarketMaterial({ name: 'م'.repeat(61), unit: 'طن' }).ok).toBe(false);
  });
});

describe('validateSuggestion', () => {
  it('accepts a full suggestion and cleans it', () => {
    const r = validateSuggestion(good, TODAY, [CEMENT], CITIES);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.city).toBe('طرابلس');
      expect(r.value.priceLyd.toFixed(3)).toBe('1250.500');
      expect(r.value.note).toBeNull();
    }
  });
  it('the price basis is optional, one of the three, as the source writes it', () => {
    const none = validateSuggestion(good, TODAY, [CEMENT], CITIES);
    expect(none.ok && none.value.priceBasis).toBeNull();
    const loaded = validateSuggestion({ ...good, priceBasis: 'loaded' }, TODAY, [CEMENT], CITIES);
    expect(loaded.ok && loaded.value.priceBasis).toBe('loaded');
    const bad = validateSuggestion({ ...good, priceBasis: 'free_delivery' }, TODAY, [CEMENT], CITIES);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors).toEqual([{ field: 'priceBasis', code: 'unknown_choice' }]);
  });
  it('a city outside the list is refused, so a price always matches a project city', () => {
    const r = validateSuggestion({ ...good, city: 'طرابلس الغرب' }, TODAY, [CEMENT], CITIES);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual([{ field: 'city', code: 'unknown_choice' }]);
  });
  it('a price seen in the market needs the place, not a link (owner, 4 Dec 2026)', () => {
    const r = validateSuggestion({ ...good, sourceKind: 'market', sourceUrl: '', sourcePlace: '  سوق   الثلاثاء ' }, TODAY, [CEMENT], CITIES);
    expect(r.ok && [r.value.sourceKind, r.value.sourceUrl, r.value.sourcePlace]).toEqual(['market', null, 'سوق الثلاثاء']);
    const none = validateSuggestion({ ...good, sourceKind: 'market', sourcePlace: '' }, TODAY, [CEMENT], CITIES);
    expect(none.ok).toBe(false);
    if (!none.ok) expect(none.errors).toEqual([{ field: 'sourcePlace', code: 'required' }]);
    const bad = validateSuggestion({ ...good, sourceKind: 'phone' }, TODAY, [CEMENT], CITIES);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors).toEqual([{ field: 'sourceKind', code: 'unknown_choice' }]);
  });
  it('a web bulletin keeps its link and no place', () => {
    const r = validateSuggestion({ ...good, sourcePlace: 'ignored' }, TODAY, [CEMENT], CITIES);
    expect(r.ok && [r.value.sourceKind, r.value.sourceUrl, r.value.sourcePlace]).toEqual(['web', 'https://example.com/bulletin', null]);
  });
  it('an empty city is a general price', () => {
    const r = validateSuggestion({ ...good, city: '  ' }, TODAY, [CEMENT], CITIES);
    expect(r.ok && r.value.city).toBeNull();
  });
  it('no price without its source and date (FR-MAT-12)', () => {
    const r = validateSuggestion({ ...good, sourceUrl: '', observedOn: '' }, TODAY, [CEMENT], CITIES);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => `${e.field}:${e.code}`)).toEqual(['observedOn:required', 'sourceUrl:required']);
  });
  it('refuses a future date, a zero price, an unknown material and a link that is not a web page', () => {
    const r = validateSuggestion({ materialId: STEEL, price: '0', city: '', observedOn: '2026-12-05', sourceUrl: 'javascript:alert(1)' }, TODAY, [CEMENT], CITIES);
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.errors.map((e) => `${e.field}:${e.code}`)).toEqual([
        'materialId:unknown_choice',
        'price:must_be_positive',
        'observedOn:date_in_future',
        'sourceUrl:invalid_url',
      ]);
  });
  it('refuses an invalid date and a long note', () => {
    const r = validateSuggestion({ ...good, observedOn: '2026-02-30', note: 'x'.repeat(201) }, TODAY, [CEMENT], CITIES);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => `${e.field}:${e.code}`)).toEqual(['observedOn:invalid_date', 'note:too_long']);
  });
});

describe('isWebLink', () => {
  it('accepts http and https pages only', () => {
    expect(isWebLink('https://example.com/x')).toBe(true);
    expect(isWebLink('http://example.ly')).toBe(true);
    expect(isWebLink('ftp://example.com')).toBe(false);
    expect(isWebLink('https://localhost')).toBe(false);
    expect(isWebLink('not a link')).toBe(false);
  });
});

describe('validateReview', () => {
  it('approves as suggested, approves with a corrected price, or rejects', () => {
    expect(validateReview({ decision: 'approved' })).toEqual({ ok: true, value: { decision: 'approved', correctedPriceLyd: null } });
    const c = validateReview({ decision: 'approved', correctedPrice: '99.5' });
    expect(c.ok && c.value.correctedPriceLyd?.toFixed(3)).toBe('99.500');
    expect(validateReview({ decision: 'rejected', correctedPrice: '5' })).toEqual({ ok: true, value: { decision: 'rejected', correctedPriceLyd: null } });
  });
  it('refuses an unknown decision and a wrong corrected price', () => {
    expect(validateReview({ decision: 'maybe' })).toEqual({ ok: false, field: 'decision', code: 'unknown_choice' });
    expect(validateReview({ decision: 'approved', correctedPrice: '0' })).toEqual({ ok: false, field: 'correctedPrice', code: 'must_be_positive' });
  });
});

describe('marketPriceFor (plan q5)', () => {
  const prices = [
    price({ priceLyd: '100.000', observedOn: '2026-11-01' }),
    price({ priceLyd: '110.000', observedOn: '2026-11-20' }),
    price({ priceLyd: '120.000', city: 'طرابلس', observedOn: '2026-10-01' }),
    price({ priceLyd: '130.000', city: 'بنغازي', observedOn: '2026-12-01' }),
    price({ materialId: STEEL, priceLyd: '999.000', observedOn: '2026-12-01' }),
  ];
  it("the project's city price wins, even when older than the general one", () => {
    const r = marketPriceFor(prices, CEMENT, ' طرابلس ');
    expect(r?.scope).toBe('city');
    expect(r?.price.priceLyd).toBe('120.000');
  });
  it('else the latest general price; never another city', () => {
    expect(marketPriceFor(prices, CEMENT, 'مصراتة')).toMatchObject({ scope: 'general', price: { priceLyd: '110.000' } });
    expect(marketPriceFor(prices, CEMENT, null)).toMatchObject({ scope: 'general', price: { priceLyd: '110.000' } });
    expect(marketPriceFor([price({ city: 'بنغازي' })], CEMENT, 'طرابلس')).toBeNull();
  });
  it('two prices of the same day: the later approved', () => {
    const r = marketPriceFor(
      [price({ priceLyd: '1.000', approvedAt: '2026-11-02T09:00:00Z' }), price({ priceLyd: '2.000', approvedAt: '2026-11-02T11:00:00Z' })],
      CEMENT,
      null,
    );
    expect(r?.price.priceLyd).toBe('2.000');
  });
});

describe('pickMarketMaterial (FR-MAT-11)', () => {
  it('fills the name and market unit the owner left empty', () => {
    expect(pickMarketMaterial({ marketMaterialId: CEMENT.toUpperCase() }, materials)).toEqual({
      ok: true,
      value: { material: 'مادة أ', unit: 'طن', marketMaterialId: CEMENT },
    });
  });
  it('what the owner typed wins', () => {
    expect(pickMarketMaterial({ marketMaterialId: CEMENT, material: 'مادة أ للأساسات', unit: 'كيس' }, materials)).toEqual({
      ok: true,
      value: { material: 'مادة أ للأساسات', unit: 'كيس', marketMaterialId: CEMENT },
    });
  });
  it('no pick keeps a free-text line; an unknown pick is refused', () => {
    expect(pickMarketMaterial({ material: ' حر ', unit: 'لفة' }, materials)).toEqual({ ok: true, value: { material: 'حر', unit: 'لفة', marketMaterialId: null } });
    expect(pickMarketMaterial({ marketMaterialId: '33333333-3333-4333-8333-333333333333' }, materials)).toEqual({ ok: false, code: 'unknown_choice' });
  });
});

describe('lineMarketPrice', () => {
  const prices = [price({ priceLyd: '100.000' })];
  it('a line not linked, or linked with no price yet', () => {
    expect(lineMarketPrice({ unit: 'طن', marketMaterialId: null }, materials, prices, null)).toEqual({ kind: 'not_linked' });
    expect(lineMarketPrice({ unit: 'متر مكعب', marketMaterialId: STEEL }, materials, prices, null)).toEqual({ kind: 'no_price' });
  });
  it('another unit gets no price, never a converted one (plan q6)', () => {
    expect(lineMarketPrice({ unit: 'كيس', marketMaterialId: CEMENT }, materials, prices, null)).toEqual({ kind: 'other_unit', marketUnit: 'طن' });
  });
  it('the same unit gets the market price', () => {
    expect(lineMarketPrice({ unit: ' طن ', marketMaterialId: CEMENT }, materials, prices, 'طرابلس')).toMatchObject({
      kind: 'price',
      marketUnit: 'طن',
      scope: 'general',
      price: { priceLyd: '100.000' },
    });
  });
});
