// Can the money finish the project? (FR-DEC-07..10; slice 3 of docs/forecast_plan.md; owner's decision of 5 Dec 2026: the dollar
// is the engine.) Server Component that only displays: every number comes from the domain's completionForecast (rule R5). Shown only
// to members who see the project's money (D11) and only while the 'forecast' flag is on (R6); the page decides both.
// «ماذا لو» is a plain GET form (?usd=): it changes nothing stored. The transfer opens the figures form prefilled; saving is the owner's.

import Link from 'next/link';
import { formatAmount, type Money } from '@/shared-kernel';
import { COMPLETION_CASES, NO_PHASE, type Completion } from '../domain/completion';
import { decisionTextAr } from './messages.ar';
import { DECISION_INPUTS_PATH, DECISION_PATH } from './routes';
import styles from './decisions.module.css';

const t = decisionTextAr.completion;
const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(
    new Date(`${iso}T12:00:00Z`),
  );
/** Digits left to right inside Arabic text. */
const Amount = ({ value }: { value: Money | string }) => <bdi dir="ltr">{formatAmount(value)}</bdi>;
const TONE_ICON = { green: '✓', amber: '!', red: '✕' } as const;

/** The transfer link (FR-DEC-09): the inputs page computes the figure again itself; the address carries no amount. */
export function completionTransferPath(dollarOverride: string | null): string {
  const q = new URLSearchParams({ from: 'completion' });
  if (dollarOverride) q.set('usd', dollarOverride);
  return `${DECISION_INPUTS_PATH}?${q.toString()}`;
}

export function CompletionCard({ result, canEdit }: { result: Completion; canEdit: boolean }) {
  if (!result.ok) {
    return (
      <section className={styles.list} aria-labelledby="completion-title">
        <div className={styles.listRow}>
          <span className={styles.rowText}>
            <strong id="completion-title">{t.title}</strong>
            <small>{result.reason === 'no_liquidity' ? t.noLiquidity : result.reason === 'no_prices' ? t.noPrices : t.nothingLeft}</small>
          </span>
        </div>
      </section>
    );
  }

  const { tone, cases, phases, coverage, dollar, partial } = result;
  const name = (p: { id: string; name: string | null }) => (p.id === NO_PHASE ? t.unassigned : (p.name ?? t.unassigned));
  const expected = cases.expected;
  const last = phases[phases.length - 1];
  const tryRates = last?.dollar && !dollar.override ? [...new Set(COMPLETION_CASES.map((c) => last.dollar![c]))] : [];

  return (
    <section className={styles.list} aria-labelledby="completion-title" data-tone={tone}>
      <div className={styles.listRow}>
        <span className={styles.rowText}>
          <strong id="completion-title">{t.title}</strong>
          <small role="status" className={styles.tone} data-tone={tone}>
            <span aria-hidden="true">{TONE_ICON[tone]}</span> {t.tone[tone]}
          </small>
          {/* With prices missing, «enough» is only for what was counted (red stays true: more cost only makes it worse). */}
          {partial && tone !== 'red' && <small>{t.partial(coverage.pricedLines, coverage.totalLines)}</small>}
          <small>
            {expected.firstShort
              ? t.shortAt(name(expected.firstShort), formatAmount(expected.firstShort.shortfall))
              : expected.lastCovered
                ? t.lastCovered(name(expected.lastCovered))
                : t.noneCovered}
          </small>
          {expected.firstShort && <small>{expected.lastCovered ? t.lastCovered(name(expected.lastCovered)) : t.noneCovered}</small>}
        </span>
      </div>

      <ul aria-label={t.cases}>
        {COMPLETION_CASES.map((c) => (
          <li key={c} className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>{t.caseName[c]}</strong>
            </span>
            <span className={styles.rowValue}>
              <Amount value={cases[c].total} /> {decisionTextAr.lyd}
            </span>
          </li>
        ))}
      </ul>

      <ul aria-label={t.phases}>
        {phases.map((p) => (
          <li key={p.id} className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>{name(p)}</strong>
              <small>
                {t.phaseLine(dateAr(p.date), p.dollar ? p.dollar.expected : null)} {p.estimatedDate && t.estimatedDay}
              </small>
              {p.moneyAvailable && (
                <small>
                  {t.cumulative(formatAmount(p.cumulative.expected), formatAmount(p.moneyAvailable))}
                </small>
              )}
            </span>
            <span className={styles.rowValue}>
              <Amount value={p.cost.expected} /> {decisionTextAr.lyd}
            </span>
          </li>
        ))}
      </ul>

      <p className={styles.listRow}>{t.assumption}</p>
      <p className={styles.listRow}>
        {t.coverage(coverage.pricedLines, coverage.totalLines)} {t.included}
      </p>
      {coverage.unpriced.length > 0 && (
        <p className={styles.listRow}>{t.unpriced(coverage.unpriced.map((u) => `${u.material} (${u.unit})`).join('، '))}</p>
      )}
      {dollar.latest === null && <p className={styles.listRow}>{t.noDollar}</p>}
      {dollar.forecastMissing && <p className={styles.listRow}>{t.forecastMissing}</p>}

      {/* FR-DEC-10 «ماذا لو»: a rate from the forecast range, or one the owner types. Nothing is saved. */}
      <div className={styles.listRow}>
        <span className={styles.rowText}>
          <strong>{t.whatIf}</strong>
          {dollar.override ? (
            <>
              <small role="status">{t.whatIfActive(dollar.override)}</small>
              <Link href={DECISION_PATH}>{t.whatIfReset}</Link>
            </>
          ) : (
            tryRates.length > 0 && (
              <small>
                {tryRates.map((r, i) => (
                  <span key={r}>
                    {i > 0 && ' · '}
                    <Link href={`${DECISION_PATH}?usd=${r}`}>
                      <bdi dir="ltr">{r}</bdi>
                    </Link>
                  </span>
                ))}
              </small>
            )
          )}
          <form method="get" action={DECISION_PATH} className={styles.inlineForm}>
            <label htmlFor="usd" className={styles.label}>
              {t.whatIfLabel}
            </label>
            <input id="usd" name="usd" type="text" inputMode="decimal" dir="ltr" autoComplete="off" className={styles.input} />
            <button type="submit" className={styles.secondary}>
              {t.whatIfTry}
            </button>
          </form>
        </span>
      </div>

      {/* FR-DEC-09: the owner sees the figure first; nothing is saved without her. */}
      {canEdit && (
        <div className={styles.listRow}>
          <span className={styles.rowText}>
            <Link href={completionTransferPath(dollar.override)} className={styles.secondary}>
              {t.transfer}
            </Link>
            <small>{t.transferHint}</small>
          </span>
        </div>
      )}
    </section>
  );
}
