import { redirect } from 'next/navigation';
import { getMyFirstName, getProjectMembers, getSignedInUserId, MembersList, memberTextAr, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${memberTextAr.pageTitle} · ركيزة` };

// «أعضاء المشروع» (design S03.1, decision D11). Thin route: the screen lives in the identity module; the project comes from projects.
export default async function MembersPage({ searchParams }: { searchParams: Promise<{ done?: string; failed?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const [members, ownerName, { done, failed }] = await Promise.all([getProjectMembers(project.id), getMyFirstName(), searchParams]);
  return (
    <>
      <MembersList
        projectName={project.name}
        ownerName={ownerName ?? 'أنت'}
        members={members}
        backHref="/more"
        notice={done === 'added' || done === 'changed' || done === 'removed' ? done : null}
        failure={failed && failed in memberTextAr.failed ? (failed as keyof typeof memberTextAr.failed) : null}
      />
      <BottomNav active="more" />
    </>
  );
}
