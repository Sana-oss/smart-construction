import { redirect } from 'next/navigation';
import { AccountScreen, accountTextAr, getSignedInUserId, loadAccount, SETTINGS_PATH, SIGN_IN_PATH } from '@/modules/identity';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${accountTextAr.pageTitle} · ركيزة` };

// «حسابي» (FR-ID-10). Thin route: the screen lives in the identity module. Open to every signed-in user, project or not.
export default async function AccountPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const account = await loadAccount();
  if (!account) redirect(SIGN_IN_PATH);
  return (
    <>
      <AccountScreen account={account} backHref={SETTINGS_PATH} />
      <BottomNav active="more" />
    </>
  );
}
