import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, getSiteLocationView, SETUP_DETAILS_PATH, SiteScreen, siteTextAr } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${siteTextAr.title} · ركيزة` };

// Where the plot is (FR-PRJ-07): every member sees it, the owner sets it.
export default async function SitePage({ searchParams }: { searchParams: Promise<{ saved?: string; removed?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const location = await getSiteLocationView(project.id);
  const { saved, removed } = await searchParams;
  const notice = saved === '1' ? 'saved' : removed === '1' ? 'removed' : null;
  return (
    <>
      <SiteScreen location={location} canEdit={project.access.isOwner} notice={notice} backHref="/more" />
      <BottomNav active="more" />
    </>
  );
}
