import Decimal from 'decimal.js';
import { forecastSeries, type DatedValue } from '@/shared-kernel';

// The dollar's market rate today and its forecast 1, 3 and 6 months ahead (FR-FIN-14, FR-DEC-06; decisions D12, D13, q21–q23).
// Pure: the rows come in, plain strings go out (so the result can be cached and shown as is). The screen only displays it (R5).

/** How far ahead the screen looks, in calendar months. Design values, open to the owner's change. */
export const DOLLAR_HORIZONS_MONTHS = [1, 3, 6] as const;
/** Older than this, the latest stored rate is flagged on the screen (the weekly job missed a run or the source was down). */
export const DOLLAR_STALE_DAYS = 14;

export type DollarHorizon =
  | {
      ok: true;
      months: number;
      target: string;
      /** LYD for one dollar, 3 places ("11.405"). */
      expected: string;
      low: string;
      high: string;
      /** Change from the latest rate, percent with 2 places ("0.75", "-15.83"). */
      changePct: string;
      /** How often, in the past, the real rate fell inside a range built this way (percent, "91"); null if untested. */
      insideRangePct: string | null;
      meanErrorPct: string | null;
      tested: number;
      range: 'past_errors' | 'formula';
      method: 'line' | 'last_trend';
      windowDays: number | null;
    }
  | { ok: false; months: number; target: string; reason: string };

export interface DollarOutlook {
  latest: { date: string; rate: string; ageDays: number; stale: boolean } | null;
  points: number;
  fromDate: string | null;
  horizons: DollarHorizon[];
}

const DAY_MS = 86_400_000;
const utc = (iso: string) => {
  const [y, m, d] = iso.split('-').map((p) => Number.parseInt(p, 10));
  return Date.UTC(y!, m! - 1, d!);
};

/** "YYYY-MM-DD" `months` calendar months after `iso`; the 31st becomes the month's last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map((p) => Number.parseInt(p, 10));
  const lastDay = new Date(Date.UTC(y!, m! - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y!, m! - 1 + months, Math.min(d!, lastDay))).toISOString().slice(0, 10);
}

/** The latest stored dollar rate and its change from the latest reading at least seven days before it, as the weekly report gives it
 * (0055). For the assistant's facts sheet (3.6, D16). Plain strings, 3 places; `weekChange` signed ("+0.120", "-0.050"), null when no
 * reading is a week older. Null when nothing is stored. */
export interface LatestDollar {
  date: string;
  rate: string;
  weekChange: string | null;
}

export function latestDollar(rows: readonly DatedValue[]): LatestDollar | null {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  if (!last) return null;
  const weekBefore = utc(last.date) - 7 * DAY_MS;
  const before = [...sorted].reverse().find((r) => utc(r.date) <= weekBefore);
  const rate = new Decimal(last.value);
  const change = before ? rate.minus(new Decimal(before.value)) : null;
  return {
    date: last.date,
    rate: rate.toFixed(3),
    weekChange: change === null ? null : (change.isNeg() ? '' : '+') + change.toFixed(3),
  };
}

export function dollarOutlook(rows: readonly DatedValue[], today: string): DollarOutlook {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  const latest = last
    ? (() => {
        const ageDays = Math.round((utc(today) - utc(last.date)) / DAY_MS);
        // Three places, like the forecasts under it and the weekly report (the market stores four: 11.5700).
        return { date: last.date, rate: new Decimal(last.value).toFixed(3), ageDays, stale: ageDays > DOLLAR_STALE_DAYS };
      })()
    : null;
  const horizons = DOLLAR_HORIZONS_MONTHS.map((months): DollarHorizon => {
    const target = addMonths(today, months);
    const f = forecastSeries(sorted, target);
    if (!f.ok) return { ok: false, months, target, reason: f.reason };
    return {
      ok: true,
      months,
      target,
      expected: f.expected.toFixed(3),
      low: f.low.toFixed(3),
      high: f.high.toFixed(3),
      changePct: f.changePct,
      insideRangePct: f.insideRangePct,
      meanErrorPct: f.meanErrorPct,
      tested: f.tested,
      range: f.range,
      method: f.method,
      windowDays: f.windowDays,
    };
  });
  return { latest, points: sorted.length, fromDate: sorted[0]?.date ?? null, horizons };
}
