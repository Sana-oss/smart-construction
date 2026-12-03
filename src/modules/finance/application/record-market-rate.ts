import { todayInTripoli } from '@/shared-kernel';
import { marketDayFrom, type MarketDay } from '../domain/market-rate';

// The weekly job (FR-FIN-14; owner's choice of 3 Dec 2026: a Vercel Cron route writing through the database role market_writer, not
// the service role). It reads today's dollar rate from the outside source and records it. Nobody types anything.
// A source that is down, or a day with no reading, changes nothing: the screens keep the last stored rate and show its date.

/** Port: the outside source. Returns the raw answer for one day, or a reason it gave none. */
export interface RateSource {
  fetchDay(date: string, currency: string): Promise<{ ok: true; body: unknown } | { ok: false; reason: 'no_data' | 'unavailable' }>;
}

/** Port: the database, as the role market_writer. */
export interface RateStore {
  forecastEnabled(): Promise<boolean>;
  recordRate(day: MarketDay, currency: string, source: string): Promise<void>;
}

export type RecordRateResult =
  | { status: 'recorded'; day: MarketDay }
  | { status: 'switched_off' } // the 'forecast' flag is off (R6)
  | { status: 'no_data'; date: string } // the source has no reading for that day
  | { status: 'unavailable' }; // the source or the database did not answer

export const MARKET_RATE_SOURCE = 'fulus.ly /rates/history (cash, USD)';

export async function recordTodaysRate(source: RateSource, store: RateStore, now: Date = new Date()): Promise<RecordRateResult> {
  try {
    if (!(await store.forecastEnabled())) return { status: 'switched_off' };
    const date = todayInTripoli(now);
    const answer = await source.fetchDay(date, 'USD');
    if (!answer.ok) return answer.reason === 'no_data' ? { status: 'no_data', date } : { status: 'unavailable' };
    const day = marketDayFrom(answer.body, date, 'USD');
    if (day === null) return { status: 'no_data', date };
    await store.recordRate(day, 'USD', MARKET_RATE_SOURCE);
    return { status: 'recorded', day };
  } catch {
    return { status: 'unavailable' };
  }
}
