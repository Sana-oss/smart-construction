import { Client } from 'pg';
import type { AlertPayment, AlertTask, DueAlerts } from '../domain/daily-alerts';
import type { DueReport } from '../domain/weekly-mail';

// The database as the role reporting_reader (migrations 0001, 0037, 0059): it may read public.weekly_report_v and public.daily_alerts_v
// and call reporting.log_weekly_report and reporting.log_daily_alerts, nothing else (R7). SERVER ONLY. REPORTING_DATABASE_URL is the connection string of the login rakeeza_n8n
// (a member of reporting_reader, created on 22 Nov 2026 for n8n), kept only in the server environment (R8). Not the service role.
// A direct Postgres connection like market-writer-store (finance): the Supabase API reaches neither this role nor the reporting schema.

const COLUMNS = `project_id::text, project_name, email, week_from::text, week_to::text, expenses_count::text, expenses_total_lyd::text,
  phases_closing::text, phases_late::text, open_issues::text, materials_over::text, quotes_expiring::text, needs_reminder,
  phases_closed_without_handover::text, materials_consumed_over::text, budget_total_lyd::text, spent_total_lyd::text,
  budget_remaining_lyd::text, spent_pct::text, pours_count::text, market_prices_new::text, usd_rate_on::text, usd_rate_lyd::text,
  usd_rate_change_lyd::text`;

interface Row {
  project_id: string;
  project_name: string;
  email: string;
  week_from: string;
  week_to: string;
  expenses_count: string;
  expenses_total_lyd: string;
  phases_closing: string;
  phases_late: string;
  open_issues: string;
  materials_over: string;
  quotes_expiring: string;
  needs_reminder: boolean;
  phases_closed_without_handover: string;
  materials_consumed_over: string;
  budget_total_lyd: string | null;
  spent_total_lyd: string | null;
  budget_remaining_lyd: string | null;
  spent_pct: string | null;
  pours_count: string;
  market_prices_new: string | null;
  usd_rate_on: string | null;
  usd_rate_lyd: string | null;
  usd_rate_change_lyd: string | null;
}

export const toDueReport = (r: Row): DueReport => ({
  projectId: r.project_id,
  projectName: r.project_name,
  email: r.email,
  weekFrom: r.week_from,
  weekTo: r.week_to,
  expensesCount: r.expenses_count,
  expensesTotalLyd: r.expenses_total_lyd,
  phasesClosing: r.phases_closing,
  phasesLate: r.phases_late,
  openIssues: r.open_issues,
  materialsOver: r.materials_over,
  quotesExpiring: r.quotes_expiring,
  needsReminder: r.needs_reminder,
  phasesClosedWithoutHandover: r.phases_closed_without_handover,
  materialsConsumedOver: r.materials_consumed_over,
  budgetTotalLyd: r.budget_total_lyd,
  spentTotalLyd: r.spent_total_lyd,
  budgetRemainingLyd: r.budget_remaining_lyd,
  spentPct: r.spent_pct,
  poursCount: r.pours_count,
  marketPricesNew: r.market_prices_new,
  usdRateOn: r.usd_rate_on,
  usdRateLyd: r.usd_rate_lyd,
  usdRateChangeLyd: r.usd_rate_change_lyd,
});

// The daily alerts (0059, D18). The lists are JSON whose amounts are strings; counts and the total come as text (never JS numbers for money).
const ALERT_COLUMNS = `project_id::text, project_name, email, today::text, tasks::text, coalesce(tasks_count, 0)::text as tasks_count,
  payments::text, coalesce(payments_count, 0)::text as payments_count, payments_total_lyd::text`;

interface AlertRow {
  project_id: string;
  project_name: string;
  email: string;
  today: string;
  tasks: string | null;
  tasks_count: string;
  payments: string | null;
  payments_count: string;
  payments_total_lyd: string | null;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const parseList = <T,>(json: string | null, item: (x: Record<string, unknown>) => T): T[] | null => {
  if (json === null) return null;
  const parsed: unknown = JSON.parse(json);
  return Array.isArray(parsed) ? parsed.filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null).map(item) : [];
};

export const toDueAlerts = (r: AlertRow): DueAlerts => ({
  projectId: r.project_id,
  projectName: r.project_name,
  email: r.email,
  today: r.today,
  tasks: parseList<AlertTask>(r.tasks, (x) => ({ title: str(x.title), due: str(x.due), overdue: x.overdue === true })),
  tasksCount: Number.parseInt(r.tasks_count, 10),
  payments: parseList<AlertPayment>(r.payments, (x) => ({ creditor: str(x.creditor), amount: str(x.amount), due: str(x.due), overdue: x.overdue === true })),
  paymentsCount: Number.parseInt(r.payments_count, 10),
  paymentsTotalLyd: r.payments_total_lyd,
});

type Log = (projectId: string, status: 'sent' | 'failed', reason: string | null) => Promise<void>;

/** One connection for the whole run (a few rows, a few logs), closed at the end. */
export async function withReportingStore<T>(
  work: (store: { listDue(): Promise<DueReport[]>; log: Log; listDueAlerts(): Promise<DueAlerts[]>; logAlerts: Log }) => Promise<T>,
): Promise<T> {
  const connectionString = process.env.REPORTING_DATABASE_URL;
  if (!connectionString) throw new Error('REPORTING_DATABASE_URL is not set');
  // Encrypted always; the certificate is Supabase's own authority, which Node does not know (as in market-writer-store).
  const client = new Client({ connectionString, connectionTimeoutMillis: 10_000, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    return await work({
      listDue: async () => (await client.query<Row>(`select ${COLUMNS} from public.weekly_report_v order by project_id`)).rows.map(toDueReport),
      log: async (projectId, status, reason) => {
        await client.query('select reporting.log_weekly_report($1::uuid, $2, $3)', [projectId, status, reason]);
      },
      listDueAlerts: async () =>
        (await client.query<AlertRow>(`select ${ALERT_COLUMNS} from public.daily_alerts_v order by project_id`)).rows.map(toDueAlerts),
      logAlerts: async (projectId, status, reason) => {
        await client.query('select reporting.log_daily_alerts($1::uuid, $2, $3)', [projectId, status, reason]);
      },
    });
  } finally {
    await client.end();
  }
}
