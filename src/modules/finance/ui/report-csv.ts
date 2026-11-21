// The report as a CSV file (FR-FIN-05; owner's decision of 21 Nov 2026), called by the route in src/app/expenses/report/export.
// The numbers and the rows are the finance domain's (reportCsv); this file only gives it the Arabic words and the names.

import type { ExpenseReportView } from '../application/expense-report';
import { reportCsv } from '../domain/expense-report-csv';
import { reportCsvLabelsAr, reportTextAr } from './messages.ar';
import { periodLabelAr } from './period-label';

export function expenseReportCsv(view: ExpenseReportView, phases: readonly { id: string; name: string }[]): string {
  return reportCsv({
    report: view.report,
    phaseName: (id) => (id === null ? reportTextAr.noPhase : (phases.find((p) => p.id === id)?.name ?? reportTextAr.noPhase)),
    periodLabel: periodLabelAr(view),
    labels: reportCsvLabelsAr,
  });
}
