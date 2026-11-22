import { redirect } from 'next/navigation';
import { getSignedInUserId, MEMBERS_PATH, MemberInviteForm, MemberScreen, memberTextAr, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../../_shell/BottomNav';
import { inviteMemberAction } from '../actions';

export const metadata = { title: `${memberTextAr.form.title} · ركيزة` };

// «دعوة عضو» (design S03.2, decision D11).
export default async function InviteMemberPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await getMyProject())) redirect(SETUP_DETAILS_PATH);
  return (
    <>
      <MemberScreen title={memberTextAr.form.title} subtitle={memberTextAr.form.subtitle} backHref={MEMBERS_PATH}>
        <MemberInviteForm action={inviteMemberAction} />
      </MemberScreen>
      <BottomNav active="more" />
    </>
  );
}
