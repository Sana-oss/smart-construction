import { notFound, redirect } from 'next/navigation';
import { contractPath, CONTRACTS_PATH, getContractsView } from '@/modules/finance';
import { formatAmount } from '@/shared-kernel';
import { canWriteArea, getSignedInUserId, SIGN_IN_PATH, type MemberRole } from '@/modules/identity';
import { CALCULATORS_PATH } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { checklistPath } from '@/modules/quality';
import { getPhasePacksView, getPhasePlansView, isTradeKey, tradesPath, tradesTextAr, TradePackScreen } from '@/modules/trades';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${tradesTextAr.title} · ركيزة` };

// One trade pack in one phase (3.22; design S29.2). The owner and the engineer apply it (the database decides for real: 0045); the
// contractor reads it. Contracts and payments are linked only for those who may see money (decision D11).
export default async function TradePackPage({
  params,
  searchParams,
}: {
  params: Promise<{ trade: string }>;
  searchParams: Promise<{ phase?: string; plan?: string }>;
}) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('trades'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const [{ trade }, { phase: phaseId, plan: planNotice }] = await Promise.all([params, searchParams]);
  const phase = project.phases.find((p) => p.id === phaseId);
  if (!phase || !isTradeKey(trade)) notFound();
  const view = (await getPhasePacksView(project.id, phase.id)).find((v) => v.pack.trade === trade);
  if (!view) notFound();
  const { access } = project;
  const canApply = access.canWriteMoney || ((access.role === 'engineer' || access.role === 'contractor') && canWriteArea(access.role as MemberRole, 'checklists'));
  // 3.22 slice 2 (S29.2): the estimate and the contract, money, for those who may see money only (decision D11).
  let plan = null;
  if (access.canSeeMoney) {
    const [plans, contracts] = await Promise.all([getPhasePlansView(project.id, phase.id), getContractsView(project.id)]);
    const mine = plans.find((p) => p.trade === trade) ?? null;
    const contract = mine?.contractId ? contracts.contracts.find((c) => c.id === mine.contractId) ?? null : null;
    plan = {
      budget: mine?.budgetLyd ? formatAmount(mine.budgetLyd) : null,
      budgetRaw: mine?.budgetLyd ? mine.budgetLyd.toString() : null,
      contract: contract ? { id: contract.id, title: contract.title, href: contractPath(contract.id) } : null,
      contracts: contracts.contracts.map((c) => ({ id: c.id, title: c.title })),
      canEdit: access.canWriteMoney,
      saved: planNotice === 'saved',
    };
  }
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
        plan={plan}
      />
      <BottomNav active="phases" />
    </>
  );
}
