import { describe, expect, it } from 'vitest';
import { money } from '@/shared-kernel';
import { scenarioBars, scenarioCosts, type ComparisonInputs } from './scenarios';

// An independent check of the continue-or-pause math (FR-DEC-01, FR-DEC-02, S18.1). The oracle below recomputes every
// figure in whole thousandths of a dinar with BigInt, without Decimal and without the domain's helpers, then compares
// thousands of generated cases with scenarioCosts and scenarioBars. Seeded, so every run checks the same cases.

/** Mulberry32: a small seeded random generator (the same cases on every run). */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Thousandths (bigint) -> "123.456" / "-0.500". */
const show = (milli: bigint) => {
  const neg = milli < 0n;
  const a = neg ? -milli : milli;
  return `${neg ? '-' : ''}${a / 1000n}.${(a % 1000n).toString().padStart(3, '0')}`;
};
/** "123.456" -> 123456n */
const milli = (s: string) => {
  const [i, f = ''] = s.split('.');
  const neg = i.startsWith('-');
  const v = BigInt(i.replace('-', '')) * 1000n + BigInt((f + '000').slice(0, 3));
  return neg ? -v : v;
};
const max0 = (a: bigint) => (a < 0n ? 0n : a);
const min = (a: bigint, b: bigint) => (a < b ? a : b);
/** amount × (100 + pct) / 100, half-up to a thousandth; pct has up to 2 decimals (hundredths of a percent). */
const changed = (amount: bigint, pctHundredths: bigint) => {
  const num = amount * (10000n + pctHundredths);
  // amount ≥ 0 and the factor ≥ 0.5 here, so the product is never negative: plain half-up.
  return (num + 5000n) / 10000n;
};

interface Case {
  remaining: bigint | null;
  onHand: bigint | null;
  phase: bigint | null;
  protection: bigint | null;
  storage: bigint | null;
  restart: bigint | null;
  pct: bigint; // hundredths of a percent
}

function oracle(c: Case) {
  const onHand = c.onHand ?? 0n;
  const toBuy = c.remaining === null ? null : max0(c.remaining - onHand);
  const pause = (c.protection ?? 0n) + (c.storage ?? 0n) + (c.restart ?? 0n);
  const phaseNow = toBuy === null || c.phase === null ? null : min(toBuy, max0(c.phase - onHand));
  const rows: ({ now: bigint; later: bigint } | null)[] = [
    toBuy === null ? null : { now: toBuy, later: 0n },
    toBuy === null ? null : { now: pause, later: changed(toBuy, c.pct) },
    toBuy === null || phaseNow === null ? null : { now: phaseNow + pause, later: changed(toBuy - phaseNow, c.pct) },
  ];
  return rows.map((r) => (r ? { ...r, total: r.now + r.later } : null));
}

function generate(r: () => number): Case {
  // Amounts from 0 to ~2,000,000 LYD with 3 decimals; sometimes missing; sometimes round figures.
  const amount = (allowMissing: number) => {
    if (r() < allowMissing) return null;
    const round = r() < 0.5;
    const v = BigInt(Math.floor(r() * 2_000_000_000));
    return round ? (v / 1_000_000n) * 1_000_000n : v;
  };
  const remaining = (() => {
    const v = amount(0.1);
    return v === 0n ? 1n : v; // the form refuses 0 for the remaining works
  })();
  let phase = amount(0.3);
  if (phase !== null && remaining !== null && phase > remaining) phase = remaining; // the form refuses a phase above the works
  const pct = BigInt(Math.floor(r() * 15001) - 5000); // −50.00% … +100.00%
  return { remaining, onHand: amount(0.4), phase, protection: amount(0.2), storage: amount(0.2), restart: amount(0.2), pct };
}

const toInputs = (c: Case): ComparisonInputs => ({
  remainingWorks: c.remaining === null ? null : money(show(c.remaining)),
  materialsOnHand: c.onHand === null ? null : money(show(c.onHand)),
  phaseId: c.phase === null ? null : 'p1',
  phaseCost: c.phase === null ? null : money(show(c.phase)),
  protection: c.protection === null ? null : money(show(c.protection)),
  storage: c.storage === null ? null : money(show(c.storage)),
  restart: c.restart === null ? null : money(show(c.restart)),
  priceChangePct: money(show(c.pct * 10n)).toString(), // hundredths of a percent -> "12.34"
});

const CASES = 5000;

describe('continue-or-pause math against an independent oracle (FR-DEC-01, FR-DEC-02)', () => {
  it(`agrees on now, later and total for ${CASES} generated cases`, () => {
    const r = rng(20261209);
    for (let i = 0; i < CASES; i++) {
      const c = generate(r);
      const want = oracle(c);
      const got = scenarioCosts(toInputs(c));
      got.forEach((g, k) => {
        const w = want[k];
        const label = `case ${i}, ${g.scenario}: ${JSON.stringify(c, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))}`;
        if (w === null) {
          expect(g.total, label).toBeNull();
        } else {
          expect([g.costNow!.toFixed(3), g.costLater!.toFixed(3), g.total!.toFixed(3)], label).toEqual([show(w.now), show(w.later), show(w.total)]);
        }
      });
    }
  });

  it(`draws the bars and labels the cheapest consistently for ${CASES} generated cases (S18.1)`, () => {
    const r = rng(9122026);
    for (let i = 0; i < CASES; i++) {
      const costs = scenarioCosts(toInputs(generate(r)));
      const bars = scenarioBars(costs);
      // Only complete scenarios are compared (no missing figure), and only when there are at least two.
      const isComplete = (k: number) => costs[k].total !== null && costs[k].missing.length === 0;
      const complete = costs.flatMap((c, k) => (isComplete(k) ? [milli(c.total!.toFixed(3))] : []));
      const totals = complete.length < 2 ? [] : complete;
      const lowest = totals.length ? totals.reduce((a, b) => (b < a ? b : a)) : null;
      const highest = totals.length ? totals.reduce((a, b) => (b > a ? b : a)) : null;
      bars.forEach((b, k) => {
        const t = !isComplete(k) || totals.length === 0 ? null : milli(costs[k].total!.toFixed(3));
        if (t === null) {
          expect(b).toMatchObject({ totalPct: 0, cheapest: false, moreThanCheapest: null });
          return;
        }
        // The difference is exact, never negative, and zero only for the cheapest.
        expect(milli(b.moreThanCheapest!.toFixed(3))).toBe(t - lowest!);
        expect(b.cheapest).toBe(t === lowest);
        // The bar: t / highest in percent, half-up to one decimal, between 0 and 100; the largest is exactly 100.
        const want = highest === 0n ? 0 : Number((t * 2000n + highest!) / (2n * highest!)) / 10;
        expect(b.totalPct).toBe(want);
        expect(b.totalPct).toBeGreaterThanOrEqual(0);
        expect(b.totalPct).toBeLessThanOrEqual(100);
        if (t === highest && highest !== 0n) expect(b.totalPct).toBe(100);
      });
      // A longer bar never belongs to a cheaper scenario.
      const drawn = costs.map((c, k) => ({ t: c.total, p: bars[k].totalPct })).filter((_x, k) => isComplete(k) && totals.length > 0);
      for (const a of drawn) for (const b of drawn) if (a.t!.lt(b.t!)) expect(a.p).toBeLessThanOrEqual(b.p);
    }
  });
});

describe('rounding at the edges (money is Decimal, 3 places, half-up)', () => {
  const base: ComparisonInputs = {
    remainingWorks: null,
    materialsOnHand: null,
    phaseId: null,
    phaseCost: null,
    protection: money('0'),
    storage: money('0'),
    restart: money('0'),
    priceChangePct: '0',
  };

  it('rounds a changed price half-up to the thousandth', () => {
    // 1.001 × 1.125 = 1.126125 -> 1.126; 0.001 × 1.5 = 0.0015 -> 0.002; 0.003 × 0.5 = 0.0015 -> 0.002
    const later = (w: string, pct: string) => scenarioCosts({ ...base, remainingWorks: money(w), priceChangePct: pct })[1].costLater!.toFixed(3);
    expect(later('1.001', '12.5')).toBe('1.126');
    expect(later('0.001', '50')).toBe('0.002');
    expect(later('0.003', '-50')).toBe('0.002');
  });

  it('keeps large figures exact (no floating-point drift)', () => {
    const c = scenarioCosts({ ...base, remainingWorks: money('99999999999.999'), materialsOnHand: money('0.001'), priceChangePct: '33.33' });
    // toBuy 99,999,999,999.998 (the database's largest, numeric(14,3), minus 0.001); later = × 1.3333 = 133,329,999,999.9973334 -> .997
    expect(c[0].total!.toFixed(3)).toBe('99999999999.998');
    expect(c[1].costLater!.toFixed(3)).toBe('133329999999.997');
  });

  it('gives no bar when every total is zero (materials on site cover everything), and all are equally cheap', () => {
    const bars = scenarioBars(scenarioCosts({ ...base, remainingWorks: money('100'), materialsOnHand: money('100'), phaseId: 'p1', phaseCost: money('50') }));
    expect(bars.map((b) => [b.totalPct, b.cheapest, b.moreThanCheapest!.toFixed(3)])).toEqual([
      [0, true, '0.000'],
      [0, true, '0.000'],
      [0, true, '0.000'],
    ]);
  });
});
