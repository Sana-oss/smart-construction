import { redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { expenseTextAr as t, getLatestRates, QuickExpenseForm } from '@/modules/finance';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { isAiChatConfigured, isAiSpeechConfigured } from '@/platform/ai/openai-compatible';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { currentPhaseOf, getMyProject, PROJECT_HOME_PATH, SETUP_DETAILS_PATH } from '@/modules/projects';

export const metadata = { title: `${t.pageTitle} · ركيزة` };

// Quick expense (FR-FIN-02, design S14.1). Thin route: the screen lives in the finance module.
// Only for a signed-in owner with a project; anyone else is sent to sign-in or to the wizard.
export default async function NewExpensePage() {
  const userId = await getSignedInUserId();
  if (!userId) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);

  // The form starts on the current phase: the furthest one in progress (an earlier one may be unfinished too).
  const current = currentPhaseOf(project.phases);
  return (
    <QuickExpenseForm
      phases={project.phases.map((p) => ({ id: p.id, name: p.name, current: p.id === current?.id }))}
      today={todayInTripoli()}
      homeHref={PROJECT_HOME_PATH}
      rates={await getLatestRates(project.id)}
      // 3.20: with no signal the expense waits on the phone for this user and project (feature flag 'offline').
      offline={(await isFeatureEnabled('offline')) ? { userId, projectId: project.id } : null}
      // Voice fill-in: offered only when a model is configured on the server and the flag 'voice' is on.
      voice={isAiChatConfigured() && (await isFeatureEnabled('voice')) ? { backup: isAiSpeechConfigured() } : null}
    />
  );
}
