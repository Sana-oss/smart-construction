import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, getSiteLocationView, SETUP_DETAILS_PATH, SITE_PATH, SiteForm, siteTextAr } from '@/modules/projects';

export const metadata = { title: `${siteTextAr.title} · ركيزة` };

// Set where the plot is: the owner only (members are sent back to the read-only page; RLS refuses their writes anyway).
// No bottom navigation: a form keeps its save button at the bottom.
export default async function SiteEditPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  if (!project.access.isOwner) redirect(SITE_PATH);
  const location = await getSiteLocationView(project.id);
  const point = location ? { latitude: location.latitude, longitude: location.longitude } : null;
  return <SiteForm projectId={project.id} location={point} backHref={SITE_PATH} />;
}
