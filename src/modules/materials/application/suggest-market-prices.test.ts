import { describe, expect, it, vi } from 'vitest';
import { LIBYA_DISTRICTS } from '@/modules/projects';
import { isWebLink, MARKET_NOTE_MAX, SOURCE_URL_MAX } from '../domain/market';
import { agentNote, BULLETIN_PAGES, suggestMarketPrices, type BulletinSource, type MarketAgentStore } from './suggest-market-prices';

// 2026-12-03 21:00 UTC = 23:00 on 3 Dec in Tripoli. Made-up prices (test fixtures, not market data).
const NOW = new Date('2026-12-03T21:00:00Z');
const PAGE = { name: 'صفحة اختبار', url: 'https://example.test/page', city: 'طرابلس' };
const POSTS = [
  { date: '2026-12-03', text: 'اسعار اليوم\nحديد 12 مصراتة = 111\nحديد 14 مصراتة = غير متوفر\nقزة زليتن 44 دينار' },
  { date: '2026-11-26', text: 'حديد 12 مصراتة = 105' },
  { date: '2026-11-25', text: 'حديد 12 مصراتة = 100' }, // nine days before: outside the window
];

const store = (enabled = true, known = true) => ({
  forecastEnabled: vi.fn(async () => enabled),
  materialNames: vi.fn(async () => ['حديد 12 مصراتة', 'حديد 14 مصراتة', 'قزة زليتن']),
  suggest: vi.fn(async () => known),
  close: vi.fn(async () => undefined),
}) satisfies MarketAgentStore;
const source = (posts: Awaited<ReturnType<BulletinSource['fetchPosts']>>) => ({ fetchPosts: vi.fn(async () => posts) }) satisfies BulletinSource;

describe('suggestMarketPrices', () => {
  it("suggests each material's latest reading of the last eight days, with the page's city and link and the line in the note", async () => {
    const s = store();
    const r = await suggestMarketPrices(source(POSTS), s, [PAGE], NOW);
    expect(r).toEqual({ status: 'done', pagesRead: 1, pagesFailed: 0, readings: 2, added: 2 });
    expect(s.suggest).toHaveBeenCalledWith({
      material: 'حديد 12 مصراتة',
      priceLyd: '111',
      observedOn: '2026-12-03',
      city: 'طرابلس',
      sourceUrl: 'https://example.test/page',
      note: 'قرأه الوكيل من منشور 2026-12-03: حديد 12 مصراتة = 111',
    });
    expect(s.suggest).not.toHaveBeenCalledWith(expect.objectContaining({ priceLyd: '105' })); // an older reading of the same material
  });

  it('counts a suggestion already in the queue as read, not added (a retried run adds nothing)', async () => {
    expect(await suggestMarketPrices(source(POSTS), store(true, false), [PAGE], NOW)).toMatchObject({ readings: 2, added: 0 });
  });

  it('closes the connection after the run, also when it fails', async () => {
    const s = store();
    await suggestMarketPrices(source(null), s, [PAGE], NOW);
    expect(s.close).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the forecast is switched off (R6)', async () => {
    const src = source(POSTS);
    expect(await suggestMarketPrices(src, store(false), [PAGE], NOW)).toEqual({ status: 'switched_off' });
    expect(src.fetchPosts).not.toHaveBeenCalled();
  });

  it('a page that cannot be read is skipped; none read at all, or a database error, is «unavailable»', async () => {
    expect(await suggestMarketPrices(source(null), store(), [PAGE], NOW)).toEqual({ status: 'unavailable' });
    const twoPages = { fetchPosts: vi.fn(async (url: string) => (url === PAGE.url ? POSTS : null)) };
    expect(await suggestMarketPrices(twoPages, store(), [PAGE, { ...PAGE, url: 'https://example.test/down' }], NOW)).toMatchObject({
      status: 'done',
      pagesRead: 1,
      pagesFailed: 1,
    });
    const broken = { ...store(), suggest: vi.fn(async () => Promise.reject(new Error('db down'))) };
    expect(await suggestMarketPrices(source(POSTS), broken, [PAGE], NOW)).toEqual({ status: 'unavailable' });
  });
});

describe('the allowed pages and the note', () => {
  it("each page has a web link the queue accepts and a city from the wizard's districts", () => {
    for (const p of BULLETIN_PAGES) {
      expect(isWebLink(p.url) && p.url.length <= SOURCE_URL_MAX).toBe(true);
      expect(LIBYA_DISTRICTS).toContain(p.city);
    }
  });

  it("a long line is cut to the queue's note limit", () => {
    const note = agentNote({ material: 'م', priceLyd: '1', observedOn: '2026-12-03', line: 'س'.repeat(300) });
    expect(note.length).toBe(MARKET_NOTE_MAX);
  });
});
