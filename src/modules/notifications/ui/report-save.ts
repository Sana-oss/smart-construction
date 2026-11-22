// Server-only wiring of the weekly report's settings: the owner's use cases with the signed-in user's client (RLS: the owner's alone, 0037).

import { createServerSupabase } from '@/platform/supabase/server';
import { getReportSettings, saveReportSettings } from '../application/report-settings';
import type { ReportSettingsInput } from '../domain/weekly-report';
import { supabaseReportStore } from '../infra/supabase-report-store';

export async function getWeeklyReportSettings(projectId: string) {
  return getReportSettings(supabaseReportStore(await createServerSupabase()), projectId);
}

export async function saveWeeklyReportSettings(projectId: string, input: ReportSettingsInput) {
  return saveReportSettings(supabaseReportStore(await createServerSupabase()), projectId, input);
}
