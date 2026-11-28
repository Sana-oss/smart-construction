import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { assistantTextAr, AssistantScreen } from '@/modules/knowledge';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav, MORE_PATH } from '../_shell/BottomNav';
import { askAssistantAction } from './actions';

export const metadata = { title: `${assistantTextAr.title} · ركيزة` };

// The assistant (3.6 slice 2; design S32.1, S32.2). Every member may ask; what it knows follows what the member may see (D11).
// Off with the feature flag 'assistant' (R6, FR-KNW-05): the page and its «المزيد» row disappear.
export default async function AssistantPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('assistant'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  return (
    <>
      <AssistantScreen action={askAssistantAction} backHref={MORE_PATH} withMoney={project.access.canSeeMoney} />
      <BottomNav active="more" />
    </>
  );
}
