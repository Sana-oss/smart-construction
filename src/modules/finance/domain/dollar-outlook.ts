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

export function dollarOutlook(rows: readonly DatedValue[], today: string): DollarOutlook {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  const latest = last
    ? (() => {
        const ageDays = Math.round((utc(today) - utc(last.date)) / DAY_MS);
        return { date: last.date, rate: String(last.value), ageDays, stale: ageDays > DOLLAR_STALE_DAYS };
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
