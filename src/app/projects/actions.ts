'use server';

// «مغادرة» in «مشاريعي» (S08.1; decision D11 slice 3). In the app layer because it needs the identity module (the member's row) and the
// platform cookie of the open project. The member's id comes from the session, never from the form.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { clearActiveProjectCookie, readActiveProjectCookie } from '@/platform/active-project';
import { getSignedInUserId, leaveProjectAsMember } from '@/modules/identity';
import { PROJECTS_PATH } from '@/modules/projects';

/** Bound to one project: the signed-in member leaves it. The database lets them delete only their own membership (0036) and logs it. */
export async function leaveProjectAction(projectId: string): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId) redirect(PROJECTS_PATH);
  const result = await leaveProjectAsMember({ projectId, userId });
  // If it was the open project, the choice is forgotten (the list asks again).
  if (result.ok && (await readActiveProjectCookie()) === projectId) await clearActiveProjectCookie();
  revalidatePath('/', 'layout');
  redirect(result.ok ? `${PROJECTS_PATH}?done=left` : `${PROJECTS_PATH}?failed=not_allowed`);
}
