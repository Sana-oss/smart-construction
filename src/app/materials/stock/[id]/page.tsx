import { notFound, redirect } from 'next/navigation';
import { canWriteArea, getSignedInUserId, SIGN_IN_PATH, type MemberRole } from '@/modules/identity';
import { getStockItemView, StockItemScreen, stockTextAr, type StockNotice } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../../_shell/BottomNav';

export const metadata = { title: `${stockTextAr.pageTitle} · ركيزة` };

const NOTICES = ['saved', 'deleted', 'not_deleted'] as const;

// One line's stock count (design S25.1; FR-MAT-07). Who may count or delete is shown from the role; the DATABASE decides for
// real (0038: the owner and the engineer count; the owner deletes any count, the engineer his own).
export default async function StockItemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const userId = await getSignedInUserId();
  if (!userId) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('handover'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { access } = project;
  const { id } = await params;
  const stock = await getStockItemView(project.id, id, access.canSeeMoney);
  if (!stock) notFound();
  const { done } = await searchParams;
  const notice: StockNotice = (NOTICES as readonly string[]).includes(done ?? '') ? (done as StockNotice) : null;
  const canCount = access.canWriteMoney || ((access.role === 'engineer' || access.role === 'contractor') && canWriteArea(access.role as MemberRole, 'stock'));
  return (
    <>
      <StockItemScreen
        stock={stock}
        phases={project.phases.map((p) => ({ id: p.id, name: p.name }))}
        canCount={canCount}
        canDeleteAny={access.canWriteMoney}
        userId={userId}
        withMoney={access.canSeeMoney}
        notice={notice}
      />
      <BottomNav active="materials" />
    </>
  );
}
