import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getWeeklyReportSettings, reportTextAr, WeeklyReportScreen } from '@/modules/notifications';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';
import { saveWeeklyReportAction } from './actions';

export const metadata = { title: `${reportTextAr.pageTitle} · ركيزة` };

// «التقرير الأسبوعي» (3.21). Thin route: the screen lives in the notifications module; the project comes from projects.
export default async function WeeklyReportPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  return (
    <>
      <WeeklyReportScreen view={await getWeeklyReportSettings(project.id)} backHref="/more" action={saveWeeklyReportAction} />
      <BottomNav active="more" />
    </>
  );
}
