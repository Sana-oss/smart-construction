import { notFound, redirect } from 'next/navigation';
import { isUuid } from '@/shared-kernel';
import {
  getProjectMembers,
  getSignedInUserId,
  MEMBERS_PATH,
  MemberEditForm,
  MemberRemoveButton,
  MemberScreen,
  memberTextAr,
  SIGN_IN_PATH,
} from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../../_shell/BottomNav';
import { changeMemberAction, removeMemberAction } from '../actions';

export const metadata = { title: `${memberTextAr.pageTitle} · ركيزة` };

// One member: the role, the money flag, and removing them (decision D11).
export default async function MemberPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  if (!isUuid(userId)) notFound();
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const member = (await getProjectMembers(project.id)).find((m) => m.userId === userId);
  if (!member) notFound();
  return (
    <>
      <MemberScreen title={memberTextAr.edit.title(member.fullName)} subtitle={memberTextAr.edit.subtitle} backHref={MEMBERS_PATH}>
        <MemberEditForm action={changeMemberAction.bind(null, userId)} role={member.role} canSeeMoney={member.canSeeMoney} />
        <MemberRemoveButton
          action={removeMemberAction.bind(null, userId)}
          label={memberTextAr.edit.remove}
          ariaLabel={memberTextAr.edit.removeLabel(member.fullName)}
          confirm={memberTextAr.edit.removeConfirm(member.fullName)}
        />
      </MemberScreen>
      <BottomNav active="more" />
    </>
  );
}
