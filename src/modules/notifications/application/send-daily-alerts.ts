// Use case: send the daily task and payment alerts that are due now (3.21; FR-NTF-06, FR-NTF-07; decision D18 of 6 Dec 2026). The
// database decides who gets one (daily_alerts_v, 0059: a switch on, an email, something due, not alerted yet today) and holds every value;
// this only builds the mail, sends it, and records the result with reporting.log_daily_alerts. Same rules as the weekly report: a sent
// alert leaves the view (once a day), a failed one is tried again at the next run, one failure never stops the others.

import { alertsMail, type DueAlerts } from '../domain/daily-alerts';
import type { WeeklyMail } from '../domain/weekly-mail';
import { failureReason, type WeeklyRunResult } from './send-weekly-reports';

export interface DailyAlertsDeps {
  listDue(): Promise<DueAlerts[]>;
  send(mail: WeeklyMail): Promise<void>;
  /** reporting.log_daily_alerts(project, 'sent' | 'failed', reason). */
  log(projectId: string, status: 'sent' | 'failed', reason: string | null): Promise<void>;
}

export async function sendDailyAlerts(deps: DailyAlertsDeps, appUrl: string): Promise<WeeklyRunResult> {
  const due = await deps.listDue();
  let sent = 0;
  let failed = 0;
  for (const row of due) {
    try {
      await deps.send(alertsMail(row, appUrl));
    } catch (error) {
      failed += 1;
      await deps.log(row.projectId, 'failed', failureReason(error)).catch(() => undefined);
      continue;
    }
    sent += 1;
    await deps.log(row.projectId, 'sent', null).catch(() => undefined);
  }
  return { due: due.length, sent, failed };
}
