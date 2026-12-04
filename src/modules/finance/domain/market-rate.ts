import Decimal from 'decimal.js';
import { isIsoDate } from '@/shared-kernel';

// One day of the dollar's market rate, read from an outside source (FR-FIN-14, decision D12). Pure: no fetch, no database.
// The source (Fulus /rates/history) returns every reading of a day; the day is stored as its latest reading (the "close"), with the
// day's lowest and highest readings and how many there were. Rates stay decimal strings: never a JS number (data rules).

export interface MarketDay {
  /** "YYYY-MM-DD". */
  observedOn: string;
  /** LYD for one dollar at the day's latest reading, 4 places ("11.3200"). */
  close: string;
  low: string;
  high: string;
  readings: number;
}

interface Reading {
  rate: string;
  timestamp: string;
}

/** A reading the source gave: a positive rate for the currency asked for, with a time. Anything else is ignored, not guessed. */
function readingOf(raw: unknown, currency: string): Reading | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.currency !== currency) return null;
  const rateText = typeof r.rate === 'number' || typeof r.rate === 'string' ? String(r.rate) : null;
  if (rateText === null || !/^\d+(\.\d+)?$/.test(rateText.trim())) return null;
  if (new Decimal(rateText).lte(0)) return null;
  if (typeof r.timestamp !== 'string' || r.timestamp === '') return null;
  return { rate: rateText.trim(), timestamp: r.timestamp };
}

/**
 * The day's rate from the source's answer for one day (`{ data: [{ currency, rate, timestamp }, ...] }`), or null when it holds no
 * usable reading for that currency.
 */
export function marketDayFrom(body: unknown, observedOn: string, currency = 'USD'): MarketDay | null {
  if (!isIsoDate(observedOn)) return null;
  const data = typeof body === 'object' && body !== null ? (body as { data?: unknown }).data : undefined;
  if (!Array.isArray(data)) return null;
  const readings = data.map((x) => readingOf(x, currency)).filter((x): x is Reading => x !== null);
  if (readings.length === 0) return null;
  readings.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const rates = readings.map((r) => new Decimal(r.rate));
  return {
    observedOn,
    close: rates[rates.length - 1]!.toFixed(4),
    low: Decimal.min(...rates).toFixed(4),
    high: Decimal.max(...rates).toFixed(4),
    readings: readings.length,
  };
}
