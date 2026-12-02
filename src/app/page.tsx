import { redirect } from 'next/navigation';
import { MemberSummary, ProjectSummary } from '@/modules/dashboard';
import { todayInTripoli } from '@/shared-kernel';
import { getMyFirstName, getSignedInUserId, roleTitleAr, WelcomeScreen } from '@/modules/identity';
import { getMyProject, getProjectTasks, SETUP_DETAILS_PATH, WELCOME_PARAM } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav, MORE_PATH } from './_shell/BottomNav';
import { GuidedTour } from './_shell/GuidedTour';
import { TOUR_PARAM, tourStart } from './_shell/tour';
import { tourTextAr } from './messages.ar';

// Home:
// - not signed in: the welcome screen (design S01.1);
// - signed in without a project: the first-project wizard (FR-PRJ-01);
// - signed in with a project: the project dashboard (FR-DSH-01, FR-DSH-02, design S07.1).
// With ?tour=1 (from «المزيد» or the assistant) the guided tour opens over the dashboard (phase B, 2 Dec 2026; flag 'tour', R6).
// It also opens by itself once for a new user: an owner after the first project (?welcome=1), a member on a device's first visit.
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await getSignedInUserId())) return <WelcomeScreen />;
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const params = await searchParams;
  const start = tourStart({
    asked: params[TOUR_PARAM] === '1',
    firstProject: params[WELCOME_PARAM] === '1',
    isOwner: project.access.role === 'owner',
  });
  const tour = start !== 'no' && (await isFeatureEnabled('tour')) ? <GuidedTour steps={tourTextAr.steps} once={start === 'once'} /> : null;
  // A member the owner has not allowed to see money gets the technical dashboard (decision D11, slice 3); everyone else the full one.
  if (!project.access.canSeeMoney) {
    return (
      <>
        <MemberSummary
          project={project}
          tasks={await getProjectTasks(project.id)}
          today={todayInTripoli()}
          roleTitle={project.access.role === 'owner' ? '' : roleTitleAr[project.access.role]}
          moreHref={MORE_PATH}
        />
        <BottomNav active="home" />
        {tour}
      </>
    );
  }
  return (
    <>
      <ProjectSummary
        project={project}
        tasks={await getProjectTasks(project.id)}
        today={todayInTripoli()}
        firstName={await getMyFirstName()}
        moreHref={MORE_PATH}
      />
      <BottomNav active="home" />
      {tour}
    </>
  );
}
