import { notFound, redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { getPourView, PourFollowUpForm, pourFollowUpTextAr, pourPath } from '@/modules/quality';

export const metadata = { title: `${pourFollowUpTextAr.pageTitle} · ركيزة` };

// The test results and the inspection of one pour (engineering review §5.2). No bottom navigation: a form keeps its save button at
// the bottom. Only the project's own pours are found (RLS); who may write is RLS's too.
export default async function PourFollowUpPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { id } = await params;
  const pour = await getPourView(project.id, id);
  if (!pour) notFound();
  return <PourFollowUpForm pour={pour} today={todayInTripoli()} backHref={pourPath(pour.id)} />;
}
