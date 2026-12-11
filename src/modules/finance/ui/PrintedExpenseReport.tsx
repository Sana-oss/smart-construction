// The printed copy of the expenses report (FR-FIN-05; owner's request of 11 Dec 2026: «our logo, and a nicer, tidier printout»).
// Server Component, shown only on paper (styles.printOnly): a letterhead with the logo mark in the brand blue, a summary, the
// totals by phase, then every expense of the period. Every number comes from the finance domain (expenseReport) or as stored;
// this file only lays them out (rule R5). The screen above it is unchanged.

import { formatAmountFixed, type Money } from '@/shared-kernel';
import type { ExpenseReportView } from '../application/expense-report';
import { REPORT_TYPES, type ReportType } from '../domain/expense-report';
import { longDateAr } from './period-label';
import { expenseCountAr, expenseTextAr, expenseTypeAr, reportTextAr } from './messages.ar';
import styles from './expense.module.css';

const t = reportTextAr;
const d = reportTextAr.doc;
// All three decimals, so the amounts of a column line up on paper.
const Num = ({ value }: { value: Money | string }) => <bdi dir="ltr">{formatAmountFixed(value)}</bdi>;
const typeLabel = (type: ReportType) => (type === 'unspecified' ? t.unspecified : expenseTypeAr[type]);

interface Props {
  view: ExpenseReportView;
  projectName: string;
  periodLabel: string;
  today: string;
  nameOf: (phaseId: string | null) => string;
  /** The same notes as the screen (D5 threshold, money spent before the app). */
  notes: string[];
}

export function PrintedExpenseReport({ view, projectName, periodLabel, today, nameOf, notes }: Props) {
  const { report, lines } = view;
  const types = REPORT_TYPES.filter((type) => type !== 'unspecified' || !report.byType.unspecified.isZero());
  return (
    <article className={`${styles.printOnly} ${styles.doc}`} aria-label={d.title}>
      <header className={styles.docHead}>
        <div className={styles.docBrand}>
          <img src="/brand/logo-mark-blue.svg" alt={d.logoAlt} width={57} height={43} />
          <div>
            <strong>{d.brand}</strong>
            <small>{d.brandTagline}</small>
          </div>
        </div>
        <div className={styles.docTitle}>
          <h2>{d.title}</h2>
          <dl>
            <dt>{d.project}</dt>
            <dd>{projectName}</dd>
            <dt>{d.period}</dt>
            <dd>{periodLabel}</dd>
            <dt>{d.printedOn}</dt>
            <dd>{longDateAr(today)}</dd>
          </dl>
        </div>
      </header>

      <section className={styles.docSummary}>
        <div className={styles.docTotal}>
          <small>{d.total}</small>
          <strong>
            <Num value={report.total} /> {expenseTextAr.lyd}
          </strong>
          <small>{expenseCountAr(report.count)}</small>
        </div>
        {types.map((type) => (
          <div key={type}>
            <small>{typeLabel(type)}</small>
            <strong>
              <Num value={report.byType[type]} />
            </strong>
          </div>
        ))}
      </section>

      <h3 className={styles.docHeading}>{d.byPhase}</h3>
      <table className={styles.docTable}>
        <thead>
          <tr>
            <th scope="col">{d.phase}</th>
            <th scope="col">{d.countCol}</th>
            {report.withPlan && <th scope="col">{d.allocated}</th>}
            {report.withPlan && <th scope="col">{d.used}</th>}
            <th scope="col">{d.spent}</th>
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row) => (
            <tr key={row.phaseId ?? 'none'} data-over={row.plan?.over || undefined}>
              <th scope="row">{nameOf(row.phaseId)}</th>
              <td>{row.count}</td>
              {report.withPlan && <td>{row.plan?.allocated ? <Num value={row.plan.allocated} /> : '—'}</td>}
              {report.withPlan && (
                <td>
                  {row.plan?.usedPct !== null && row.plan?.usedPct !== undefined ? `${row.plan.usedPct}%` : '—'}
                  {row.plan?.over && <span className={styles.docOver}> {d.over}</span>}
                </td>
              )}
              <td>
                <Num value={row.spent} />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{d.totalRow}</th>
            <td>{report.count}</td>
            {report.withPlan && <td />}
            {report.withPlan && <td />}
            <td>
              <Num value={report.total} />
            </td>
          </tr>
        </tfoot>
      </table>

      <h3 className={styles.docHeading}>{d.items}</h3>
      {lines.length === 0 ? (
        <p>{d.noItems}</p>
      ) : (
        <table className={styles.docTable}>
          <thead>
            <tr>
              <th scope="col">{d.no}</th>
              <th scope="col">{d.date}</th>
              <th scope="col">{d.item}</th>
              <th scope="col">{d.payee}</th>
              <th scope="col">{d.phase}</th>
              <th scope="col">{d.type}</th>
              <th scope="col">{d.amount}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{l.paidOn ? longDateAr(l.paidOn) : '—'}</td>
                <td>{l.title || d.untitled}</td>
                <td>{l.payee || '—'}</td>
                <td>{l.phaseId === null ? '—' : nameOf(l.phaseId)}</td>
                <td>{l.expenseType ? expenseTypeAr[l.expenseType] : t.unspecified}</td>
                <td>
                  <Num value={l.amountLyd} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={6}>
                {d.totalRow}
              </th>
              <td>
                <Num value={report.total} />
              </td>
            </tr>
          </tfoot>
        </table>
      )}

      <footer className={styles.docFoot}>
        {notes.map((n) => (
          <p key={n}>{n}</p>
        ))}
        <p>{d.footer}</p>
      </footer>
    </article>
  );
}
