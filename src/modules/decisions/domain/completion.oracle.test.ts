import { describe, expect, it } from 'vitest';
import { completionForecast, NO_PHASE, type CompletionCase, type CompletionInput, type CompletionPhase, type PhaseStatus } from './completion';

// An independent check of «هل يكفي المال للإكمال؟» (FR-DEC-07, FR-DEC-08, FR-DEC-10). The oracle recomputes every phase's cost,
// running total and money on its day with BigInt (thousandths of a dinar, and of a unit), without Decimal and without the domain's
// helpers, then compares thousands of seeded generated projects with completionForecast. The dollar forecast is a stub here
// (the forecast itself has its own tests); this file checks what the completion forecast does with it.

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const show = (milli: bigint) => {
  const neg = milli < 0n;
  const a = neg ? -milli : milli;
  return `${neg ? '-' : ''}${a / 1000n}.${(a % 1000n).toString().padStart(3, '0')}`;
};
const ms = (m: { toFixed(n: number): string }) => {
  const [i, f] = m.toFixed(3).split('.');
  const neg = i.startsWith('-');
  const v = BigInt(i.replace('-', '')) * 1000n + BigInt(f);
  return neg ? -v : v;
};
const divHalfUp = (n: bigint, d: bigint) => (2n * n + d) / (2n * d); // n ≥ 0, d > 0
const day0 = Date.UTC(2026, 0, 1);
const iso = (offset: number) => new Date(day0 + offset * 86_400_000).toISOString().slice(0, 10);
const CASES: CompletionCase[] = ['low', 'expected', 'high'];
const STATUSES: PhaseStatus[] = ['not_started', 'in_progress', 'closing', 'done', 'blocked'];

const N = 2000;

describe('completionForecast against an independent oracle', () => {
  it(`agrees on every phase's cost, running total, money on its day, the three cases and the tone for ${N} generated projects`, () => {
    const r = rng(2026_12_10);
    const int = (max: number) => Math.floor(r() * max);
    let checked = 0;
    for (let i = 0; i < N; i++) {
      const today = 300 + int(100);
      // Phases: positions shuffled, any status, a planned start in the past, ahead, or none.
      const count = 1 + int(5);
      const phases: CompletionPhase[] = Array.from({ length: count }, (_, k) => ({
        id: `p${k}`,
        name: `مرحلة ${k}`,
        position: (k * 7) % count,
        status: STATUSES[int(STATUSES.length)],
        plannedStart: r() < 0.2 ? null : iso(today - 60 + int(400)),
      }));
      // The dollar: weekly stored rates (thousandths) up to a day near today; a stub forecast after it; sometimes an override.
      const latestDay = today - int(10);
      const rates = Array.from({ length: 1 + int(30) }, (_, k) => ({ date: iso(latestDay - 7 * k), value: show(BigInt(5000 + int(9000))) }));
      const rateOf = new Map(rates.map((x) => [x.date, BigInt(x.value.replace('.', ''))]));
      const latest = rates[0];
      const forecastOf = (date: string) => {
        const seed = [...date].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 5000;
        if (seed % 11 === 0) return null; // beyond the forecast's reach
        const e = 7000n + BigInt(seed);
        return { low: e - 900n, expected: e, high: e + 1300n };
      };
      const override = r() < 0.2 ? BigInt(6000 + int(8000)) : null;
      const linePhase = () => (r() < 0.15 ? null : `p${int(count + 1)}`); // p<count> is unknown: unassigned
      const lines = Array.from({ length: int(8) }, () => ({
        phaseId: linePhase(),
        material: `m${int(5)}`,
        unit: 'وحدة',
        remainingQty: show(1n + BigInt(int(300_000))),
        lastPrice: r() < 0.2 ? null : { priceLyd: show(1n + BigInt(int(2_000_000))), date: iso(latestDay - int(300)) },
      }));
      const payments = Array.from({ length: int(4) }, () => ({ phaseId: linePhase(), amountLyd: show(BigInt(int(80_000_000))) }));
      const liquidity = r() < 0.1 ? null : show(BigInt(int(400_000_000)));
      const movements = Array.from({ length: int(6) }, () => ({
        kind: (r() < 0.5 ? 'income' : 'obligation') as 'income' | 'obligation',
        amountLyd: show(BigInt(int(100_000_000))),
        date: iso(today - 30 + int(500)),
      }));
      const input: CompletionInput = {
        phases,
        lines,
        payments,
        money: { liquidity, movements },
        dollarRates: rates,
        today: iso(today),
        dollarOverride: override === null ? null : show(override),
        dollarForecast: (d) => {
          const f = forecastOf(d);
          return f && { low: show(f.low), expected: show(f.expected), high: show(f.high) };
        },
      };
      const got = completionForecast(input);

      // ---- The oracle ----
      const open = phases.filter((p) => p.status !== 'done').sort((a, b) => a.position - b.position);
      const openIds = new Set(open.map((p) => p.id));
      const doneIds = new Set(phases.filter((p) => p.status === 'done').map((p) => p.id));
      const bucket = (id: string | null) => (id !== null && openIds.has(id) ? id : NO_PHASE);
      const liveLines = lines.filter((l) => !(l.phaseId !== null && doneIds.has(l.phaseId)));
      const livePayments = payments.filter((p) => BigInt(p.amountLyd.replace('.', '')) > 0n);
      if (liveLines.length === 0 && livePayments.length === 0) {
        expect(got).toEqual({ ok: false, reason: 'nothing_left' });
        continue;
      }
      if (liquidity === null) {
        expect(got).toEqual({ ok: false, reason: 'no_liquidity' });
        continue;
      }
      if (livePayments.length === 0 && !liveLines.some((l) => l.lastPrice !== null)) {
        expect(got).toEqual({ ok: false, reason: 'no_prices' });
        continue;
      }
      if (!got.ok) throw new Error(`case ${i}: expected a forecast, got ${got.reason}`);
      checked++;

      const dayOfPhase = (p: CompletionPhase) =>
        p.status !== 'not_started' ? { date: iso(today), est: false } : p.plannedStart === null ? { date: iso(today), est: true } : { date: p.plannedStart > iso(today) ? p.plannedStart : iso(today), est: false };
      const rows = open.map((p) => ({ id: p.id, ...dayOfPhase(p) }));
      if (liveLines.some((l) => bucket(l.phaseId) === NO_PHASE) || livePayments.some((p) => bucket(p.phaseId) === NO_PHASE)) {
        rows.push({ id: NO_PHASE, date: rows.reduce((d, x) => (x.date > d ? x.date : d), iso(today)), est: false });
      }
      // The stored rate on a day: the last on or before it, else the first.
      const sortedDays = [...rateOf.keys()].sort();
      const storedOn = (date: string) => {
        let found = sortedDays[0];
        for (const d of sortedDays) if (d <= date) found = d;
        return rateOf.get(found)!;
      };
      const dollarAt = (date: string): Record<CompletionCase, bigint> | null => {
        if (date <= latest.date || date <= iso(today)) {
          const v = rateOf.get(latest.date)!;
          return { low: v, expected: v, high: v };
        }
        if (override !== null) return { low: override, expected: override, high: override };
        return forecastOf(date);
      };
      const priced = liveLines.filter((l) => l.lastPrice !== null);
      const toM = (s: string) => BigInt(s.replace('.', ''));
      const running: Record<CompletionCase, bigint> = { low: 0n, expected: 0n, high: 0n };
      const want = rows.map((row) => {
        const dollar = dollarAt(row.date);
        const cost = Object.fromEntries(
          CASES.map((c) => {
            let total = 0n;
            for (const l of priced.filter((x) => bucket(x.phaseId) === row.id)) {
              const pq = toM(l.lastPrice!.priceLyd) * toM(l.remainingQty); // millionths of a dinar
              const then = storedOn(l.lastPrice!.date);
              const now = dollar === null ? null : dollar[c];
              // Up with the dollar only: factor max(now ÷ then, 1). The cost in thousandths, half-up.
              total += now !== null && now > then ? divHalfUp(pq * now, 1000n * then) : divHalfUp(pq, 1000n);
            }
            for (const p of livePayments.filter((x) => bucket(x.phaseId) === row.id)) total += toM(p.amountLyd);
            return [c, total];
          }),
        ) as Record<CompletionCase, bigint>;
        for (const c of CASES) running[c] += cost[c];
        let moneyOn = toM(liquidity);
        for (const m of movements) if ((m.date < iso(today) ? iso(today) : m.date) <= row.date) moneyOn += (m.kind === 'income' ? 1n : -1n) * toM(m.amountLyd);
        return { row, dollar, cost, cumulative: { ...running }, moneyOn };
      });

      expect(got.phases.map((p) => [p.id, p.date, p.estimatedDate])).toEqual(want.map((w) => [w.row.id, w.row.date, w.row.est]));
      got.phases.forEach((p, k) => {
        const w = want[k];
        expect(p.dollar).toEqual(w.dollar === null ? null : { low: show(w.dollar.low), expected: show(w.dollar.expected), high: show(w.dollar.high) });
        for (const c of CASES) {
          expect(ms(p.cost[c]), `case ${i}, ${p.id}, ${c}: cost`).toBe(w.cost[c]);
          expect(ms(p.cumulative[c])).toBe(w.cumulative[c]);
        }
        expect(ms(p.moneyAvailable!)).toBe(w.moneyOn);
      });
      const enough: Record<CompletionCase, boolean> = { low: true, expected: true, high: true };
      for (const c of CASES) {
        const short = want.findIndex((w) => w.cumulative[c] - w.moneyOn > 0n);
        enough[c] = short === -1;
        const res = got.cases[c];
        expect(ms(res.total)).toBe(running[c]);
        expect(res.enough).toBe(short === -1);
        expect(res.firstShort && [res.firstShort.id, ms(res.firstShort.shortfall)]).toEqual(short === -1 ? null : [want[short].row.id, want[short].cumulative[c] - want[short].moneyOn]);
        const lastOk = short === -1 ? want.length - 1 : short - 1;
        expect(res.lastCovered?.id ?? null).toBe(lastOk < 0 ? null : want[lastOk].row.id);
      }
      expect(got.tone).toBe(enough.high ? 'green' : enough.expected ? 'amber' : 'red');
      expect([got.coverage.pricedLines, got.coverage.totalLines, got.partial]).toEqual([priced.length, liveLines.length, priced.length < liveLines.length]);
      expect(got.dollar.forecastMissing).toBe(want.some((w) => w.dollar === null));
    }
    // The generator must reach the forecast itself often, not only the early exits.
    expect(checked).toBeGreaterThan(N / 2);
  });
});

describe('the exact boundary random cases rarely hit', () => {
  it('money exactly equal to everything still to pay is enough; one dirham less is short by one dirham', () => {
    const input = (liquidity: string): CompletionInput => ({
      phases: [{ id: 'p1', name: 'الهيكل', position: 1, status: 'in_progress', plannedStart: null }],
      lines: [],
      payments: [{ phaseId: 'p1', amountLyd: '50000.000' }],
      money: { liquidity, movements: [] },
      dollarRates: [{ date: '2026-12-01', value: '9.000' }],
      today: '2026-12-10',
    });
    const at = completionForecast(input('50000.000'));
    expect(at.ok && [at.tone, at.cases.expected.enough]).toEqual(['green', true]);
    const below = completionForecast(input('49999.999'));
    expect(below.ok && [below.tone, below.cases.expected.firstShort?.shortfall.toFixed(3)]).toEqual(['red', '0.001']);
  });
});
