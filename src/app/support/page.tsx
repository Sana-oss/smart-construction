import { redirect } from 'next/navigation';
import { getSignedInUserId, SETTINGS_PATH, SIGN_IN_PATH } from '@/modules/identity';
import { getMySupportMessages, SupportScreen, supportTextAr } from '@/modules/notifications';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';
import { sendSupportAction } from './actions';

export const metadata = { title: `${supportTextAr.pageTitle} · ركيزة` };

// «الدعم والتواصل» (FR-NTF-08). Thin route: the screen lives in the notifications module. Every member of a project; a message is kept
// with the project the user has open (data rules), so a user without a project is sent to the wizard like on the other screens.
export default async function SupportPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  return (
    <>
      <SupportScreen history={await getMySupportMessages()} backHref={SETTINGS_PATH} action={sendSupportAction} />
      <BottomNav active="more" />
    </>
  );
}
