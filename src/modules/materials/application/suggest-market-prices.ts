import { todayInTripoli } from '@/shared-kernel';
import { latestPerMaterial, readBulletins, type BulletinPost, type BulletinReading } from '../domain/bulletin';
import { MARKET_NOTE_MAX } from '../domain/market';

// The weekly price agent (FR-MAT-13; slice 4 of docs/forecast_plan.md; design approved by the owner on 5 Dec 2026). A Vercel Cron
// route runs it once a week. It reads the price bulletins of the allowed public pages, reads every line against the market list
// (domain/bulletin.ts, no language model) and puts each material's latest reading of the last eight days in the review queue
// through the role market_writer (0054).
// It never writes a price: a reviewer approves or rejects every suggestion (FR-MAT-12, FR-MAT-14; the R7 exception, plan q20).

/** A public page the agent may read. Adding one is the owner's decision (5 Dec 2026): robots.txt and the site's terms are checked
 *  first and recorded in docs/project_change_register.md. */
export interface BulletinPage {
  /** Who publishes it, for the record. */
  name: string;
  url: string;
  /** The city the page's prices are for: one of the project wizard's districts (projects/domain/libya-districts.ts). */
  city: string;
  /** 'posts': dated posts, each a bulletin (hardware1000.com). 'price-list': one undated «أسعار اليوم» table, read as a list of
   *  the day the agent reads it (owner's decision of 5 Dec 2026). */
  kind: 'posts' | 'price-list';
}

export const BULLETIN_PAGES: readonly BulletinPage[] = [
  {
    // hardware1000.com's copy of the public page «البورصة الرسمية لمواد البناء في ليبيا» (Tripoli). Checked 5 Dec 2026: robots.txt
    // allows the page; the terms forbid copying protected content, and the agent keeps only a price, its date, the line and the link.
    name: 'البورصة الرسمية لمواد البناء في ليبيا (hardware1000.com)',
    url: 'https://www.hardware1000.com/LY/Tripoli/865416676654383/%D8%A7%D8%B3%D8%B9%D8%A7%D8%B1-%D9%85%D9%88%D8%A7%D8%AF-%D8%A7%D9%84%D8%A8%D9%86%D8%A7%D8%A1-%D9%81%D9%8A-%D9%84%D9%8A%D8%A8%D9%8A%D8%A7',
    city: 'طرابلس',
    kind: 'posts',
  },
  {
    // A Tripoli trader's own price list (القماطي، قصر بن غشير), added by the owner on 5 Dec 2026. Checked that day: robots.txt
    // allows every page («Disallow:» empty), no bot protection, no terms of use published; the page says its prices may change
    // and the final price is confirmed by the seller. The agent reads it once a week, as itself, and keeps only the line and link.
    name: 'القماطي — قائمة أسعار اليوم (alqmati.com)',
    url: 'https://app.alqmati.com/prices',
    city: 'طرابلس',
    kind: 'price-list',
  },
];

/** How far back a weekly run reads: the last eight days, so a post of the day before the last run is not missed. */
export const AGENT_WINDOW_DAYS = 8;

/** Port: a page of bulletins, as posts with their dates (a price list as one post of `today`); null when the page cannot be read
 *  or robots.txt forbids it. */
export interface BulletinSource {
  fetchPosts(page: BulletinPage, today: string): Promise<BulletinPost[] | null>;
}

/** Port: the database as market_writer. */
export interface MarketAgentStore {
  forecastEnabled(): Promise<boolean>;
  materialNames(): Promise<string[]>;
  /** Adds one suggestion; false when the same one is already there or the material is not in the list. */
  suggest(input: { material: string; priceLyd: string; observedOn: string; city: string; sourceUrl: string; note: string }): Promise<boolean>;
  /** Ends the run's connection. */
  close(): Promise<void>;
}

export type SuggestPricesResult =
  | { status: 'done'; pagesRead: number; pagesFailed: number; readings: number; added: number }
  | { status: 'switched_off' } // the 'forecast' flag is off (R6)
  | { status: 'unavailable' }; // no page could be read, or the database did not answer

/** The note a reviewer sees: the post's (or the list's) day and the line as the page wrote it, cut to the queue's limit. */
export function agentNote(reading: BulletinReading, kind: BulletinPage['kind'] = 'posts'): string {
  const from = kind === 'price-list' ? 'قائمة أسعار يوم' : 'منشور';
  const note = `قرأه الوكيل من ${from} ${reading.observedOn}: ${reading.line}`;
  return note.length <= MARKET_NOTE_MAX ? note : `${note.slice(0, MARKET_NOTE_MAX - 1)}…`;
}

function daysBefore(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export async function suggestMarketPrices(
  source: BulletinSource,
  store: MarketAgentStore,
  pages: readonly BulletinPage[] = BULLETIN_PAGES,
  now: Date = new Date(),
): Promise<SuggestPricesResult> {
  try {
    if (!(await store.forecastEnabled())) return { status: 'switched_off' };
    const materials = await store.materialNames();
    const today = todayInTripoli(now);
    const window = { since: daysBefore(today, AGENT_WINDOW_DAYS - 1), today };
    let pagesRead = 0;
    let readings = 0;
    let added = 0;
    for (const page of pages) {
      const posts = await source.fetchPosts(page, today);
      if (posts === null) continue;
      pagesRead += 1;
      for (const r of latestPerMaterial(readBulletins(posts, materials, window))) {
        readings += 1;
        const ok = await store.suggest({
          material: r.material,
          priceLyd: r.priceLyd,
          observedOn: r.observedOn,
          city: page.city,
          sourceUrl: page.url,
          note: agentNote(r, page.kind),
        });
        if (ok) added += 1;
      }
    }
    if (pagesRead === 0 && pages.length > 0) return { status: 'unavailable' };
    return { status: 'done', pagesRead, pagesFailed: pages.length - pagesRead, readings, added };
  } catch (e) {
    // The kind of failure only (a database error's message could quote the input), for the server log.
    console.warn(`[price-agent] stopped: ${e instanceof Error ? e.name : 'error'}`);
    return { status: 'unavailable' };
  } finally {
    await store.close().catch(() => undefined);
  }
}
