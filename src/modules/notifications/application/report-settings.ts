import { DEFAULT_WEEKDAY, validateReportSettings, type ReportSettings, type ReportSettingsError, type ReportSettingsInput } from '../domain/weekly-report';

// Use cases: the owner's weekly report settings (3.21, FR-NTF-03) and the last sends (FR-NTF-05). Run on the server as the signed-in OWNER,
// under RLS (0037: the settings and the log are the owner's alone). n8n does the sending; this only keeps what the owner chose.

export interface StoredReportSettings extends ReportSettings {
  /** ISO timestamp of the last change, or null when never saved. */
  updatedAt: string | null;
}

export interface ReportLogRow {
  /** ISO timestamp */
  sentAt: string;
  status: 'sent' | 'failed';
  error: string | null;
}

export type ReportSaveOutcome = { status: 'done' } | { status: 'failed'; reason: 'not_allowed' | 'rejected' | 'unavailable' };

/** Port. The Supabase adapter is infra/supabase-report-store.ts; tests use a fake. */
export interface ReportSettingsStore {
  get(projectId: string): Promise<StoredReportSettings | null>;
  save(projectId: string, settings: ReportSettings): Promise<ReportSaveOutcome>;
  /** The newest sends first. */
  recentLog(projectId: string, limit: number): Promise<ReportLogRow[]>;
}

export const LOG_SHOWN = 5;

export interface ReportSettingsView {
  settings: StoredReportSettings;
  log: ReportLogRow[];
}

/** The settings (off, no email, Friday, when never saved) and the last five sends. */
export async function getReportSettings(store: ReportSettingsStore, projectId: string): Promise<ReportSettingsView> {
  const [saved, log] = await Promise.all([store.get(projectId), store.recentLog(projectId, LOG_SHOWN)]);
  return {
    settings: saved ?? { enabled: false, email: null, weekday: DEFAULT_WEEKDAY, taskAlerts: false, paymentAlerts: false, updatedAt: null },
    log,
  };
}

export type SaveReportResult =
  | { ok: true }
  | { ok: false; kind: 'invalid'; errors: ReportSettingsError[] }
  | { ok: false; kind: 'failed'; reason: Extract<ReportSaveOutcome, { status: 'failed' }>['reason'] };

export async function saveReportSettings(store: ReportSettingsStore, projectId: string, input: ReportSettingsInput): Promise<SaveReportResult> {
  const checked = validateReportSettings(input);
  if (!checked.ok) return { ok: false, kind: 'invalid', errors: checked.errors };
  const outcome = await store.save(projectId, checked.value);
  return outcome.status === 'done' ? { ok: true } : { ok: false, kind: 'failed', reason: outcome.reason };
}
