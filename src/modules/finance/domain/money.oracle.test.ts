import { describe, expect, it } from 'vitest';
import { money } from '@/shared-kernel';
import { balancePath } from './balance-path';
import { budgetPlan, DEVIATION_PCT, phaseUse, sumByPhase } from './allocation';
import { budgetSummary, spentShareOfBudget, totalSpent } from './budget';
import { CASHFLOW_HORIZON_DAYS, cashflowOutlook, currentLiquidity, type Movement } from './cashflow';
import { contractsStillToPay, contractSummary } from './contracts';
import { toLyd } from './currency';
import { contingencyUse } from './extras';
import { monthlySpending } from './monthly-spending';
import { paidAmount } from './payments';

// An independent check of finance's money math (FR-FIN-01..11, FR-DEC-01). The oracle recomputes every figure in whole
// thousandths of a dinar (BigInt), without Decimal and without the domain's helpers, and compares thousands of seeded
// generated cases with the domain. Half-up rounding is written out by hand.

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
/** n / d rounded half-up (away from zero on a tie), for d > 0. */
const divHalfUp = (n: bigint, d: bigint) => (n >= 0n ? (2n * n + d) / (2n * d) : -((2n * -n + d) / (2n * d)));
/** floor(n / d) for d > 0. */
const floorDiv = (n: bigint, d: bigint) => (n >= 0n ? n / d : -((-n + d - 1n) / d));
const sum = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);

const N = 3000;
let r = rng(1);
const int = (max: number) => Math.floor(r() * max);
/** An amount in thousandths: 0 … ~5,000,000 LYD, often round. */
const amount = (max = 5_000_000_000) => {
  const v = BigInt(int(max));
  const k = r();
  return k < 0.3 ? (v / 1_000_000n) * 1_000_000n : k < 0.5 ? (v / 1000n) * 1000n : v;
};
const day0 = Date.UTC(2026, 0, 1);
const iso = (offset: number) => new Date(day0 + offset * 86_400_000).toISOString().slice(0, 10);
const dayOf = (s: string) => Math.round((Date.parse(`${s}T00:00:00Z`) - day0) / 86_400_000);

describe('budget (FR-FIN-01, FR-FIN-02) against the oracle', () => {
  it(`budgetSummary, totalSpent and spentShareOfBudget agree for ${N} cases`, () => {
    r = rng(101);
    for (let i = 0; i < N; i++) {
      const total = amount();
      const spent = amount();
      const before = amount();
      const pctHundredths = BigInt(int(10001)); // 0.00 … 100.00 %
      const pct = `${pctHundredths / 100n}.${(pctHundredths % 100n).toString().padStart(2, '0')}`;
      const s = budgetSummary(show(total), show(spent), pct);
      expect([ms(s.remaining), ms(s.contingency), s.overBudget]).toEqual([total - spent, divHalfUp(total * pctHundredths, 10000n), total - spent < 0n]);
      expect(ms(totalSpent(show(before), show(spent)))).toBe(before + spent);
      const share = spentShareOfBudget(show(total), show(spent));
      expect(share).toBe(total === 0n ? null : Number(floorDiv(spent * 100n, total)));
    }
  });

  it(`phaseUse, sumByPhase and budgetPlan agree for ${N} cases (FR-FIN-11: over = spent > allocated × (1 + ${DEVIATION_PCT}%))`, () => {
    r = rng(102);
    const dev = BigInt(DEVIATION_PCT);
    for (let i = 0; i < N; i++) {
      const phases = Array.from({ length: 1 + int(6) }, (_, k) => ({ id: `p${k}` }));
      const allocations = new Map<string, ReturnType<typeof money3>>();
      const alloc = new Map<string, bigint>();
      for (const p of phases) if (r() < 0.8) {
        const a = amount();
        alloc.set(p.id, a);
        allocations.set(p.id, money3(a));
      }
      const expenses = Array.from({ length: int(15) }, () => ({ phaseId: r() < 0.15 ? null : phases[int(phases.length)].id, amountLyd: show(amount(50_000_000)) }));
      const byPhase = sumByPhase(expenses);
      const want = new Map<string | null, bigint>();
      for (const e of expenses) want.set(e.phaseId, (want.get(e.phaseId) ?? 0n) + ms({ toFixed: () => e.amountLyd }));
      expect([...byPhase.entries()].map(([k, v]) => [k, ms(v)]).sort()).toEqual([...want.entries()].sort());

      const total = amount();
      const contingency = amount(500_000_000);
      const plan = budgetPlan({ phases, allocations, spentByPhase: byPhase, total: show(total), contingency: show(contingency) });
      const allocatedTotal = sum([...alloc.values()]);
      expect([ms(plan.allocatedTotal), ms(plan.forPhases), plan.overAllocated, ms(plan.unassigned)]).toEqual([
        allocatedTotal,
        total - contingency,
        allocatedTotal > total - contingency,
        want.get(null) ?? 0n,
      ]);
      let over = 0;
      plan.rows.forEach((row) => {
        const a = alloc.get(row.phaseId) ?? null;
        const s = want.get(row.phaseId) ?? 0n;
        const wantRow = a === null || a <= 0n ? { usedPct: null, over: false } : { usedPct: Number(floorDiv(s * 100n, a)), over: s * 100n > a * (100n + dev) };
        if (wantRow.over) over++;
        expect([ms(row.spent), row.usedPct, row.over]).toEqual([s, wantRow.usedPct, wantRow.over]);
        expect(phaseUse(row.allocated, row.spent)).toEqual(wantRow);
      });
      expect(plan.overPhases).toBe(over);
    }
  });
});

/** Money from thousandths, through the domain's own type (only to feed budgetPlan's allocations map). */
const money3 = (m: bigint) => money(show(m));

describe('cash outlook (FR-DEC-01 timing rule, FR-FIN-06/07) against a day-by-day oracle', () => {
  it(`currentLiquidity, cashflowOutlook and balancePath agree for ${N} cases`, () => {
    r = rng(103);
    for (let i = 0; i < N; i++) {
      const today = 100 + int(200);
      const asOf = today - int(60);
      const available = amount(500_000_000);
      const expenses = Array.from({ length: int(10) }, () => ({ amountLyd: show(amount(50_000_000)), paidOn: iso(asOf - 10 + int(80)) }));
      const liq = currentLiquidity(show(available), iso(asOf), expenses);
      const spentSince = sum(expenses.filter((e) => dayOf(e.paidOn) >= asOf).map((e) => ms({ toFixed: () => e.amountLyd })));
      expect(ms(liq!.amount)).toBe(available - spentSince);

      const start = ms(liq!.amount);
      const movements: Movement[] = Array.from({ length: int(12) }, () => ({
        kind: r() < 0.5 ? 'income' : 'obligation',
        amountLyd: show(amount(100_000_000)),
        date: iso(today - 15 + int(60)), // overdue, in the window, and after it
      }));
      const out = cashflowOutlook(show(start), movements, iso(today));

      // The oracle: walk the 31 days (today … today + 30); an overdue movement counts today; on each day, obligations first.
      const until = today + CASHFLOW_HORIZON_DAYS;
      let balance = start;
      let shortfall: { from: number; lowest: bigint } | null = balance < 0n ? { from: today, lowest: balance } : null;
      let low = { balance, day: today };
      let income = 0n;
      let obligations = 0n;
      for (let d = today; d <= until; d++) {
        for (const kind of ['obligation', 'income'] as const) {
          for (const m of movements) {
            const md = Math.max(dayOf(m.date), today);
            if (m.kind !== kind || md !== d) continue;
            const a = ms({ toFixed: () => String(m.amountLyd) });
            if (kind === 'income') {
              balance += a;
              income += a;
            } else {
              balance -= a;
              obligations += a;
            }
            if (balance < 0n) {
              if (!shortfall) shortfall = { from: d, lowest: balance };
              else if (balance < shortfall.lowest) shortfall.lowest = balance;
            }
            if (balance < low.balance) low = { balance, day: d };
          }
        }
      }
      expect([ms(out.income), ms(out.obligations), ms(out.balanceAtEnd), out.until]).toEqual([income, obligations, balance, iso(until)]);
      expect(out.overdueObligations).toBe(movements.filter((m) => m.kind === 'obligation' && dayOf(m.date) < today).length);
      expect(out.shortfall && { from: out.shortfall.from, lowest: ms(out.shortfall.lowest) }).toEqual(shortfall && { from: iso(shortfall.from), lowest: shortfall.lowest });

      // The chart draws the same walk: its last step and its lowest point are the outlook's.
      const path = balancePath(show(start), movements, iso(today));
      const last = path.steps.length ? ms(path.steps[path.steps.length - 1].balance) : start;
      expect(last).toBe(balance);
      expect([ms(path.low.balance), path.low.day]).toEqual([low.balance, iso(low.day)]);
      for (const s of path.steps) {
        expect(s.xPct).toBeGreaterThanOrEqual(0);
        expect(s.xPct).toBeLessThanOrEqual(100);
        expect(s.yPct).toBeGreaterThanOrEqual(0);
        expect(s.yPct).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('contracts and payments (FR-FIN-08, FR-FIN-09) against the oracle', () => {
  it(`paidAmount, contractSummary and contractsStillToPay agree for ${N} cases`, () => {
    r = rng(104);
    for (let i = 0; i < N; i++) {
      const contracts = Array.from({ length: 1 + int(3) }, (_, k) => ({ id: `c${k}`, valueLyd: show(amount()) }));
      const payments = Array.from({ length: int(8) }, () => {
        const amt = amount(1_000_000_000);
        const retained = r() < 0.5 ? 0n : (amt * BigInt(int(101))) / 100n;
        const paid = r() < 0.6;
        return {
          contractId: contracts[int(contracts.length)].id,
          amountLyd: show(amt),
          retainedLyd: show(retained),
          phaseId: r() < 0.3 ? null : `p${int(3)}`,
          paidOn: paid ? '2026-11-01' : null,
          releasedOn: paid && r() < 0.4 ? '2026-12-01' : null,
          amt,
          retained,
          paid,
        };
      });
      const want: { phaseId: string | null; amount: bigint }[] = [];
      for (const c of contracts) {
        const own = payments.filter((p) => p.contractId === c.id);
        const value = ms({ toFixed: () => c.valueLyd });
        const paidOf = (p: (typeof own)[number]) => (!p.paid ? 0n : p.releasedOn === null ? p.amt - p.retained : p.amt);
        for (const p of own) expect(ms(paidAmount(p))).toBe(paidOf(p));
        const scheduled = sum(own.map((p) => p.amt));
        const paid = sum(own.map(paidOf));
        const s = contractSummary({ value: c.valueLyd, payments: own });
        expect([ms(s.scheduled), ms(s.unscheduled), ms(s.overScheduled), ms(s.paid), ms(s.remaining), ms(s.retained), s.scheduleExceedsValue]).toEqual([
          scheduled,
          value > scheduled ? value - scheduled : 0n,
          scheduled > value ? scheduled - value : 0n,
          paid,
          value - paid,
          sum(own.filter((p) => p.releasedOn === null).map((p) => p.retained)),
          scheduled > value,
        ]);
        for (const p of own) {
          if (!p.paid) want.push({ phaseId: p.phaseId, amount: p.amt });
          else if (p.releasedOn === null && p.retained > 0n) want.push({ phaseId: p.phaseId, amount: p.retained });
        }
        if (value > scheduled) want.push({ phaseId: null, amount: value - scheduled });
      }
      const got = contractsStillToPay(contracts, payments).map((x) => ({ phaseId: x.phaseId, amount: ms(x.amountLyd) }));
      expect(got).toEqual(want);
    }
  });

  it(`contingencyUse agrees for ${N} cases (FR-FIN-10: approved works come out of the contingency first)`, () => {
    r = rng(105);
    const statuses = ['proposed', 'approved', 'rejected'] as const;
    for (let i = 0; i < N; i++) {
      const total = amount();
      const contingency = amount(500_000_000);
      const extras = Array.from({ length: int(8) }, () => ({ status: statuses[int(3)], cost: amount(200_000_000) }));
      const u = contingencyUse({ total: show(total), contingency: show(contingency), extras: extras.map((e) => ({ status: e.status, costLyd: show(e.cost) })) });
      const approved = sum(extras.filter((e) => e.status === 'approved').map((e) => e.cost));
      const proposed = sum(extras.filter((e) => e.status === 'proposed').map((e) => e.cost));
      const beyond = approved > contingency ? approved - contingency : 0n;
      expect([ms(u.approved), ms(u.proposed), ms(u.contingencyLeft), ms(u.beyondContingency), u.usedUp, ms(u.expectedTotal)]).toEqual([
        approved,
        proposed,
        contingency > approved ? contingency - approved : 0n,
        beyond,
        approved > 0n && approved >= contingency,
        total + beyond,
      ]);
    }
  });
});

describe('foreign currency and the monthly chart against the oracle', () => {
  it(`toLyd rounds original × rate half-up to the dirham for ${N} cases (FR-FIN-04)`, () => {
    r = rng(106);
    for (let i = 0; i < N; i++) {
      const original = amount(100_000_000);
      const rate = 1n + BigInt(int(200_000_000)); // ten-thousandths: 0.0001 … 20,000.0000
      const rateText = `${rate / 10000n}.${(rate % 10000n).toString().padStart(4, '0')}`;
      // thousandths × ten-thousandths = 10^-7; back to thousandths: ÷ 10^4, half-up.
      expect(ms(toLyd(show(original), rateText))).toBe(divHalfUp(original * rate, 10000n));
    }
  });

  it(`monthlySpending sums each month, averages the finished ones and scales the columns for ${N} cases (FR-FIN-05)`, () => {
    r = rng(107);
    for (let i = 0; i < N; i++) {
      const today = 200 + int(500);
      const t = new Date(day0 + today * 86_400_000);
      const keyOf = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;
      const months = Array.from({ length: 6 }, (_, k) => {
        const d = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 5 + k, 1));
        return keyOf(d.getUTCFullYear(), d.getUTCMonth());
      });
      const expenses = Array.from({ length: int(20) }, () => ({ paidOn: iso(today - 220 + int(230)), amountLyd: show(amount(50_000_000)) }));
      const got = monthlySpending(expenses, iso(today));
      const totals = months.map((m) => sum(expenses.filter((e) => e.paidOn.slice(0, 7) === m).map((e) => ms({ toFixed: () => e.amountLyd }))));
      const highest = totals.reduce((a, b) => (b > a ? b : a), 0n);
      expect(got.columns.map((c) => c.month)).toEqual(months);
      got.columns.forEach((c, k) => {
        expect(ms(c.total)).toBe(totals[k]);
        // thousandths of a dinar -> thousands of dinars at one decimal: ÷ 10^5, half-up, shown as tenths.
        const tenths = divHalfUp(totals[k], 100_000n);
        expect(c.thousands).toBe(tenths % 10n === 0n ? `${tenths / 10n}` : `${tenths / 10n}.${tenths % 10n}`);
        expect(c.heightPct).toBe(highest === 0n ? 0 : Number(divHalfUp(totals[k] * 1000n, highest)) / 10);
      });
      const finished = totals.slice(0, -1);
      const start = finished.findIndex((x) => x > 0n);
      const counted = start === -1 ? [] : finished.slice(start);
      expect(ms(got.thisMonth)).toBe(totals[5]);
      expect(got.averageMonths).toBe(counted.length);
      expect(got.average === null ? null : ms(got.average)).toBe(counted.length === 0 ? null : divHalfUp(sum(counted), BigInt(counted.length)));
      expect(got.any).toBe(highest > 0n);
    }
  });
});

describe('the exact boundaries random cases rarely hit', () => {
  it('FR-FIN-11: spent exactly at allocated × 1.10 is not over; one dirham more is', () => {
    expect(phaseUse(money('100000'), money('110000'))).toEqual({ usedPct: 110, over: false });
    expect(phaseUse(money('100000'), money('110000.001'))).toEqual({ usedPct: 110, over: true });
    expect(phaseUse(money('0'), money('5'))).toEqual({ usedPct: null, over: false });
  });

  it('FR-FIN-11: approved works exactly equal to the contingency use it up', () => {
    const at = contingencyUse({ total: '500000', contingency: '25000', extras: [{ status: 'approved', costLyd: '25000' }] });
    expect([at.usedUp, at.contingencyLeft.toFixed(3), at.beyondContingency.toFixed(3), at.expectedTotal.toFixed(3)]).toEqual([true, '0.000', '0.000', '500000.000']);
    const under = contingencyUse({ total: '500000', contingency: '25000', extras: [{ status: 'approved', costLyd: '24999.999' }] });
    expect([under.usedUp, under.contingencyLeft.toFixed(3)]).toEqual([false, '0.001']);
    // No approved work: not «used up», even with a contingency of zero.
    expect(contingencyUse({ total: '1', contingency: '0', extras: [] }).usedUp).toBe(false);
  });

  it('spent share: 99.99% shows 99, not 100 (rounded down)', () => {
    expect(spentShareOfBudget('100000', '99990')).toBe(99);
    expect(spentShareOfBudget('100000', '100000')).toBe(100);
    expect(spentShareOfBudget('0', '1')).toBeNull();
  });
});
