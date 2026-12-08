// The «رصيدك خلال 30 يومًا» chart of S16.1 «الالتزامات والدخل» (FR-FIN-06, FR-FIN-07, the timing rule of FR-DEC-01;
// owner's decision of 8 Dec 2026, change register). Server Component: every point comes from the finance domain
// (balancePath, the same walk as cashflowOutlook); this file only draws it (rule R5). Inline SVG, no chart library.
// Designed with the ui-ux-pro-max skill: a STEP line, because the balance does not drift between two dates, it jumps on
// the day of each movement; a zero line always in view; what falls below it striped AND named in words («عجز»), so the
// warning does not rely on colour. Obligations are hollow markers, income filled ones (shape, not colour).
// Right to left: today at the right, the 30th day at the left, like the reading order (as the other charts).
// Screen readers hear the sentences and one line per movement; the drawing is hidden from them.

import { formatAmount } from '@/shared-kernel';
import type { BalancePath, BalanceStep } from '../domain/balance-path';
import { cashflowTextAr } from './messages.ar';
import styles from './expense.module.css';

const t = cashflowTextAr.chart;

const W = 320;
const H = 150;
const PAD_X = 10;
const PAD_Y = 12;
const x = (pct: number) => W - PAD_X - (pct / 100) * (W - 2 * PAD_X);
const y = (pct: number) => H - PAD_Y - (pct / 100) * (H - 2 * PAD_Y);

const dayMonthAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

export function BalanceChart({ path }: { path: BalancePath }) {
  const { start, steps, zeroPct, low } = path;
  const y0 = y(zeroPct);
  const line = `M ${x(0)} ${y(start.yPct)} ${steps.map((s) => `H ${x(s.xPct)} V ${y(s.yPct)}`).join(' ')} H ${x(100)}`;
  const area = `${line} V ${y0} H ${x(0)} Z`;
  const goesBelow = low.balance.lt(0);
  const isLow = (s: BalanceStep) => goesBelow && s.day === low.day && s.balance.eq(low.balance);

  return (
    <section className={styles.chart} aria-labelledby="balance-chart-title">
      <h2 id="balance-chart-title" className={styles.chartTitle}>
        {t.title}
      </h2>

      {!path.any ? (
        <p className={styles.chartNote}>{t.nothing}</p>
      ) : (
        <>
          <p className={styles.monthsSummary}>
            {low.day === path.from && !steps.some((s) => s.balance.lt(start.balance))
              ? t.lowToday(formatAmount(low.balance))
              : t.low(formatAmount(low.balance), dayMonthAr(low.day))}
          </p>

          <ul className={styles.visuallyHidden}>
            <li>{t.start(formatAmount(start.balance))}</li>
            {steps.map((s, i) => (
              <li key={i}>{t.step(dayMonthAr(s.day), s.kind, formatAmount(s.balance))}</li>
            ))}
          </ul>

          <svg className={styles.balancePlot} viewBox={`0 0 ${W} ${H}`} role="presentation" aria-hidden="true" focusable="false">
            <defs>
              <pattern id="balance-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect className={styles.balanceStripe} width="4" height="8" />
              </pattern>
              <clipPath id="balance-above">
                <rect x="0" y="0" width={W} height={y0} />
              </clipPath>
              <clipPath id="balance-below">
                <rect x="0" y={y0} width={W} height={H - y0} />
              </clipPath>
            </defs>
            <path className={styles.balanceArea} d={area} clipPath="url(#balance-above)" />
            {goesBelow && <path className={styles.balanceBelow} d={area} clipPath="url(#balance-below)" />}
            <line className={styles.balanceZero} x1={PAD_X} x2={W - PAD_X} y1={y0} y2={y0} />
            <text className={styles.balanceZeroLabel} x={PAD_X} y={y0 - 4}>
              {t.zero}
            </text>
            <path className={styles.balanceLine} d={line} />
            <circle className={styles.balanceIncome} cx={x(0)} cy={y(start.yPct)} r={3.5} />
            {steps.map((s, i) => (
              <circle
                key={i}
                className={s.kind === 'income' ? styles.balanceIncome : styles.balanceObligation}
                cx={x(s.xPct)}
                cy={y(s.yPct)}
                r={isLow(s) ? 5 : 3.5}
              />
            ))}
          </svg>

          {/* The time axis: today at the right, the last day of the window at the left. */}
          <p className={styles.balanceAxis} aria-hidden="true">
            <span>{dayMonthAr(path.from)}</span>
            <span>{dayMonthAr(path.until)}</span>
          </p>

          {goesBelow && <p className={styles.chartNote}>{t.below}</p>}
          <p className={styles.chartNote}>{t.how}</p>
        </>
      )}
    </section>
  );
}
