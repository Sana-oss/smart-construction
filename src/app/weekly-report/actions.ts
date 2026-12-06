'use server';

// The weekly report's settings (3.21, FR-NTF-03). In the app layer because it needs the project (projects module). The project comes from the
// session, never from the form; the save runs as the signed-in owner, under RLS (0037).

import { revalidatePath } from 'next/cache';
import { reportErrorsAr, reportFailedAr, saveWeeklyReportSettings, WEEKLY_REPORT_PATH, type ReportFormState } from '@/modules/notifications';
import { getMyProject } from '@/modules/projects';

export async function saveWeeklyReportAction(_prev: ReportFormState, form: FormData): Promise<ReportFormState> {
  const values = {
    enabled: form.get('enabled') === 'on',
    email: typeof form.get('email') === 'string' ? String(form.get('email')) : '',
    weekday: typeof form.get('weekday') === 'string' ? String(form.get('weekday')) : '',
    taskAlerts: form.get('taskAlerts') === 'on',
    paymentAlerts: form.get('paymentAlerts') === 'on',
  };
  const project = await getMyProject();
  if (!project) return { formError: reportFailedAr.no_project, values };
  if (!project.access.isOwner) return { formError: reportFailedAr.not_allowed, values };

  const result = await saveWeeklyReportSettings(project.id, values);
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: reportFailedAr[result.reason], values };
    const fieldErrors: ReportFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= reportErrorsAr[e.field][e.code];
    return { fieldErrors, values };
  }
  revalidatePath(WEEKLY_REPORT_PATH);
  return { saved: true };
}
