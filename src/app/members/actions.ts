'use server';

// Server Actions for the project's members (3.11 «أعضاء المشروع», FR-ID-03, decision D11). In the app layer because they need the
// project (projects module); identity may not import projects (same level). The project comes from the session, never from the
// form; everything runs as the signed-in owner, under RLS (only the owner manages members, 0001/0035).

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  changeProjectMember,
  getSignedInUserId,
  inviteErrorsAr,
  inviteFailedAr,
  inviteProjectMember,
  MEMBERS_PATH,
  removeProjectMember,
  type MemberFormState,
} from '@/modules/identity';
import { getMyProject } from '@/modules/projects';

const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === 'string' ? v : '';
};

export async function inviteMemberAction(_prev: MemberFormState, form: FormData): Promise<MemberFormState> {
  const values = { phone: text(form, 'phone'), role: text(form, 'role'), canSeeMoney: form.get('canSeeMoney') === 'on' };
  if (!(await getSignedInUserId())) return { formError: inviteFailedAr.not_allowed, values };
  const project = await getMyProject();
  if (!project) return { formError: inviteFailedAr.no_project, values };

  const result = await inviteProjectMember(project.id, values);
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: inviteFailedAr[result.reason], values };
    const fieldErrors: MemberFormState['fieldErrors'] = {};
    for (const code of result.errors) {
      if (code === 'role_required') fieldErrors.role ??= inviteErrorsAr[code];
      else fieldErrors.phone ??= inviteErrorsAr[code];
    }
    return { fieldErrors, values };
  }
  revalidatePath(MEMBERS_PATH);
  redirect(`${MEMBERS_PATH}?done=added`);
}

/** Bound to one member: change the role and the money flag. */
export async function changeMemberAction(userId: string, _prev: MemberFormState, form: FormData): Promise<MemberFormState> {
  const values = { role: text(form, 'role'), canSeeMoney: form.get('canSeeMoney') === 'on' };
  const project = await getMyProject();
  if (!project) return { formError: inviteFailedAr.no_project, values };
  const result = await changeProjectMember({ projectId: project.id, userId, ...values });
  if (!result.ok) return { formError: result.kind === 'failed' ? inviteFailedAr[result.reason] : inviteErrorsAr.role_required, values };
  revalidatePath(MEMBERS_PATH);
  redirect(`${MEMBERS_PATH}?done=changed`);
}

/** Bound to one member: remove them from the project. */
export async function removeMemberAction(userId: string): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(MEMBERS_PATH);
  const result = await removeProjectMember({ projectId: project.id, userId });
  revalidatePath(MEMBERS_PATH);
  redirect(result.ok ? `${MEMBERS_PATH}?done=removed` : `${MEMBERS_PATH}?failed=not_allowed`);
}
