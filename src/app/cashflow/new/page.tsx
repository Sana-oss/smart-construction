import { redirect } from 'next/navigation';
import { CASHFLOW_PATH, cashflowTextAr, MovementForm } from '@/modules/finance';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isAiSpeechConfigured } from '@/platform/ai/openai-compatible';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${cashflowTextAr.form.pageTitle} · ركيزة` };

// Add an obligation or an expected income (design S16.2).
export default async function NewMovementPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  // Voice fill-in for those who write money, while the flag 'voice' is on (6 Dec 2026).
  const voice = (await isFeatureEnabled('voice')) && project.access.canWriteMoney ? { backup: isAiSpeechConfigured() } : null;
  return (
    <>
      <MovementForm backHref={CASHFLOW_PATH} voice={voice} />
      <BottomNav active="more" />
    </>
  );
}
