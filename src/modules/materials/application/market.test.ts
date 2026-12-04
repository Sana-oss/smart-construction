import { describe, expect, it } from 'vitest';
import type { MarketMaterial, MarketPrice, ReviewDecision } from '../domain/market';
import {
  addMarketMaterial,
  getLineMarketPrice,
  getReviewQueue,
  linkItemToMarket,
  reviewSuggestion,
  suggestPrice,
  type MarketStore,
  type PendingSuggestion,
} from './market';

// Made-up materials and prices (test fixtures, not market data).
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const PROJECT = '44444444-4444-4444-8444-444444444444';
const ITEM = '55555555-5555-4555-8555-555555555555';

function fakeStore(opts: { reviewer?: boolean; prices?: MarketPrice[]; pending?: PendingSuggestion[] } = {}) {
  const materials: MarketMaterial[] = [
    { id: B, name: 'مادة ب', unit: 'متر مكعب' },
    { id: A, name: 'مادة أ', unit: 'طن' },
  ];
  const calls: { suggestions: unknown[]; reviews: [string, ReviewDecision, string | null][]; links: [string, string, string | null][] } = {
    suggestions: [],
    reviews: [],
    links: [],
  };
  const store: MarketStore = {
    isReviewer: async () => opts.reviewer ?? false,
    listMaterials: async () => materials,
    listPrices: async (ids) => (opts.prices ?? []).filter((p) => ids.includes(p.materialId)),
    listPending: async () => opts.pending ?? [],
    addMaterial: async () => ({ status: 'done', id: 'new' }),
    addSuggestion: async (s) => {
      calls.suggestions.push(s);
      return { status: 'done', id: 's1' };
    },
    review: async (id, decision, price) => {
      calls.reviews.push([id, decision, price]);
      return { status: 'done', id };
    },
    linkItem: async (projectId, itemId, materialId) => {
      calls.links.push([projectId, itemId, materialId]);
      return { status: 'done', id: itemId };
    },
  };
  return { store, calls };
}

const pending: PendingSuggestion = {
  id: '66666666-6666-4666-8666-666666666666',
  materialId: A,
  priceLyd: '100.000',
  city: null,
  observedOn: '2026-12-01',
  sourceKind: 'web',
  sourceUrl: 'https://example.com/a',
  sourcePlace: null,
  priceBasis: null,
  note: null,
  suggestedAt: '2026-12-02T10:00:00Z',
};

describe('getReviewQueue (FR-MAT-14)', () => {
  it('nothing for a user who is not a reviewer', async () => {
    expect(await getReviewQueue(fakeStore({ pending: [pending] }).store)).toBeNull();
  });
  it('a reviewer gets the materials by name and each pending suggestion with its material', async () => {
    const q = await getReviewQueue(fakeStore({ reviewer: true, pending: [pending] }).store);
    expect(q?.materials.map((m) => m.name)).toEqual(['مادة أ', 'مادة ب']);
    expect(q?.pending[0].material?.unit).toBe('طن');
  });
});

describe('suggestPrice', () => {
  it('sends the cleaned values, the price as a 3-place string', async () => {
    const { store, calls } = fakeStore({ reviewer: true });
    const r = await suggestPrice(store, { materialId: A, price: '1,250.5', observedOn: '2026-12-01', sourceUrl: 'https://example.com/x' }, '2026-12-04', []);
    expect(r).toEqual({ ok: true, id: 's1' });
    expect(calls.suggestions[0]).toEqual({
      materialId: A,
      priceLyd: '1250.500',
      city: null,
      observedOn: '2026-12-01',
      sourceKind: 'web',
      sourceUrl: 'https://example.com/x',
      sourcePlace: null,
      priceBasis: null,
      note: null,
    });
  });
  it('a material that is not in the list is refused before the database', async () => {
    const { store, calls } = fakeStore({ reviewer: true });
    const r = await suggestPrice(store, { materialId: '77777777-7777-4777-8777-777777777777', price: '1', observedOn: '2026-12-01', sourceUrl: 'https://example.com/x' }, '2026-12-04', []);
    expect(r.ok).toBe(false);
    expect(calls.suggestions).toHaveLength(0);
  });
});

describe('reviewSuggestion', () => {
  it('approves with a corrected price, or as suggested', async () => {
    const { store, calls } = fakeStore({ reviewer: true });
    expect(await reviewSuggestion(store, pending.id.toUpperCase(), { decision: 'approved', correctedPrice: '95.5' })).toEqual({ ok: true, decision: 'approved' });
    await reviewSuggestion(store, pending.id, { decision: 'approved' });
    expect(calls.reviews).toEqual([
      [pending.id, 'approved', '95.500'],
      [pending.id, 'approved', null],
    ]);
  });
  it('refuses a bad id or decision', async () => {
    const { store, calls } = fakeStore({ reviewer: true });
    expect(await reviewSuggestion(store, 'x', { decision: 'approved' })).toEqual({ ok: false, kind: 'failed', reason: 'not_found' });
    expect((await reviewSuggestion(store, pending.id, { decision: 'later' })).ok).toBe(false);
    expect(calls.reviews).toHaveLength(0);
  });
});

describe('addMarketMaterial', () => {
  it('checks the name and unit first', async () => {
    const { store } = fakeStore({ reviewer: true });
    expect(await addMarketMaterial(store, { name: 'مادة ج', unit: 'كيس' })).toEqual({ ok: true, id: 'new' });
    expect((await addMarketMaterial(store, { name: '', unit: '' })).ok).toBe(false);
  });
});

describe('linkItemToMarket (FR-MAT-11)', () => {
  it('links, unlinks, and refuses an unknown material', async () => {
    const { store, calls } = fakeStore();
    expect(await linkItemToMarket(store, PROJECT, ITEM, A)).toEqual({ ok: true });
    expect(await linkItemToMarket(store, PROJECT, ITEM, '')).toEqual({ ok: true });
    expect(await linkItemToMarket(store, PROJECT, ITEM, '77777777-7777-4777-8777-777777777777')).toEqual({ ok: false, reason: 'rejected' });
    expect(calls.links).toEqual([
      [PROJECT, ITEM, A],
      [PROJECT, ITEM, null],
    ]);
  });
});

describe('getLineMarketPrice', () => {
  const prices: MarketPrice[] = [
    {
      materialId: A,
      priceLyd: '100.000',
      city: null,
      observedOn: '2026-11-01',
      sourceKind: 'web',
      sourceUrl: 'https://example.com/a',
      sourcePlace: null,
      priceBasis: null,
      approvedAt: '2026-11-02T10:00:00Z',
    },
  ];
  it('a linked line in the market unit gets the price; a free-text line gets none', async () => {
    const { store } = fakeStore({ prices });
    expect((await getLineMarketPrice(store, { unit: 'طن', marketMaterialId: A }, null)).market).toMatchObject({ kind: 'price', scope: 'general' });
    expect((await getLineMarketPrice(store, { unit: 'طن' }, null)).market).toEqual({ kind: 'not_linked' });
  });
});
