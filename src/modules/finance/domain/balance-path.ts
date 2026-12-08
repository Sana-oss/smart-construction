import { addMoney, money, subMoney, type Money, type MoneyInput } from '@/shared-kernel';
import { addDays, CASHFLOW_HORIZON_DAYS, movementsInWindow, type Movement, type MovementKind } from './cashflow';

// The «رصيدك خلال 30 يومًا» chart of S16.1 «الالتزامات والدخل» (FR-FIN-06, FR-FIN-07, the timing rule of FR-DEC-01;
// owner's decision of 8 Dec 2026, change register). Pure: it walks the same movements, in the same order, as
// cashflowOutlook, and places each change of the balance on the chart, so the screen only draws (rule R5).
// Not a forecast: every step is an amount and a date the owner entered; nothing is guessed between them.

export interface BalanceStep {
  /** The day the balance changes ("YYYY-MM-DD"); an overdue obligation counts on today. */
  day: string;
  kind: MovementKind;
  /** The balance after this movement. */
  balance: Money;
  /** Position on the time axis: 0 = today, 100 = the last day of the window. */
  xPct: number;
  /** Position on the money axis: 0 = the lowest of (lowest balance, 0), 100 = the highest of (highest balance, 0). */
  yPct: number;
}

export interface BalancePath {
  /** The first day (today) and the last day of the window. */
  from: string;
  until: string;
  start: { balance: Money; yPct: number };
  /** In the order they happen; several on one day stand at the same xPct (obligations first). */
  steps: BalanceStep[];
  /** Where 0 د.ل is on the money axis, so the screen can draw the zero line and shade what falls below it. */
  zeroPct: number;
  /** The lowest balance in the window and the first day it is reached (today when the balance never goes lower). */
  low: { balance: Money; day: string };
  /** False when no movement falls in the window: a flat line says nothing, the screen says so in words. */
  any: boolean;
}

const DAY_MS = 86_400_000;
const dayIndex = (from: string, day: string) => Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY_MS);
const oneDecimal = (n: Money) => n.toDecimalPlaces(1).toNumber();

/**
 * @param liquidity «السيولة الحالية» (currentLiquidity): the starting balance today.
 * @param today the date in Libya ("YYYY-MM-DD").
 */
export function balancePath(liquidity: MoneyInput, movements: readonly Movement[], today: string): BalancePath {
  const start = money(liquidity);
  let balance = start;
  const raw = movementsInWindow(movements, today).map((m) => {
    balance = m.kind === 'income' ? addMoney(balance, m.amountLyd) : subMoney(balance, m.amountLyd);
    return { day: m.day, kind: m.kind, balance };
  });

  const all = [start, ...raw.map((r) => r.balance)];
  const lo = all.reduce((a, b) => (b.lt(a) ? b : a), money('0'));
  const hi = all.reduce((a, b) => (b.gt(a) ? b : a), money('0'));
  const span = hi.minus(lo);
  const y = (b: Money) => (span.isZero() ? 50 : oneDecimal(b.minus(lo).times(100).dividedBy(span)));

  let low = { balance: start, day: today };
  for (const r of raw) if (r.balance.lt(low.balance)) low = { balance: r.balance, day: r.day };

  return {
    from: today,
    until: addDays(today, CASHFLOW_HORIZON_DAYS),
    start: { balance: start, yPct: y(start) },
    steps: raw.map((r) => ({
      ...r,
      xPct: oneDecimal(money(String(dayIndex(today, r.day))).times(100).dividedBy(CASHFLOW_HORIZON_DAYS)),
      yPct: y(r.balance),
    })),
    zeroPct: y(money('0')),
    low,
    any: raw.length > 0,
  };
}
