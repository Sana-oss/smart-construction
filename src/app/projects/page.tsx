import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import {
  archiveProjectAction,
  getMyProjects,
  getSavedProjectId,
  openProjectAction,
  ProjectsList,
  projectsTextAr,
  restoreProjectAction,
} from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';
import { leaveProjectAction } from './actions';

export const metadata = { title: `${projectsTextAr.pageTitle} · ركيزة` };

// «مشاريعي» (design S08.1, decision D11). Thin route: the screen lives in the projects module. Does not ask for «the project»
// (it is where the owner chooses it).
export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ done?: string; failed?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const [view, currentId, { done, failed }] = await Promise.all([getMyProjects(), getSavedProjectId(), searchParams]);
  return (
    <>
      <ProjectsList
        view={view}
        currentId={currentId}
        backHref="/more"
        openActionFor={(id) => openProjectAction.bind(null, id)}
        archiveActionFor={(id) => archiveProjectAction.bind(null, id)}
        restoreActionFor={(id) => restoreProjectAction.bind(null, id)}
        leaveActionFor={(id) => leaveProjectAction.bind(null, id)}
        notice={done === 'archived' || done === 'restored' || done === 'left' ? done : null}
        failure={failed && failed in projectsTextAr.failed ? (failed as keyof typeof projectsTextAr.failed) : null}
      />
      <BottomNav active="more" />
    </>
  );
}
