import { redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { DESIGN_REFS_PATH, DesignRefsForm, designRefsTextAr, getDesignRefsView, getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';

export const metadata = { title: `${designRefsTextAr.title} · ركيزة` };

// Edit the design references: the owner only (members are sent back to the read-only page; RLS refuses their writes anyway).
// No bottom navigation: a form keeps its save button at the bottom.
export default async function DesignRefsEditPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  if (!project.access.isOwner) redirect(DESIGN_REFS_PATH);
  const refs = await getDesignRefsView(project.id);
  return <DesignRefsForm projectId={project.id} refs={refs} today={todayInTripoli()} backHref={DESIGN_REFS_PATH} />;
}
