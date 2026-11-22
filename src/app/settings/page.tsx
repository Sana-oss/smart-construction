import { redirect } from 'next/navigation';
import { getSignedInUserId, SettingsScreen, settingsTextAr, SIGN_IN_PATH } from '@/modules/identity';
import { getWeeklyReportSettings, WEEKLY_REPORT_PATH } from '@/modules/notifications';
import { getMyAccess, getMyProject } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${settingsTextAr.pageTitle} · ركيزة` };

// «الإعدادات» (design S04.1). Thin route: the screen lives in the identity module; the weekly report's state comes from notifications, and
// only for the owner of the open project. Open to every signed-in user.
export default async function SettingsPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const access = await getMyAccess();
  const project = access?.isOwner ? await getMyProject() : null;
  const weekly = project ? (await getWeeklyReportSettings(project.id)).settings : null;
  return (
    <>
      <SettingsScreen backHref="/more" weeklyReport={weekly ? { enabled: weekly.enabled, href: WEEKLY_REPORT_PATH } : null} />
      <BottomNav active="more" />
    </>
  );
}
