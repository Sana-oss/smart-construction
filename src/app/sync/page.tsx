import { notFound, redirect } from 'next/navigation';
import { offlineTextAr, SyncScreen } from '@/modules/finance';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { PROJECT_HOME_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${offlineTextAr.pageTitle} · ركيزة` };

// «حالة المزامنة» (design S33.1; 3.20). The expenses kept on this phone with no signal live in the browser, so the screen
// reads them there. Kept on the phone by the service worker to open with no signal. Off with the feature flag 'offline' (R6).
export default async function SyncPage() {
  const userId = await getSignedInUserId();
  if (!userId) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('offline'))) notFound();
  return (
    <>
      <SyncScreen userId={userId} homeHref={PROJECT_HOME_PATH} />
      <BottomNav active="more" />
    </>
  );
}
