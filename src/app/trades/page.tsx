import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, phasePath, SETUP_DETAILS_PATH } from '@/modules/projects';
import { getPhasePacksView, tradesTextAr, TradePacksScreen } from '@/modules/trades';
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
  const packs = await getPhasePacksView(project.id, phase.id);
  return (
    <>
      <TradePacksScreen phase={{ id: phase.id, name: phase.name }} packs={packs} backHref={phasePath(phase.id)} />
      <BottomNav active="phases" />
    </>
  );
}
