import type { SupabaseClient } from '@supabase/supabase-js';
import { isWeekday, DEFAULT_WEEKDAY } from '../domain/weekly-report';
import type { ReportLogRow, ReportSaveOutcome, ReportSettingsStore } from '../application/report-settings';

// Supabase adapter for the weekly report's settings and log (tables notification_settings and notification_log). Always used with the
// signed-in owner's client: RLS (0037) lets the owner alone read and write the settings and read the log; only n8n's function writes the log.

export function reportSaveFailure(error: { code?: string }): Extract<ReportSaveOutcome, { status: 'failed' }>['reason'] {
  if (error.code === '42501') return 'not_allowed';
  if (error.code === '23514' || error.code === '23503') return 'rejected';
  return 'unavailable';
}

export function supabaseReportStore(supabase: SupabaseClient): ReportSettingsStore {
  return {
    async get(projectId) {
      const { data, error } = await supabase
        .from('notification_settings')
        .select('enabled, email, weekday, updated_at')
        .eq('project_id', projectId)
        .maybeSingle();
      if (error) throw new Error(`report settings unavailable: ${error.message}`);
      if (!data) return null;
      return {
        enabled: data.enabled === true,
        email: data.email === null ? null : String(data.email),
        weekday: isWeekday(data.weekday) ? data.weekday : DEFAULT_WEEKDAY,
        updatedAt: data.updated_at === null ? null : String(data.updated_at),
      };
    },

    async save(projectId, s) {
      const { error } = await supabase.from('notification_settings').upsert(
        { project_id: projectId, enabled: s.enabled, email: s.email, weekday: s.weekday, channel: 'email', updated_at: new Date().toISOString() },
        { onConflict: 'project_id' },
      );
      return error ? { status: 'failed', reason: reportSaveFailure(error) } : { status: 'done' };
    },

    async recentLog(projectId, limit) {
      const { data, error } = await supabase
        .from('notification_log')
        .select('sent_at, status, error')
        .eq('project_id', projectId)
        .order('sent_at', { ascending: false })
        .limit(limit);
      if (error) throw new Error(`report log unavailable: ${error.message}`);
      return (data ?? []).map(
        (r): ReportLogRow => ({ sentAt: String(r.sent_at), status: r.status === 'sent' ? 'sent' : 'failed', error: r.error === null ? null : String(r.error) }),
      );
    },
  };
}
