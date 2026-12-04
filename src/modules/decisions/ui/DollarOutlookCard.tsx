// The dollar's market rate and its forecast on the continue-or-pause screen (FR-FIN-14, FR-DEC-06; decisions D12, D13, q21–q23).
// Server Component that only displays: every number comes from finance's dollarOutlook (rule R5). Shown only to members who see the
// project's money (D11) and only while the 'forecast' flag is on (R6); the page decides both.

import type { DollarOutlook } from '@/modules/finance';
import { decisionTextAr } from './messages.ar';
import styles from './decisions.module.css';

const t = decisionTextAr.dollar;
const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(
    new Date(`${iso}T12:00:00Z`),
  );
/** Digits left to right inside Arabic text. */
const Num = ({ value }: { value: string }) => <bdi dir="ltr">{value}</bdi>;

function change(pct: string) {
  const n = Number(pct);
  if (Math.abs(n) < 0.5) return t.flat;
  return n > 0 ? t.up(pct) : t.down(pct.replace('-', ''));
}

export function DollarOutlookCard({ outlook }: { outlook: DollarOutlook }) {
  const { latest } = outlook;
  return (
    <section className={styles.list} aria-labelledby="dollar-title">
      <div className={styles.listRow}>
        <span className={styles.rowText}>
          <strong id="dollar-title">{t.title}</strong>
          {latest && <small>{t.today(dateAr(latest.date))}</small>}
          <small>{t.source}</small>
        </span>
        {latest && (
          <span className={styles.rowValue}>
            <Num value={latest.rate} /> {decisionTextAr.lyd}
          </span>
        )}
      </div>
      {latest?.stale && (
        <p role="status" className={styles.listRow}>
          {t.stale(latest.ageDays)}
        </p>
      )}
      <ul aria-label={t.forecasts}>
        {outlook.horizons.map((h) => (
          <li key={h.months} className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>
                {t.after(h.months)} {t.on(dateAr(h.target))}
              </strong>
              {h.ok ? (
                <>
                  <small>
                    {t.range} <Num value={h.low} /> {t.and} <Num value={h.high} /> {decisionTextAr.lyd}
                  </small>
                  <small>
                    {h.range === 'past_errors' && h.insideRangePct !== null
                      ? t.pastInside(Math.round(Number(h.insideRangePct) / 10))
                      : t.formulaRange}
                    {h.meanErrorPct !== null && <> · {t.pastError(h.meanErrorPct)}</>}
                  </small>
                  <small>
                    {t.method[h.method]} · {t.window(h.windowDays)}
                  </small>
                </>
              ) : (
                <small>{t.notEnough}</small>
              )}
            </span>
            {h.ok && (
              <span className={styles.rowValue}>
                <Num value={h.expected} /> {decisionTextAr.lyd}
                <small>{change(h.changePct)}</small>
              </span>
            )}
          </li>
        ))}
      </ul>
      {outlook.fromDate && <p className={styles.listRow}>{t.basis(outlook.points, dateAr(outlook.fromDate))}</p>}
    </section>
  );
}
