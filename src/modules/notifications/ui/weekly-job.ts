// The weekly report job, wired (decision D17). SERVER ONLY: called by the cron route. The database role reporting_reader reads the due
// reports and logs the results; Gmail's SMTP sends them. APP_PUBLIC_URL is the published app's address for the links in the mail.

import { sendDailyAlerts } from '../application/send-daily-alerts';
import { sendWeeklyReports, type WeeklyRunResult } from '../application/send-weekly-reports';
import { withReportingStore } from '../infra/reporting-store';
import { isMailerConfigured, smtpMailer } from '../infra/smtp-mailer';

const DEFAULT_APP_URL = 'https://rakeeza-eight.vercel.app';

// D18 (6 Dec 2026): the same runs also send the daily task and payment alerts (daily_alerts_v), after the weekly reports.
export type WeeklyJobResult = ({ status: 'done'; alerts: WeeklyRunResult } & WeeklyRunResult) | { status: 'not_configured' };

export async function runWeeklyReports(): Promise<WeeklyJobResult> {
  if (!isMailerConfigured() || !process.env.REPORTING_DATABASE_URL) return { status: 'not_configured' };
  const send = smtpMailer();
  const appUrl = process.env.APP_PUBLIC_URL?.trim() || DEFAULT_APP_URL;
  return withReportingStore(async (store) => {
    const weekly = await sendWeeklyReports({ listDue: store.listDue, log: store.log, send }, appUrl);
    const alerts = await sendDailyAlerts({ listDue: store.listDueAlerts, log: store.logAlerts, send }, appUrl);
    return { status: 'done', ...weekly, alerts };
  });
}
