import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import type { DatedValue } from '@/shared-kernel';
import { completionForecast, parseDollarOverride, dollarCasesOn, dollarFactor, dollarOn, forecastDays, NO_PHASE, phaseDay, type CompletionInput, type CompletionPhase } from './completion';

const TODAY = '2026-12-05';

/** 53 weekly rates rising 0.050 a week from 8.000, with an irregular wiggle so the forecast has a range on both sides (made-up
 *  test values, not market data): 8.200 on 2025-11-27, 7.950 on 2025-12-04, …, 10.650 on 2026-11-26. */
const WIGGLE = [0.2, -0.1, 0.05, -0.25, 0.1];
const RATES: DatedValue[] = Array.from({ length: 53 }, (_, i) => {
  const d = new Date(Date.UTC(2025, 10, 27 + 7 * i)).toISOString().slice(0, 10);
  return { date: d, value: (8 + 0.05 * i + WIGGLE[i % 5]!).toFixed(3) };
});
const LATEST = RATES[RATES.length - 1]!; // 2026-11-26, 10.650

const phase = (id: string, position: number, over: Partial<CompletionPhase> = {}): CompletionPhase => ({
  id,
  name: `مرحلة ${position}`,
  position,
  status: 'not_started',
  plannedStart: null,
  ...over,
});

const base = (over: Partial<CompletionInput> = {}): CompletionInput => ({
  phases: [phase('p1', 1, { status: 'in_progress' }), phase('p2', 2, { plannedStart: '2027-03-01' })],
  lines: [
    // 10 units bought at 100 when the dollar was 8.200 (2025-11-27).
    { phaseId: 'p1', material: 'مادة أ', unit: 'قنطار', remainingQty: '10', lastPrice: { priceLyd: '100', date: '2025-11-27' } },
    { phaseId: 'p2', material: 'مادة ب', unit: 'قطعة', remainingQty: '1000', lastPrice: { priceLyd: '3', date: LATEST.date } },
  ],
  payments: [{ phaseId: 'p2', amountLyd: '5000' }],
  money: { liquidity: '100000', movements: [] },
  dollarRates: RATES,
  today: TODAY,
  ...over,
});

describe('dollarOn and phaseDay', () => {
  it('the stored rate on a day is the last one on or before it, or the first one before them all', () => {
    expect(dollarOn(RATES, '2025-12-03')?.toFixed(3)).toBe('8.200');
    expect(dollarOn(RATES, '2025-12-04')?.toFixed(3)).toBe('7.950');
    expect(dollarOn(RATES, '2020-01-01')?.toFixed(3)).toBe('8.200');
    expect(dollarOn([], '2026-01-01')).toBeNull();
  });
  it('a phase buys on its planned start if still ahead, otherwise today; without a date, today marked estimated (q11)', () => {
    expect(phaseDay({ status: 'not_started', plannedStart: '2027-03-01' }, TODAY)).toEqual({ date: '2027-03-01', estimated: false });
    expect(phaseDay({ status: 'not_started', plannedStart: '2026-10-01' }, TODAY)).toEqual({ date: TODAY, estimated: false });
    expect(phaseDay({ status: 'not_started', plannedStart: null }, TODAY)).toEqual({ date: TODAY, estimated: true });
    expect(phaseDay({ status: 'in_progress', plannedStart: '2027-03-01' }, TODAY)).toEqual({ date: TODAY, estimated: false });
  });
});

describe('completionForecast: the dollar is the engine (owner, 5 Dec 2026)', () => {
  it('a price follows the dollar from its own day to the phase day: 100 at 8.200 becomes 129.878 at 10.650', () => {
    const r = completionForecast(base());
    if (!r.ok) throw new Error('expected a result');
    const p1 = r.phases.find((p) => p.id === 'p1')!;
    // Up to today the latest stored rate is used in every case. 10 × 100 × 10.65 / 8.2 = 1298.780.
    expect(p1.dollar).toEqual({ low: '10.650', expected: '10.650', high: '10.650' });
    expect(p1.cost.expected.toFixed(3)).toBe('1298.780');
    expect(p1.cost.low.toFixed(3)).toBe('1298.780');
  });

  it('a later phase gets the dollar forecast: low ≤ expected ≤ high, and a rising dollar raises the price; contracts stay in LYD', () => {
    const r = completionForecast(base());
    if (!r.ok) throw new Error('expected a result');
    const p2 = r.phases.find((p) => p.id === 'p2')!;
    expect(p2.date).toBe('2027-03-01');
    expect(p2.cost.low.lt(p2.cost.expected) && p2.cost.expected.lt(p2.cost.high)).toBe(true);
    // 1000 × 3 at today's dollar would be 3000; the forecast is above it; the 5000 contract payment is added as is.
    expect(p2.cost.expected.minus(5000).gt(3000)).toBe(true);
    expect(r.dollar.forecastMissing).toBe(false);
  });

  it('«ماذا لو» (FR-DEC-10): one dollar rate for the future collapses the three cases', () => {
    const r = completionForecast(base({ dollarOverride: '12' }));
    if (!r.ok) throw new Error('expected a result');
    const p2 = r.phases.find((p) => p.id === 'p2')!;
    // 1000 × 3 × 12 / 10.65 = 3380.282 (+ 5000).
    expect(p2.cost.expected.toFixed(3)).toBe('8380.282');
    expect(p2.cost.low.eq(p2.cost.high)).toBe(true);
    expect(r.dollar.override).toBe('12.000');
  });

  it('up only: a price rises with the dollar but never falls with it (owner, 5 Dec 2026)', () => {
    const d = (v: string) => new Decimal(v);
    expect(dollarFactor(d('8'), d('10')).toFixed(3)).toBe('1.250');
    expect(dollarFactor(d('10'), d('8')).toFixed(3)).toBe('1.000');
    expect(dollarFactor(null, d('8')).toFixed(3)).toBe('1.000');
    expect(dollarFactor(d('8'), null).toFixed(3)).toBe('1.000');
    // «ماذا لو» the dollar falls to 9: p2's price was set at 10.65, so it stays 3000 (+ 5000 contract) in every case.
    const r = completionForecast(base({ dollarOverride: '9' }));
    if (!r.ok) throw new Error('expected a result');
    expect(r.phases.find((p) => p.id === 'p2')!.cost.expected.toFixed(3)).toBe('8000.000');
  });

  it('without any dollar rate, the last known price stays as it is', () => {
    const r = completionForecast(base({ dollarRates: [] }));
    if (!r.ok) throw new Error('expected a result');
    expect(r.phases[0]!.dollar).toBeNull();
    expect(r.phases[0]!.cost.expected.toFixed(3)).toBe('1000.000');
  });
});

describe('completionForecast: money phase after phase, and the tone (FR-DEC-07, FR-DEC-08)', () => {
  it('green: enough even in the high case', () => {
    const r = completionForecast(base());
    expect(r.ok && r.tone).toBe('green');
    if (r.ok) expect(r.cases.expected.lastCovered?.id).toBe('p2');
  });

  it('red: short in the expected case, at the first phase the money does not reach, with the shortfall', () => {
    const r = completionForecast(base({ money: { liquidity: '1000', movements: [] } }));
    if (!r.ok) throw new Error('expected a result');
    expect(r.tone).toBe('red');
    expect(r.cases.expected.firstShort).toMatchObject({ id: 'p1', name: 'مرحلة 1' });
    expect(r.cases.expected.firstShort!.shortfall.toFixed(3)).toBe('298.780');
    expect(r.cases.expected.lastCovered).toBeNull();
  });

  it('amber: enough in the expected case but not the high one', () => {
    const first = completionForecast(base());
    if (!first.ok) throw new Error('expected a result');
    const between = first.cases.expected.total.plus(first.cases.high.total).div(2).toFixed(3);
    const r = completionForecast(base({ money: { liquidity: between, movements: [] } }));
    expect(r.ok && r.tone).toBe('amber');
  });

  it('income that arrives after a phase does not pay for it; obligations before it reduce it; a past date counts as today', () => {
    const late = completionForecast(
      base({ money: { liquidity: '0', movements: [{ kind: 'income', amountLyd: '1000000', date: '2027-06-01' }] } }),
    );
    expect(late.ok && late.cases.expected.firstShort?.id).toBe('p1');
    const early = completionForecast(
      base({
        money: {
          liquidity: '0',
          movements: [
            { kind: 'income', amountLyd: '1000000', date: '2026-11-01' }, // overdue: counts today
            { kind: 'obligation', amountLyd: '999000', date: '2026-12-20' },
          ],
        },
      }),
    );
    if (!early.ok) throw new Error('expected a result');
    expect(early.phases[0]!.moneyAvailable!.toFixed(3)).toBe('1000000.000');
    expect(early.phases[1]!.moneyAvailable!.toFixed(3)).toBe('1000.000');
    expect(early.cases.expected.firstShort?.id).toBe('p2');
  });
});

describe('the cached forecast the page passes', () => {
  it("forecastDays lists only the open phases' days after today; a passed-in forecast gives the same result", () => {
    expect(forecastDays(base().phases, RATES, TODAY)).toEqual(['2027-03-01']);
    expect(forecastDays([phase('p', 1, { status: 'done', plannedStart: '2027-05-01' })], RATES, TODAY)).toEqual([]);
    const plain = completionForecast(base());
    const passed = completionForecast(base({ dollarForecast: (d) => dollarCasesOn(RATES, d) }));
    if (!plain.ok || !passed.ok) throw new Error('expected a result');
    expect(passed.cases.expected.total.toFixed(3)).toBe(plain.cases.expected.total.toFixed(3));
  });
});

describe('completionForecast: what is counted', () => {
  it('no known price at all and no contract: no judgement, never a «enough» on a total of zero', () => {
    const unpriced = base().lines.map((l) => ({ ...l, lastPrice: null }));
    expect(completionForecast(base({ lines: unpriced, payments: [] }))).toEqual({ ok: false, reason: 'no_prices' });
    const withContract = completionForecast(base({ lines: unpriced }));
    expect(withContract.ok && withContract.partial).toBe(true);
    const all = completionForecast(base());
    expect(all.ok && all.partial).toBe(false);
  });

  it('a line without a known price is not counted and is listed (coverage)', () => {
    const r = completionForecast(
      base({ lines: [...base().lines, { phaseId: 'p1', material: 'مادة ج', unit: 'غرفة', remainingQty: '5', lastPrice: null }] }),
    );
    if (!r.ok) throw new Error('expected a result');
    expect(r.coverage).toEqual({ pricedLines: 2, totalLines: 3, unpriced: [{ material: 'مادة ج', unit: 'غرفة' }] });
  });

  it("a finished phase's leftover lines are left out; its unpaid payments and phase-less ones go last", () => {
    const r = completionForecast(
      base({
        phases: [phase('p0', 0, { status: 'done' }), ...base().phases],
        lines: [...base().lines, { phaseId: 'p0', material: 'بقايا', unit: 'قطعة', remainingQty: '50', lastPrice: { priceLyd: '1', date: TODAY } }],
        payments: [...base().payments, { phaseId: 'p0', amountLyd: '700' }, { phaseId: null, amountLyd: '300' }],
      }),
    );
    if (!r.ok) throw new Error('expected a result');
    expect(r.phases.map((p) => p.id)).toEqual(['p1', 'p2', NO_PHASE]);
    const last = r.phases[2]!;
    expect(last.cost.expected.toFixed(3)).toBe('1000.000');
    expect(last.date).toBe('2027-03-01');
    expect(r.coverage.totalLines).toBe(2);
  });

  it('a phase without a date is marked estimated', () => {
    const r = completionForecast(base({ phases: [phase('p1', 1), phase('p2', 2, { plannedStart: '2027-03-01' })] }));
    expect(r.ok && r.anyEstimated).toBe(true);
  });

  it('without «المتاح», or with nothing left to pay, there is no result', () => {
    expect(completionForecast(base({ money: { liquidity: null, movements: [] } }))).toEqual({ ok: false, reason: 'no_liquidity' });
    expect(completionForecast(base({ lines: [], payments: [] }))).toEqual({ ok: false, reason: 'nothing_left' });
  });
});

describe('parseDollarOverride (FR-DEC-10)', () => {
  it('reads a rate the owner tries; anything else means the forecast', () => {
    expect(parseDollarOverride('12')).toBe('12.000');
    expect(parseDollarOverride('١١٫٥')).toBe('11.500');
    expect(parseDollarOverride(' 9.25 ')).toBe('9.250');
    for (const bad of [null, '', '0', '-3', 'abc', '1000', '9.1234', '1e3']) expect(parseDollarOverride(bad)).toBeNull();
  });
});
