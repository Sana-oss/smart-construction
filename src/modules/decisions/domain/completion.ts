import Decimal from 'decimal.js';
import { addMoney, forecastSeries, money, subMoney, type DatedValue, type Money } from '@/shared-kernel';

// Can the money finish the project? (FR-DEC-07, FR-DEC-08, FR-DEC-10; slice 3 of docs/forecast_plan.md; owner's decision of
// 5 Dec 2026: «الدولار هو المحرك الأساسي»). Pure: no React, no database. Money is Decimal.
//
// The dollar is the engine. In Libya prices follow the dollar (the owner's rule), so a material's price on the day its phase buys
// it is its last known price, moved by the dollar between that price's day and the phase's day:
//
//     expected price = last known price × (dollar expected on the phase's day ÷ dollar on the price's day), never below it
//
// Up only (owner's choice of 5 Dec 2026, after checking 22 materials' collected prices against the dollar): prices rose with the
// dollar but did not fall when it fell, so a falling dollar leaves the last known price as it is. Local materials (cement, gravel,
// blocks) follow the dollar less; the screen says so. Per-material factors wait for more prices (docs/project_change_register.md).
//
// The three cases come from the dollar's own forecast range (low, expected, high): one known price per material is enough, because
// the dollar has years of history. The screen states the assumption; it is an estimate, never a decision (FR-DEC-05).
//
// Phase after phase: the money available on a phase's day (the owner's liquidity + expected income − obligations up to that day)
// must cover everything still to pay up to and including that phase. Contract payments stay in LYD: a contract fixes its price.

export type CompletionCase = 'low' | 'expected' | 'high';
export const COMPLETION_CASES: readonly CompletionCase[] = ['low', 'expected', 'high'];

export type PhaseStatus = 'not_started' | 'in_progress' | 'closing' | 'done' | 'blocked';

export interface CompletionPhase {
  id: string;
  name: string;
  position: number;
  status: PhaseStatus;
  plannedStart: string | null;
}

/** One quantity line still to buy (materials module), with its last known price in its own unit. */
export interface CompletionLine {
  phaseId: string | null;
  material: string;
  unit: string;
  /** Decimal string, above zero. */
  remainingQty: string;
  lastPrice: { priceLyd: string; date: string } | null;
}

/** What a contract still has to pay (finance module), in LYD. */
export interface CompletionPayment {
  phaseId: string | null;
  amountLyd: string;
}

export interface CompletionMoney {
  /** «السيولة الحالية» (finance); null when the owner never gave «المتاح». */
  liquidity: string | null;
  /** Every expected income and obligation (q10: all of them, not 30 days). A date before today counts as today. */
  movements: readonly { kind: 'income' | 'obligation'; amountLyd: string; date: string }[];
}

export interface CompletionInput {
  phases: readonly CompletionPhase[];
  lines: readonly CompletionLine[];
  payments: readonly CompletionPayment[];
  money: CompletionMoney;
  /** The dollar's market rate, weekly (finance, 0051). */
  dollarRates: readonly DatedValue[];
  /** The date in Libya. */
  today: string;
  /** FR-DEC-10 «ماذا لو»: one dollar rate for every day after the latest stored one, instead of the forecast. */
  dollarOverride?: string | null;
  /**
   * The dollar's forecast for a day after the latest stored rate. Optional: the page passes a cached one (the forecast backtests
   * the whole history, about a second a day); without it, forecastSeries is called here.
   */
  dollarForecast?: (date: string) => DollarCases | null;
}

/** A dollar rate in each case, decimal strings. */
export type DollarCases = Record<CompletionCase, string>;

/** The dollar forecast of one day as plain strings (what the page caches). */
export function dollarCasesOn(rates: readonly DatedValue[], date: string): DollarCases | null {
  const f = forecastSeries(rates, date);
  return f.ok ? { low: f.low.toFixed(3), expected: f.expected.toFixed(3), high: f.high.toFixed(3) } : null;
}

/** "Unassigned": lines without a phase, and payments without a phase or of a finished phase, counted after the last phase. */
export const NO_PHASE = 'none';

export interface PhaseRow {
  /** A phase id, or NO_PHASE. */
  id: string;
  name: string | null;
  /** The day its materials are bought: its planned start, or today when it started, is late, or has no date. */
  date: string;
  /** No planned start: the day is today, marked «تقديري» (q11). */
  estimatedDate: boolean;
  /** The dollar on that day in each case (3 places); null when the dollar cannot be forecast that far. */
  dollar: Record<CompletionCase, string> | null;
  cost: Record<CompletionCase, Money>;
  /** Everything still to pay up to and including this phase. */
  cumulative: Record<CompletionCase, Money>;
  /** Money available on its day (null without liquidity). The same in every case: income and obligations are the owner's. */
  moneyAvailable: Money | null;
}

export interface CaseResult {
  /** Everything still to pay. */
  total: Money;
  /** The money covers every phase. */
  enough: boolean;
  /** The first phase the money does not cover, and the shortfall there (cumulative cost − money on its day). */
  firstShort: { id: string; name: string | null; shortfall: Money } | null;
  /** The last phase fully covered before it; null when even the first is not. */
  lastCovered: { id: string; name: string | null } | null;
}

/** FR-DEC-08: green = enough even in the high case; amber = enough in the expected case only; red = short in the expected case. */
export type CompletionTone = 'green' | 'amber' | 'red';

export type Completion =
  | { ok: false; reason: 'no_liquidity' | 'nothing_left' | 'no_prices' }
  | {
      ok: true;
      tone: CompletionTone;
      cases: Record<CompletionCase, CaseResult>;
      phases: PhaseRow[];
      /** How many lines still to buy have a known price (the others are not counted: FR-DEC-07's coverage). */
      coverage: { pricedLines: number; totalLines: number; unpriced: { material: string; unit: string }[] };
      /** The latest stored dollar rate, and whether the forecast could reach every phase's day. */
      dollar: { latestDate: string | null; latest: string | null; forecastMissing: boolean; override: string | null };
      /** Any phase whose day is estimated (q11). */
      anyEstimated: boolean;
      /**
       * Some lines still to buy have no known price, so the totals are too low. Red stays true (more cost only makes it worse);
       * green and amber are then «enough for what was counted», never «enough» (the screen says so).
       */
      partial: boolean;
    };

const D = Decimal.clone({ precision: 30, rounding: Decimal.ROUND_HALF_UP });
const zero = () => money('0');
const perCase = <T>(f: (c: CompletionCase) => T): Record<CompletionCase, T> => ({ low: f('low'), expected: f('expected'), high: f('high') });

/** The stored rate on `date`: the last one on or before it, or the first one when `date` is before them all. */
/** How much a price moves between its own day and the phase's day: up with the dollar, never down (owner, 5 Dec 2026, after the
 *  price check: when the dollar fell in April 2026, rebar did not). Without a dollar for either day the price stays as it is. */
export function dollarFactor(dollarThen: Decimal | null, dollarOnDay: Decimal | null): Decimal {
  if (dollarThen === null || dollarOnDay === null || !dollarThen.gt(0)) return new D(1);
  return Decimal.max(dollarOnDay.div(dollarThen), 1);
}

export function dollarOn(rates: readonly DatedValue[], date: string): Decimal | null {
  if (rates.length === 0) return null;
  const sorted = [...rates].sort((a, b) => a.date.localeCompare(b.date));
  let found = sorted[0]!;
  for (const r of sorted) {
    if (r.date <= date) found = r;
    else break;
  }
  return new D(found.value);
}

/** The phase's buying day (q11): its planned start when that is still ahead; otherwise today. */
export function phaseDay(phase: Pick<CompletionPhase, 'status' | 'plannedStart'>, today: string): { date: string; estimated: boolean } {
  if (phase.status !== 'not_started') return { date: today, estimated: false };
  if (phase.plannedStart === null) return { date: today, estimated: true };
  return { date: phase.plannedStart > today ? phase.plannedStart : today, estimated: false };
}

/**
 * FR-DEC-10 «ماذا لو»: the dollar rate the owner tries, from the page's address (?usd=). Western or Arabic-Indic digits, a dot or the
 * Arabic decimal sign; above zero and below 1000 LYD; 3 places at most. Anything else is ignored (null): the forecast is used.
 */
export function parseDollarOverride(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace('٫', '.');
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(s)) return null;
  const v = new D(s);
  return v.gt(0) ? v.toFixed(3) : null;
}

/** The days completionForecast will need a dollar forecast for: open phases' days after today and after the latest stored rate. */
export function forecastDays(phases: readonly Pick<CompletionPhase, 'status' | 'plannedStart'>[], rates: readonly DatedValue[], today: string): string[] {
  const latest = rates.reduce<string | null>((d, r) => (d === null || r.date > d ? r.date : d), null);
  if (latest === null) return [];
  const days = phases.filter((p) => p.status !== 'done').map((p) => phaseDay(p, today).date);
  return [...new Set(days)].filter((d) => d > today && d > latest).sort();
}

export function completionForecast(input: CompletionInput): Completion {
  const { today } = input;
  const open = [...input.phases].filter((p) => p.status !== 'done').sort((a, b) => a.position - b.position);
  const openIds = new Set(open.map((p) => p.id));
  const bucketOf = (phaseId: string | null) => (phaseId !== null && openIds.has(phaseId) ? phaseId : NO_PHASE);

  // A finished phase's leftover quantity will not be bought; its unpaid contract payments are still owed.
  const doneIds = new Set(input.phases.filter((p) => p.status === 'done').map((p) => p.id));
  const lines = input.lines.filter((l) => new D(l.remainingQty).gt(0) && !(l.phaseId !== null && doneIds.has(l.phaseId)));
  const payments = input.payments.filter((p) => new D(p.amountLyd).gt(0));
  if (lines.length === 0 && payments.length === 0) return { ok: false, reason: 'nothing_left' };
  if (input.money.liquidity === null) return { ok: false, reason: 'no_liquidity' };
  // Lines to buy but not one known price, and no contract to pay: a total of zero would read «enough». No judgement then.
  if (payments.length === 0 && !lines.some((l) => l.lastPrice !== null)) return { ok: false, reason: 'no_prices' };

  // The rows, in order: the open phases, then the unassigned bucket if it has anything.
  const rows: { id: string; name: string | null; date: string; estimatedDate: boolean }[] = open.map((p) => {
    const day = phaseDay(p, today);
    return { id: p.id, name: p.name, date: day.date, estimatedDate: day.estimated };
  });
  const hasUnassigned = lines.some((l) => bucketOf(l.phaseId) === NO_PHASE) || payments.some((p) => bucketOf(p.phaseId) === NO_PHASE);
  if (hasUnassigned) {
    const last = rows.reduce((d, r) => (r.date > d ? r.date : d), today);
    rows.push({ id: NO_PHASE, name: null, date: last, estimatedDate: false });
  }

  // The dollar on each row's day, in each case.
  const sortedRates = [...input.dollarRates].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sortedRates[sortedRates.length - 1] ?? null;
  const override = input.dollarOverride ? new D(input.dollarOverride) : null;
  let forecastMissing = false;
  const forecastCache = new Map<string, Record<CompletionCase, Decimal> | null>();
  const dollarAt = (date: string): Record<CompletionCase, Decimal> | null => {
    if (latest === null) return null;
    // Up to today, the latest stored rate is today's (the weekly job); only later days are forecast.
    if (date <= latest.date || date <= today) {
      const d = new D(latest.value);
      return { low: d, expected: d, high: d };
    }
    if (override !== null) return { low: override, expected: override, high: override };
    if (!forecastCache.has(date)) {
      const f = input.dollarForecast ? input.dollarForecast(date) : dollarCasesOn(sortedRates, date);
      forecastCache.set(date, f ? { low: new D(f.low), expected: new D(f.expected), high: new D(f.high) } : null);
    }
    return forecastCache.get(date) ?? null;
  };

  const priced = lines.filter((l) => l.lastPrice !== null);
  const phaseRows: PhaseRow[] = rows.map((row) => {
    const dollar = dollarAt(row.date);
    if (dollar === null && latest !== null) forecastMissing = true;
    const cost = perCase((c) => {
      const materials = priced
        .filter((l) => bucketOf(l.phaseId) === row.id)
        .map((l) => {
          const base = new D(l.lastPrice!.priceLyd).times(new D(l.remainingQty));
          const then = dollarOn(sortedRates, l.lastPrice!.date);
          return money(base.times(dollarFactor(then, dollar === null ? null : dollar[c])));
        });
      const contracts = payments.filter((p) => bucketOf(p.phaseId) === row.id).map((p) => p.amountLyd);
      return addMoney('0', ...materials, ...contracts);
    });
    return {
      id: row.id,
      name: row.name,
      date: row.date,
      estimatedDate: row.estimatedDate,
      dollar: dollar === null ? null : perCase((c) => dollar[c].toFixed(3)),
      cost,
      cumulative: perCase(() => zero()),
      moneyAvailable: null,
    };
  });

  // Money on each row's day: liquidity + income − obligations dated up to that day (a past date counts as today).
  const liquidity = money(input.money.liquidity);
  const moneyOn = (date: string) =>
    input.money.movements
      .filter((m) => (m.date < today ? today : m.date) <= date)
      .reduce((sum, m) => (m.kind === 'income' ? addMoney(sum, m.amountLyd) : subMoney(sum, m.amountLyd)), liquidity);

  const running = perCase(() => zero());
  for (const row of phaseRows) {
    for (const c of COMPLETION_CASES) running[c] = addMoney(running[c], row.cost[c]);
    row.cumulative = perCase((c) => running[c]);
    row.moneyAvailable = moneyOn(row.date);
  }

  const cases = perCase((c): CaseResult => {
    let lastCovered: CaseResult['lastCovered'] = null;
    for (const row of phaseRows) {
      const shortfall = subMoney(row.cumulative[c], row.moneyAvailable!);
      if (shortfall.gt(0)) return { total: running[c], enough: false, firstShort: { id: row.id, name: row.name, shortfall }, lastCovered };
      lastCovered = { id: row.id, name: row.name };
    }
    return { total: running[c], enough: true, firstShort: null, lastCovered };
  });

  const tone: CompletionTone = cases.high.enough ? 'green' : cases.expected.enough ? 'amber' : 'red';
  return {
    ok: true,
    tone,
    cases,
    phases: phaseRows,
    coverage: {
      pricedLines: priced.length,
      totalLines: lines.length,
      unpriced: lines.filter((l) => l.lastPrice === null).map((l) => ({ material: l.material, unit: l.unit })),
    },
    dollar: {
      latestDate: latest?.date ?? null,
      latest: latest ? new D(latest.value).toFixed(3) : null,
      forecastMissing,
      override: override ? override.toFixed(3) : null,
    },
    anyEstimated: phaseRows.some((r) => r.estimatedDate),
    partial: priced.length < lines.length,
  };
}
