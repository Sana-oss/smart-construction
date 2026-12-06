// Use case: send the weekly reports that are due now (3.21, FR-NTF-01..05; decision D17 of 6 Dec 2026: the app, not n8n, carries the
// report). The database decides who is due (weekly_report_v: on, has an email, today is the owner's day, not sent yet today) and holds
// every number; this only builds the mail, sends it, and records the result with reporting.log_weekly_report.
//
// Idempotent: a sent report leaves the view, so a second run the same day sends nothing again; a failed one stays due and the next run
// (13:00, then 17:00 Tripoli) tries again, as n8n did. One failed mail never stops the others.

import { weeklyMail, type DueReport, type WeeklyMail } from '../domain/weekly-mail';

export interface WeeklyReportDeps {
  /** The rows of weekly_report_v (the role reporting_reader). */
  listDue(): Promise<DueReport[]>;
  send(mail: WeeklyMail): Promise<void>;
  /** reporting.log_weekly_report(project, 'sent' | 'failed', reason). */
  log(projectId: string, status: 'sent' | 'failed', reason: string | null): Promise<void>;
}

export interface WeeklyRunResult {
  due: number;
  sent: number;
  failed: number;
}

/** A short reason for the log: the error's code or name only, never its message (it may hold an address or a server reply). */
export function failureReason(error: unknown): string {
  if (error && typeof error === 'object') {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(code)) return `send failed: ${code}`;
  }
  return 'send failed';
}

export async function sendWeeklyReports(deps: WeeklyReportDeps, appUrl: string): Promise<WeeklyRunResult> {
  const due = await deps.listDue();
  let sent = 0;
  let failed = 0;
  for (const row of due) {
    try {
      await deps.send(weeklyMail(row, appUrl));
    } catch (error) {
      failed += 1;
      await deps.log(row.projectId, 'failed', failureReason(error)).catch(() => undefined);
      continue;
    }
    sent += 1;
    // A failed 'sent' log would mean a second mail at the next run; that is the safe side (the owner gets the report twice, never zero).
    await deps.log(row.projectId, 'sent', null).catch(() => undefined);
  }
  return { due: due.length, sent, failed };
}
