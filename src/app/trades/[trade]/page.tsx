import { notFound, redirect } from 'next/navigation';
import { CONTRACTS_PATH } from '@/modules/finance';
import { canWriteArea, getSignedInUserId, SIGN_IN_PATH, type MemberRole } from '@/modules/identity';
import { CALCULATORS_PATH } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { checklistPath } from '@/modules/quality';
import { getPhasePacksView, isTradeKey, tradesPath, tradesTextAr, TradePackScreen } from '@/modules/trades';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${tradesTextAr.title} · ركيزة` };

// One trade pack in one phase (3.22; design S29.2). The owner and the engineer apply it (the database decides for real: 0045); the
// contractor reads it. Contracts and payments are linked only for those who may see money (decision D11).
export default async function TradePackPage({ params, searchParams }: { params: Promise<{ trade: string }>; searchParams: Promise<{ phase?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('trades'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const [{ trade }, { phase: phaseId }] = await Promise.all([params, searchParams]);
  const phase = project.phases.find((p) => p.id === phaseId);
  if (!phase || !isTradeKey(trade)) notFound();
  const view = (await getPhasePacksView(project.id, phase.id)).find((v) => v.pack.trade === trade);
  if (!view) notFound();
  const { access } = project;
  const canApply = access.canWriteMoney || ((access.role === 'engineer' || access.role === 'contractor') && canWriteArea(access.role as MemberRole, 'checklists'));
  return (
    <>
      <TradePackScreen
        phase={{ id: phase.id, name: phase.name }}
        view={view}
        backHref={tradesPath(phase.id)}
        canApply={canApply}
        checklistHref={view.checklistId ? checklistPath(view.checklistId) : null}
        calculatorsHref={CALCULATORS_PATH}
        contractsHref={access.canSeeMoney ? CONTRACTS_PATH : null}
      />
      <BottomNav active="phases" />
    </>
  );
}
