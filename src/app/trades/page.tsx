import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, phasePath, SETUP_DETAILS_PATH } from '@/modules/projects';
import { formatAmount } from '@/shared-kernel';
import { getPhasePacksView, getPhasePlansView, tradesTextAr, TradePacksScreen } from '@/modules/trades';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${tradesTextAr.title} · ركيزة` };

// The trade packs of one phase (3.22; design S29.1). Every member reads them; the phase comes in the address and must be one of the
// project's. Off with the feature flag 'trades' (R6).
export default async function TradesPage({ searchParams }: { searchParams: Promise<{ phase?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('trades'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { phase: phaseId } = await searchParams;
  const phase = project.phases.find((p) => p.id === phaseId);
  if (!phase) notFound();
  const [packs, plans] = await Promise.all([
    getPhasePacksView(project.id, phase.id),
    project.access.canSeeMoney ? getPhasePlansView(project.id, phase.id) : Promise.resolve([]),
  ]);
  // 3.22 slice 2: each pack's estimate, money, for those who may see it (RLS returns nothing to the others anyway).
  const budgets = Object.fromEntries(plans.filter((p) => p.budgetLyd).map((p) => [p.trade, formatAmount(p.budgetLyd!)]));
  return (
    <>
      <TradePacksScreen phase={{ id: phase.id, name: phase.name }} packs={packs} backHref={phasePath(phase.id)} budgets={budgets} />
      <BottomNav active="phases" />
    </>
  );
}
