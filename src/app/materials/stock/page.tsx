import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getStockOverviewView, StockScreen, stockTextAr } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${stockTextAr.pageTitle} · ركيزة` };

// «جرد المتبقي» (design S25.1; 3.23 slice 1). Thin route: the screen lives in the materials module. Every member reads the
// counts; the comparison with purchases only for someone who may see money. Off with the feature flag 'handover' (R6).
export default async function StockPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('handover'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const overview = await getStockOverviewView(project.id, project.access.canSeeMoney);
  return (
    <>
      <StockScreen overview={overview} />
      <BottomNav active="materials" />
    </>
  );
}
