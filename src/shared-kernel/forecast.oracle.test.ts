import { describe, expect, it } from 'vitest';
import { forecastAt, forecastSeries, FORECAST_MIN_POINTS, FORECAST_MIN_SPAN_DAYS, type DatedValue, type ForecastMethod } from './forecast';

// An independent check of the dollar forecast (FR-DEC-06, FR-FIN-14; decisions D13, q21–q23). The oracle redoes the straight line,
// the 95% formula range, the backtest, the choice of window and method, and the range from past mistakes, with exact fractions of
// whole numbers (BigInt): rates in thousandths of a dinar, days as whole numbers, the least squares in closed form from the sums.
// The one square root (the formula range) is taken as a whole-number root at 10^-24, and a value that lands that close to a rounding
// boundary is not compared (counted, and expected to be rare). No Decimal and none of forecast.ts's helpers are used here.

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const day0 = Date.UTC(2022, 0, 3);
const iso = (d: number) => new Date(day0 + d * 86_400_000).toISOString().slice(0, 10);
const milli = (s: string) => BigInt(s.replace('.', '')); // "11.405" -> 11405 (3 places, as money() prints)
const show = (m: bigint) => `${m < 0n ? '-' : ''}${(m < 0n ? -m : m) / 1000n}.${((m < 0n ? -m : m) % 1000n).toString().padStart(3, '0')}`;

// ---- Exact fractions (denominator always > 0) ----
type Q = { p: bigint; q: bigint };
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  while (b) [a, b] = [b, a % b];
  return a;
};
const fr = (p: bigint, q: bigint = 1n): Q => {
  if (q < 0n) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1n;
  return { p: p / g, q: q / g };
};
const add = (a: Q, b: Q) => fr(a.p * b.q + b.p * a.q, a.q * b.q);
const sub = (a: Q, b: Q) => fr(a.p * b.q - b.p * a.q, a.q * b.q);
const mul = (a: Q, b: Q) => fr(a.p * b.p, a.q * b.q);
const div = (a: Q, b: Q) => fr(a.p * b.q, a.q * b.p);
const cmp = (a: Q, b: Q) => (a.p * b.q < b.p * a.q ? -1 : a.p * b.q > b.p * a.q ? 1 : 0);
const max = (a: Q, b: Q) => (cmp(a, b) >= 0 ? a : b);
const min = (a: Q, b: Q) => (cmp(a, b) <= 0 ? a : b);
const ZERO = fr(0n);

/** Round x to `places` decimals, half away from zero, as a scaled whole number; null on an exact tie (decimal.js may land either way). */
function roundQ(x: Q, places: number): bigint | null {
  const s = 10n ** BigInt(places);
  const n = x.p * s;
  const neg = n < 0n;
  const a = neg ? -n : n;
  const twice = 2n * (a % x.q);
  if (twice === x.q) return null;
  const r = a / x.q + (twice > x.q ? 1n : 0n);
  return neg ? -r : r;
}
/** floor(√n) by Newton's method from above (exact for any size). */
const isqrt = (n: bigint) => {
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2)); // ≥ √n
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
};
const SCALE = 10n ** 24n;
/** a + sign·t·√Q rounded to 3 places (a, Q in dinars), or null when within 10^-18 of a rounding boundary. */
function roundWithRoot(a: Q, sign: 1n | -1n, tMilli: bigint, rad: Q, floorAtZero: boolean): bigint | null {
  const root = isqrt((rad.p * SCALE * SCALE) / rad.q); // √rad · 10^24, floored
  const v = (a.p * SCALE) / a.q + (sign * tMilli * root) / 1000n; // value · 10^24 (± a few units)
  const val = floorAtZero && v < 0n ? 0n : v;
  const neg = val < 0n;
  const mag = neg ? -val : val;
  const unit = SCALE / 1000n;
  const rem = mag % unit;
  const dist = rem > unit / 2n ? rem - unit / 2n : unit / 2n - rem;
  if (mag !== 0n && dist < 10n ** 6n) return null;
  const r = mag / unit + (rem * 2n >= unit ? 1n : 0n);
  return neg ? -r : r;
}

const T95 = [12706, 4303, 3182, 2776, 2571, 2447, 2365, 2306, 2262, 2228, 2201, 2179, 2160, 2145, 2131, 2120, 2110, 2101, 2093, 2086,
  2080, 2074, 2069, 2064, 2060, 2056, 2052, 2048, 2045, 2042].map(BigInt);
const dayOf = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

type Pt = { day: number; y: bigint }; // y in thousandths
type Fit =
  | { ok: false; reason: string }
  | { ok: true; E: Q; Esafe: Q; rad: Q; t: bigint; last: bigint; n: number };

/** The oracle's forecastAt: exact line, exact expected, the formula's range kept as (t, radicand). */
function fit(points: readonly Pt[], target: number, method: ForecastMethod): Fit {
  const pts = [...points].sort((a, b) => a.day - b.day);
  const n = pts.length;
  if (n < FORECAST_MIN_POINTS) return { ok: false, reason: 'too_few_points' };
  const first = pts[0]!.day;
  const lastPt = pts[n - 1]!;
  const span = lastPt.day - first;
  if (span < FORECAST_MIN_SPAN_DAYS) return { ok: false, reason: 'too_short_span' };
  if (target < first) return { ok: false, reason: 'target_before_data' };
  if (target - lastPt.day > span) return { ok: false, reason: 'too_far_ahead' };
  const N = BigInt(n);
  let Sx = 0n, Sy = 0n, Sxx = 0n, Sxy = 0n, Syy = 0n;
  for (const p of pts) {
    const x = BigInt(p.day - first);
    Sx += x; Sy += p.y; Sxx += x * x; Sxy += x * p.y; Syy += p.y * p.y;
  }
  const Dn = N * Sxx - Sx * Sx; // n² × variance of x
  const B = N * Sxy - Sx * Sy; // slope = B / Dn (thousandths per day)
  const x0 = BigInt(target - first);
  const Eth = method === 'line'
    ? fr(Sy * Dn + B * (N * x0 - Sx), N * Dn)
    : fr(lastPt.y * Dn + B * BigInt(target - lastPt.day), Dn);
  const sse = fr((N * Syy - Sy * Sy) * Dn - B * B, N * Dn); // in thousandths²
  const lever = add(fr(N + 1n, N), fr((N * x0 - Sx) ** 2n, N * Dn));
  const radTh = mul(div(sse, fr(N - 2n)), lever);
  const E = div(Eth, fr(1000n));
  return { ok: true, E, Esafe: max(E, ZERO), rad: div(radTh, fr(1_000_000n)), t: T95[Math.min(n - 2, 30) - 1]!, last: lastPt.y, n };
}
const pctText = (h: bigint | null) => (h === null ? null : `${h < 0n ? '-' : ''}${(h < 0n ? -h : h) / 100n}.${((h < 0n ? -h : h) % 100n).toString().padStart(2, '0')}`);
/** The change in percent, 2 places, as decimal.js prints it: a negative change that rounds to zero keeps its sign ("-0.00"). Harmless:
 *  the dollar card says «ثابت» below 0.5% (DollarOutlookCard), so the sign never reaches the owner. */
const pct2 = (from: Q, to: Q): string | null => {
  const x = mul(div(sub(to, from), from), fr(100n));
  const h = roundQ(x, 2);
  if (h === null) return null;
  return (x.p < 0n && h === 0n ? '-' : '') + pctText(h);
};

const N_CASES = 300;
let skipped = 0;

describe('forecastAt against the oracle', () => {
  it(`gives the same expected value, range, changes and refusals for ${N_CASES * 4} generated series and targets`, () => {
    const r = rng(2026_12_11);
    let forecasts = 0;
    for (let i = 0; i < N_CASES; i++) {
      const n = 3 + Math.floor(r() * 50);
      const step = 1 + Math.floor(r() * 9);
      let y = 5000 + Math.floor(r() * 6000);
      const days = new Set<number>();
      const pts: Pt[] = [];
      let d = Math.floor(r() * 200);
      for (let k = 0; k < n; k++) {
        d += step + Math.floor(r() * 4);
        if (days.has(d)) continue;
        days.add(d);
        y = Math.max(1, y + Math.floor((r() - 0.45) * 400));
        pts.push({ day: d, y: BigInt(y) });
      }
      const values: DatedValue[] = pts.map((p) => ({ date: iso(p.day), value: show(p.y) })).reverse(); // order must not matter
      const lo = pts[0]!.day;
      const hi = pts[pts.length - 1]!.day;
      for (let k = 0; k < 4; k++) {
        const target = lo - 20 + Math.floor(r() * ((hi - lo) * 2 + 60));
        const method: ForecastMethod = r() < 0.5 ? 'line' : 'last_trend';
        const got = forecastAt(values, iso(target), method);
        const want = fit(pts.map((p) => ({ day: dayOf(iso(p.day)), y: p.y })), dayOf(iso(target)), method);
        if (!want.ok) {
          expect(got).toEqual({ ok: false, reason: want.reason, points: pts.length });
          continue;
        }
        if (!got.ok) throw new Error(`case ${i}: oracle forecasts, domain says ${got.reason}`);
        forecasts++;
        const e = roundQ(want.Esafe, 3);
        if (e === null) skipped++;
        else expect(milli(got.expected.toFixed(3)), `case ${i}.${k} expected`).toBe(e);
        expect(milli(got.last.toFixed(3))).toBe(want.last);
        const low = roundWithRoot(want.E, -1n, want.t, want.rad, true);
        const high = roundWithRoot(want.E, 1n, want.t, want.rad, false);
        if (low === null || high === null) skipped++;
        else {
          expect(milli(got.low.toFixed(3)), `case ${i}.${k} low`).toBe(low);
          expect(milli(got.high.toFixed(3)), `case ${i}.${k} high`).toBe(high);
        }
        const change = pct2(fr(want.last, 1000n), want.Esafe);
        if (change === null) skipped++;
        else expect(got.changePct).toBe(change);
        expect([got.points, got.fromDate, got.toDate]).toEqual([pts.length, iso(lo), iso(hi)]);
      }
    }
    expect(forecasts).toBeGreaterThan(N_CASES); // most targets are forecast, not refused
    expect(skipped).toBeLessThan(5);
  });
});

const TIE = new Error('an exact rounding tie inside a backtest');

/** The oracle's forecastSeries: backtest every window and method, keep the smallest mean error, range from past mistakes. */
function oracleSeries(pts: readonly Pt[], target: number) {
  const all = [...pts].sort((a, b) => a.day - b.day);
  const plain = fit(all, target, 'line');
  if (!plain.ok) return { ok: false as const, reason: plain.reason };
  const latest = all[all.length - 1]!.day;
  const horizon = Math.max(1, target - latest);
  const window = (until: number, w: number | null) => all.filter((p) => p.day <= until && (w === null || p.day >= until - w));
  const trials = (w: number | null, m: ForecastMethod) => {
    const out: { rel: Q; abs: Q; inside: boolean | null }[] = [];
    for (const actual of all) {
      const f = fit(window(actual.day - horizon, w), actual.day, m);
      if (!f.ok) continue;
      const em = roundQ(f.Esafe, 3);
      if (em === null) throw TIE;
      const E = fr(em, 1000n);
      const yq = fr(actual.y, 1000n);
      if (actual.y === 0n || em === 0n) continue;
      const lo = roundWithRoot(f.E, -1n, f.t, f.rad, true);
      const hi = roundWithRoot(f.E, 1n, f.t, f.rad, false);
      const inside = lo === null || hi === null ? null : actual.y >= lo && actual.y <= hi;
      const d = sub(yq, E);
      out.push({ rel: div(d, E), abs: mul(div(d.p < 0n ? fr(-d.p, d.q) : d, yq), fr(100n)), inside });
    }
    return out;
  };
  const mean = (ts: { abs: Q }[]) => div(ts.reduce((s, t) => add(s, t.abs), ZERO), fr(BigInt(ts.length)));
  let best: { w: number | null; m: ForecastMethod; f: Extract<Fit, { ok: true }>; ts: ReturnType<typeof trials> } | null = null;
  for (const w of [null, 365, 180]) {
    for (const m of ['line', 'last_trend'] as const) {
      const f = fit(window(latest, w), target, m);
      if (!f.ok) continue;
      const ts = trials(w, m);
      if (ts.length < 10) continue;
      if (best === null || cmp(mean(ts), mean(best.ts)) < 0) best = { w, m, f, ts };
    }
  }
  if (best === null) {
    const ts = trials(null, 'line');
    return { ok: true as const, kind: 'formula' as const, plain, horizon, ts, mean: ts.length ? mean(ts) : null };
  }
  const sorted = best.ts.map((t) => t.rel).sort(cmp);
  const m = sorted.length;
  const tail = Math.floor((m * 5) / 100); // (1 − 0.9) / 2 × m, floored
  const lo = sorted[Math.min(m - 1, tail)]!;
  const hi = sorted[Math.max(0, m - 1 - tail)]!;
  const inside = best.ts.filter((t) => cmp(t.rel, lo) >= 0 && cmp(t.rel, hi) <= 0).length;
  const em = roundQ(best.f.Esafe, 3)!;
  const E = fr(em, 1000n);
  const low = max(min(mul(E, add(fr(1n), lo)), E), ZERO);
  const high = max(mul(E, add(fr(1n), hi)), E);
  return { ok: true as const, kind: 'past' as const, best, horizon, E, low, high, inside, m, mean: mean(best.ts) };
}

describe('forecastSeries against the oracle', () => {
  it('picks the same window and method, and gives the same range from past mistakes, for 60 generated series', () => {
    const r = rng(42);
    let past = 0;
    let formula = 0;
    let ties = 0;
    for (let i = 0; i < 60; i++) {
      // Weekly rates like the stored dollar: 20 to 90 weeks, sometimes with a jump.
      const n = 20 + Math.floor(r() * 70);
      let y = 4800 + Math.floor(r() * 2000);
      const pts: Pt[] = [];
      for (let k = 0; k < n; k++) {
        y = Math.max(1000, y + Math.floor((r() - 0.4) * 120) + (r() < 0.03 ? Math.floor((r() - 0.3) * 1500) : 0));
        pts.push({ day: 7 * k, y: BigInt(y) });
      }
      const values = pts.map((p) => ({ date: iso(p.day), value: show(p.y) }));
      const last = pts[n - 1]!.day;
      const target = last + [30, 91, 182][Math.floor(r() * 3)]!;
      const got = forecastSeries(values, iso(target));
      let want: ReturnType<typeof oracleSeries>;
      try {
        want = oracleSeries(pts, target);
      } catch (e) {
        if (e !== TIE) throw e;
        ties++;
        continue;
      }
      if (!want.ok) {
        expect(got).toMatchObject({ ok: false, reason: want.reason });
        continue;
      }
      if (!got.ok) throw new Error(`series ${i}: oracle forecasts, domain says ${got.reason}`);
      expect(got.horizonDays).toBe(want.horizon);
      if (want.kind === 'formula') {
        formula++;
        expect([got.range, got.windowDays, got.method, got.tested]).toEqual(['formula', null, 'line', want.ts.length]);
        continue;
      }
      past++;
      expect([got.range, got.windowDays, got.method], `series ${i}`).toEqual(['past_errors', want.best.w, want.best.m]);
      expect(got.tested).toBe(want.m);
      expect(milli(got.expected.toFixed(3))).toBe(roundQ(want.E, 3));
      expect(milli(got.low.toFixed(3)), `series ${i} low`).toBe(roundQ(want.low, 3));
      expect(milli(got.high.toFixed(3)), `series ${i} high`).toBe(roundQ(want.high, 3));
      expect(got.meanErrorPct).toBe(pctText(roundQ(want.mean, 2)));
      expect(got.insideRangePct).toBe(String(roundQ(fr(BigInt(want.inside) * 100n, BigInt(want.m)), 0)));
      expect(got.lowPct).toBe(pct2(fr(milli(got.last.toFixed(3)), 1000n), want.low));
      expect(got.highPct).toBe(pct2(fr(milli(got.last.toFixed(3)), 1000n), want.high));
    }
    expect(past).toBeGreaterThan(30); // the range from past mistakes is what the screen usually shows
    expect(formula + past).toBeGreaterThan(50);
    expect(ties).toBeLessThan(5);
  }, 120_000);
});
