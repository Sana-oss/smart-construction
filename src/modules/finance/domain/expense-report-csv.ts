import { REPORT_TYPES, type ExpenseReport, type ReportType } from './expense-report';

// The expenses report as a CSV file (FR-FIN-05; owner's decision of 21 Nov 2026: print and CSV, with planned against actual
// for «كل الفترات» only, exactly as on the screen). Pure: no React, no database. Every number is the report's own
// (rule R5): this file only writes them as text, money with its three decimals, never through a JS number.

/** Excel opens a UTF-8 file as Arabic only when it starts with this mark. */
export const CSV_BOM = '﻿';
const EOL = '\r\n';

export interface ReportCsvLabels {
  title: string;
  period: string;
  phase: string;
  count: string;
  total: string;
  /** One heading per expense type, «غير محدد» included. */
  types: Record<ReportType, string>;
  allocated: string;
  usedPct: string;
  over: string;
  yes: string;
  totalRow: string;
}

/**
 * Text written by a person (a phase name, a title) can start with = + - @ or a control character, which a spreadsheet
 * runs as a formula. A leading apostrophe makes it plain text again.
 */
export function csvText(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return csvRaw(safe);
}

/** A cell as it is: quoted only when it holds a comma, a quote or a line break. */
export function csvRaw(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

const line = (cells: string[]) => cells.join(',') + EOL;

export function reportCsv(input: {
  report: ExpenseReport;
  /** The phase's name; the «بلا مرحلة» row gets its label. */
  phaseName: (phaseId: string | null) => string;
  /** The period as the screen says it, e.g. «من 1 نوفمبر إلى 15 نوفمبر». */
  periodLabel: string;
  labels: ReportCsvLabels;
}): string {
  const { report, labels } = input;
  const plan = report.withPlan;
  const header = [
    csvText(labels.phase),
    csvText(labels.count),
    csvText(labels.total),
    ...REPORT_TYPES.map((t) => csvText(labels.types[t])),
    ...(plan ? [csvText(labels.allocated), csvText(labels.usedPct), csvText(labels.over)] : []),
  ];
  const out: string[] = [line([csvText(labels.title)]), line([csvText(labels.period), csvText(input.periodLabel)]), line([]), line(header)];
  for (const row of report.rows) {
    out.push(
      line([
        csvText(input.phaseName(row.phaseId)),
        String(row.count),
        row.spent.toFixed(3),
        ...REPORT_TYPES.map((t) => row.byType[t].toFixed(3)),
        ...(plan
          ? [
              row.plan?.allocated != null ? row.plan.allocated.toFixed(3) : '',
              row.plan?.usedPct != null ? String(row.plan.usedPct) : '',
              row.plan?.over ? csvText(labels.yes) : '',
            ]
          : []),
      ]),
    );
  }
  out.push(
    line([csvText(labels.totalRow), String(report.count), report.total.toFixed(3), ...REPORT_TYPES.map((t) => report.byType[t].toFixed(3)), ...(plan ? ['', '', ''] : [])]),
  );
  return CSV_BOM + out.join('');
}
