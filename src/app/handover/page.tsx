import { notFound, redirect } from 'next/navigation';
import { canWriteArea, getSignedInUserId, SIGN_IN_PATH, type MemberRole } from '@/modules/identity';
import { STOCK_PATH } from '@/modules/materials';
import { getMyProject, phasePath, SETUP_DETAILS_PATH } from '@/modules/projects';
import { getHandoverView, handoverTextAr, HandoverScreen } from '@/modules/quality';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${handoverTextAr.pageTitle} · ركيزة` };

// A phase's handover list (3.23 slice 2; FR-PRJ-06). The phase comes in the address and must be one of the project's.
// Every member reads it; the owner and the engineer create and tick it (the database decides for real: 0035/0039).
// Off with the feature flag 'handover' (R6). Links to the stock count of the materials module (composed here: rule R2).
export default async function HandoverPage({ searchParams }: { searchParams: Promise<{ phase?: string; done?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('handover'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { phase: phaseId, done } = await searchParams;
  const phase = project.phases.find((p) => p.id === phaseId);
  if (!phase) notFound();
  const { access } = project;
  const canWrite = access.canWriteMoney || ((access.role === 'engineer' || access.role === 'contractor') && canWriteArea(access.role as MemberRole, 'checklists'));
  const view = await getHandoverView(project.id, phase.id);
  return (
    <>
      <HandoverScreen
        phase={{ id: phase.id, name: phase.name }}
        view={view}
        backHref={phasePath(phase.id)}
        canWrite={canWrite}
        stockHref={STOCK_PATH}
        notice={done === 'saved' ? 'saved' : null}
      />
      <BottomNav active="phases" />
    </>
  );
}
