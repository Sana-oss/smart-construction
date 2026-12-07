import { redirect } from 'next/navigation';
import { getSignedInUserId, SettingsScreen, settingsTextAr, SIGN_IN_PATH } from '@/modules/identity';
import { SYNC_PATH } from '@/modules/finance';
import { getWeeklyReportSettings, SUPPORT_PATH, WEEKLY_REPORT_PATH } from '@/modules/notifications';
import { getMyAccess, getMyProject } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../_shell/BottomNav';
import { InstallNote, InstallValue } from '../_shell/InstallPrompt';

export const metadata = { title: `${settingsTextAr.pageTitle} · ركيزة` };

// «الإعدادات» (design S04.1). Thin route: the screen lives in the identity module; the weekly report's state comes from notifications, and
// only for the owner of the open project. Open to every signed-in user.
export default async function SettingsPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const access = await getMyAccess();
  const project = access?.isOwner ? await getMyProject() : null;
  const [weekly, offlineOn] = await Promise.all([
    project ? getWeeklyReportSettings(project.id).then((v) => v.settings) : Promise.resolve(null),
    isFeatureEnabled('offline'),
  ]);
  return (
    <>
      <SettingsScreen
        backHref="/more"
        weeklyReport={
          weekly
            ? {
                enabled: weekly.enabled,
                taskAlerts: weekly.taskAlerts,
                paymentAlerts: weekly.paymentAlerts,
                href: WEEKLY_REPORT_PATH,
                alertsHref: `${WEEKLY_REPORT_PATH}#alerts`,
              }
            : null
        }
        syncHref={offlineOn ? SYNC_PATH : null}
        install={offlineOn ? { note: <InstallNote />, value: <InstallValue /> } : null}
        supportHref={access ? SUPPORT_PATH : null}
      />
      <BottomNav active="more" />
    </>
  );
}
