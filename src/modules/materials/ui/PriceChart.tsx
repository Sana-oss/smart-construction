// FR-MAT-09: the chart of what the owner paid for one material over time (design S24.2 «تاريخ سعر …»; owner's decision
// of 8 Dec 2026, change register). Server Component: the points, their places and the change come from the materials
// domain (priceTrend); this file only draws them (rule R5). Inline SVG, no chart library.
// Designed with the ui-ux-pro-max skill («Trend Over Time»): a line chart with a marker on every price, so the reading does
// not depend on colour; a sentence above it that says the trend in words (read by screen readers too); the list under the
// chart is the data table. Fewer than 4 paid prices: the sentence and a note, no line.
// Right to left: the oldest price is at the right (the inline start), the newest at the left, like the reading order.
// Recorded prices only, no forecast: the line stops at the last price.

import { formatAmount } from '@/shared-kernel';
import type { PriceRecord } from '../domain/price';
import { MIN_CHART_POINTS, priceTrend, type PricePoint } from '../domain/price-trend';
import { priceTextAr } from './messages.ar';
import styles from './materials.module.css';

const t = priceTextAr.history.chart;

/** The drawing's own units (the SVG scales to the card's width). */
const W = 320;
const H = 140;
const PAD_X = 10;
const PAD_Y = 14;
const xOf = (p: PricePoint) => W - PAD_X - (p.xPct / 100) * (W - 2 * PAD_X);
const yOf = (p: PricePoint) => H - PAD_Y - (p.yPct / 100) * (H - 2 * PAD_Y);

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(
    new Date(`${iso}T12:00:00Z`),
  );

export function PriceChart({ prices }: { prices: readonly PriceRecord[] }) {
  const trend = priceTrend(prices);
  const { first, last, low, high } = trend;
  if (!first || !last) return null;

  const change =
    trend.direction === null
      ? null
      : trend.direction === 'flat'
        ? t.flat
        : trend.changePct === null
          ? t.changed(formatAmount(trend.change ?? '0'))
          : trend.direction === 'up'
            ? t.up(Math.abs(trend.changePct))
            : t.down(Math.abs(trend.changePct));

  const line = trend.points.map((p) => `${xOf(p)},${yOf(p)}`).join(' ');
  const area = `M ${xOf(first)},${H - PAD_Y} L ${line.replaceAll(' ', ' L ')} L ${xOf(last)},${H - PAD_Y} Z`;

  return (
    <section className={styles.priceChart} aria-labelledby="price-chart-title">
      <h2 id="price-chart-title" className={styles.priceChartTitle}>
        {t.title}
      </h2>

      {change !== null ? (
        <p className={styles.priceTrend}>
          <b className={styles.priceTrendTag}>{change}</b>{' '}
          {t.fromTo(formatAmount(first.priceLyd), formatAmount(last.priceLyd), dateAr(first.recordedOn))}
        </p>
      ) : (
        <p className={styles.priceTrend}>{t.single(formatAmount(first.priceLyd), dateAr(first.recordedOn))}</p>
      )}

      {trend.chart ? (
        <>
          <svg className={styles.pricePlot} viewBox={`0 0 ${W} ${H}`} role="presentation" aria-hidden="true" focusable="false">
            <line className={styles.priceGrid} x1={PAD_X} x2={W - PAD_X} y1={PAD_Y} y2={PAD_Y} />
            <line className={styles.priceGrid} x1={PAD_X} x2={W - PAD_X} y1={H - PAD_Y} y2={H - PAD_Y} />
            <path className={styles.priceArea} d={area} />
            <polyline className={styles.priceLine} points={line} />
            {trend.points.map((p) => (
              <circle key={p.recordedOn} className={p === last ? styles.priceLast : styles.pricePoint} cx={xOf(p)} cy={yOf(p)} r={p === last ? 5 : 3.5} />
            ))}
          </svg>
          {/* The time axis: the first date at the right (the oldest), the latest at the left. */}
          <p className={styles.priceAxis} aria-hidden="true">
            <span>{dateAr(first.recordedOn)}</span>
            <span>{dateAr(last.recordedOn)}</span>
          </p>
          <p className={styles.priceRange}>{t.range(formatAmount(low ?? '0'), formatAmount(high ?? '0'))}</p>
        </>
      ) : (
        <p className={styles.priceRange}>{t.needMore(MIN_CHART_POINTS, trend.points.length)}</p>
      )}

      <p className={styles.priceRange}>{t.paidOnly}</p>
    </section>
  );
}
