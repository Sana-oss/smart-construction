import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProjects, PROJECTS_PATH } from '@/modules/projects';

// Project wizard (FR-PRJ-01). For a signed-in owner who may add a project: the first one, or another (several per owner, decision
// D11 of 21 Nov 2026, up to five active). At the limit the owner goes to «مشاريعي» to archive one first.
export default async function SetupLayout({ children }: { children: ReactNode }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await getMyProjects()).canAdd) redirect(PROJECTS_PATH);
  return children;
}
