import { redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { getShareLinks, getSignedInUserId, ShareLinks, SIGN_IN_PATH, shareTextAr } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';
import { RequireAccess } from '../_shell/RequireAccess';
import { createShareLinkAction, revokeShareLinkAction } from './actions';

export const metadata = { title: `${shareTextAr.pageTitle} · ركيزة` };

// The owner's share links (3.11, UC-28). Thin route: the screen lives in the identity module; the project comes from projects.
export default async function SharePage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const links = await getShareLinks(project.id);
  const { done } = await searchParams;
  // Only the owner makes share links (decision D11); this folder also holds the PUBLIC page /share/[token], so the check is on this page, not a layout.
  return (
    <RequireAccess need="owner">
      <ShareLinks
        links={links}
        now={new Date()}
        today={todayInTripoli()}
        backHref="/more"
        createAction={createShareLinkAction}
        revokeActionFor={(id) => revokeShareLinkAction.bind(null, id)}
        notice={done === 'revoked' ? 'revoked' : null}
      />
      <BottomNav active="more" />
    </RequireAccess>
  );
}
