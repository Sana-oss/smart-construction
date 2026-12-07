'use server';

// «الدعم والتواصل» (FR-NTF-08). In the app layer because it needs the project (projects) and the sender's name and phone (identity). The
// project comes from the session, never from the form; the message is saved as the signed-in user, under RLS (0061).

import { revalidatePath } from 'next/cache';
import { appVersion, loadAccount } from '@/modules/identity';
import { sendSupport, SUPPORT_HOURLY_LIMIT, SUPPORT_PATH, supportTextAr as t, type SupportFormState } from '@/modules/notifications';
import { getMyProject } from '@/modules/projects';

export async function sendSupportAction(_prev: SupportFormState, form: FormData): Promise<SupportFormState> {
  const values = {
    kind: typeof form.get('kind') === 'string' ? String(form.get('kind')) : '',
    message: typeof form.get('message') === 'string' ? String(form.get('message')) : '',
  };
  const project = await getMyProject();
  if (!project) return { formError: t.noProject, values };

  const result = await sendSupport(project.id, values, async () => {
    const account = await loadAccount();
    const v = appVersion({ version: process.env.APP_VERSION, commit: process.env.APP_COMMIT, builtAt: process.env.APP_BUILT_AT });
    return {
      fullName: account?.fullName ?? '',
      phone: account?.phone ?? null,
      projectName: project.name,
      roleAr: t.roles[project.access.role],
      appVersion: v.build ? `${v.version} (${v.build})` : v.version,
    };
  });
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: t.failed, values };
    if (result.kind === 'rate_limited') return { formError: t.rateLimited(SUPPORT_HOURLY_LIMIT), values };
    const fieldErrors: SupportFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= t.errors[e.code];
    return { fieldErrors, values };
  }
  revalidatePath(SUPPORT_PATH);
  return { sent: true };
}
