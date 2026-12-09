import { describe, expect, it } from 'vitest';
import { itemProgress, purchaseWouldExceed } from './quantities';
import { quantityBar, quantitySummary } from './quantity-chart';
import { stockCountResult } from './stock-count';

// An independent check of the quantity math (FR-MAT-02, FR-MAT-03, FR-MAT-07, the S10 bar). The oracle works in whole
// thousandths of a unit (BigInt), without Decimal and without the domain's helpers, over thousands of seeded cases.

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const show = (milli: bigint) => `${milli / 1000n}.${(milli % 1000n).toString().padStart(3, '0')}`;
const ms = (d: { toFixed(n: number): string }) => {
  const [i, f] = d.toFixed(3).split('.');
  return BigInt(i) * 1000n + BigInt(f);
};
const divHalfUp = (n: bigint, d: bigint) => (2n * n + d) / (2n * d);
const sum = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);
const max0 = (a: bigint) => (a < 0n ? 0n : a);

const N = 5000;

describe('quantities against the oracle', () => {
  it(`itemProgress, purchaseWouldExceed, quantityBar and stockCountResult agree for ${N} cases`, () => {
    const r = rng(2027);
    const qty = (max: number) => {
      const v = BigInt(Math.floor(r() * max));
      return r() < 0.4 ? (v / 1000n) * 1000n : v; // whole units often
    };
    const rows = [];
    for (let i = 0; i < N; i++) {
      const planned = 1n + qty(500_000); // up to 500 units
      const wasteH = BigInt(Math.floor(r() * 3001)); // hundredths of a percent: 0.00 … 30.00 %
      const waste = `${wasteH / 100n}.${(wasteH % 100n).toString().padStart(2, '0')}`;
      const buys = Array.from({ length: Math.floor(r() * 6) }, () => qty(200_000));
      const p = itemProgress(show(planned), waste, buys.map(show));
      rows.push(p);

      const purchased = sum(buys);
      const allowed = divHalfUp(planned * (10000n + wasteH), 10000n);
      const over = purchased - allowed;
      expect([ms(p.purchasedQty), ms(p.allowedQty), ms(p.remainingQty), p.isOver, ms(p.overBy)]).toEqual([
        purchased,
        allowed,
        max0(planned - purchased),
        over > 0n,
        max0(over),
      ]);

      const next = qty(100_000);
      const w = purchaseWouldExceed(p, show(next));
      expect([ms(w.afterQty), w.exceeds, ms(w.overBy)]).toEqual([purchased + next, purchased + next > allowed, max0(purchased + next - allowed)]);

      // The S10 bar: one scale = max(allowed, purchased); within = min(purchased, allowed); half-up to one decimal.
      const bar = quantityBar(p);
      const scale = allowed > purchased ? allowed : purchased;
      const within = purchased < allowed ? purchased : allowed;
      const pct = (part: bigint) => (scale <= 0n ? 0 : Number(divHalfUp(part * 1000n, scale)) / 10);
      const state = over > 0n ? 'over' : purchased <= 0n ? 'none' : purchased < planned ? 'partial' : 'done';
      expect(bar).toEqual({ state, boughtPct: pct(within), overPct: over > 0n ? pct(over) : 0 });

      // FR-MAT-07: a count on site.
      const counted = qty(300_000);
      const c = stockCountResult(p, show(counted));
      const consumed = max0(purchased - counted);
      expect([ms(c.consumedQty), c.countAbovePurchases, c.isOverAllowance, ms(c.overBy), ms(c.surplusQty)]).toEqual([
        consumed,
        counted > purchased,
        consumed > allowed,
        max0(consumed - allowed),
        counted,
      ]);
    }
    expect(quantitySummary(rows)).toEqual({ total: N, toBuy: rows.filter((p) => ms(p.remainingQty) > 0n).length });
  });

  it("matches FR-MAT-03's own example: 5 planned + 10% waste allows 5.5; 5.8 warns, 5.4 does not", () => {
    expect(itemProgress('5', '10', ['5.8'])).toMatchObject({ isOver: true });
    expect(itemProgress('5', '10', ['5.8']).overBy.toFixed(3)).toBe('0.300');
    expect(itemProgress('5', '10', ['5.4']).isOver).toBe(false);
    expect(itemProgress('5', '10', ['5.5']).isOver).toBe(false); // exactly the allowance: no warning
  });
});
