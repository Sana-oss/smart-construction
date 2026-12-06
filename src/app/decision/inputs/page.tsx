import { redirect } from 'next/navigation';
import { ComparisonForm, DECISION_PATH, decisionTextAr, getCompletion, getStoredComparison, parseDollarOverride } from '@/modules/decisions';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { currentPhaseOf, getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { getStopPlanView, protectionCostText, stopPlanPath } from '@/modules/quality';
import { isAiSpeechConfigured } from '@/platform/ai/openai-compatible';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { todayInTripoli } from '@/shared-kernel';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${decisionTextAr.form.pageTitle} · ركيزة` };

// The owner's figures for the three scenarios. The stop plan's protection estimates (3.14) come from quality.
export default async function DecisionInputsPage({ searchParams }: { searchParams: Promise<{ from?: string; usd?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const stored = await getStoredComparison(project.id);
  // FR-DEC-09: «انقل» from the completion forecast. The figure is computed again here (the address carries no amount), for those who
  // may write money, while the forecast flag is on; the owner still sees it in the form and saves it herself.
  const { from, usd } = await searchParams;
  let fromCompletion: string | null = null;
  if (from === 'completion' && project.access.canWriteMoney && (await isFeatureEnabled('forecast'))) {
    const result = await getCompletion(project, todayInTripoli(), parseDollarOverride(usd));
    if (result.ok) fromCompletion = result.cases.expected.total.toFixed(3);
  }
  // 3.14: pausing now protects the current phase; its stop plan's cost estimates fill «الحماية».
  const current = currentPhaseOf(project.phases);
  const plan = current ? await getStopPlanView(project.id, current.id) : null;
  const total = plan ? protectionCostText(plan.protectionCost) : null;
  // Voice «قل التكاليف» for those who write money, while the flag 'voice' is on (6 Dec 2026).
  const voice = (await isFeatureEnabled('voice')) && project.access.canWriteMoney ? { backup: isAiSpeechConfigured() } : null;
  return (
    <>
      <ComparisonForm
        stored={stored?.inputs ?? null}
        phases={project.phases.map((p) => ({ id: p.id, name: p.name }))}
        backHref={DECISION_PATH}
        planProtection={current && total ? { phaseName: current.name, total, href: stopPlanPath(current.id) } : null}
        fromCompletion={fromCompletion}
        voice={voice}
      />
      <BottomNav active="more" />
    </>
  );
}
