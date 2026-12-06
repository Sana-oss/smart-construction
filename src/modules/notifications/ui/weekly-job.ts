// The weekly report job, wired (decision D17). SERVER ONLY: called by the cron route. The database role reporting_reader reads the due
// reports and logs the results; Gmail's SMTP sends them. APP_PUBLIC_URL is the published app's address for the links in the mail.

import { sendWeeklyReports, type WeeklyRunResult } from '../application/send-weekly-reports';
import { withReportingStore } from '../infra/reporting-store';
import { isMailerConfigured, smtpMailer } from '../infra/smtp-mailer';

const DEFAULT_APP_URL = 'https://rakeeza-eight.vercel.app';

export type WeeklyJobResult = ({ status: 'done' } & WeeklyRunResult) | { status: 'not_configured' };

export async function runWeeklyReports(): Promise<WeeklyJobResult> {
  if (!isMailerConfigured() || !process.env.REPORTING_DATABASE_URL) return { status: 'not_configured' };
  const send = smtpMailer();
  const appUrl = process.env.APP_PUBLIC_URL?.trim() || DEFAULT_APP_URL;
  const result = await withReportingStore((store) => sendWeeklyReports({ listDue: store.listDue, log: store.log, send }, appUrl));
  return { status: 'done', ...result };
}
