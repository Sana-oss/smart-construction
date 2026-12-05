import { redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { ExtraForm, extrasTextAr, EXTRAS_PATH, getContractsView } from '@/modules/finance';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH, StructuralWarning } from '@/modules/projects';
import { isAiSpeechConfigured } from '@/platform/ai/openai-compatible';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../../_shell/BottomNav';

export const metadata = { title: `${extrasTextAr.form.pageTitle} · ركيزة` };

// Add an extra work or change (FR-FIN-10).
export default async function NewExtraPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const contracts = await getContractsView(project.id);
  // Voice fill-in for those who write money, while the flag 'voice' is on (6 Dec 2026).
  const voice = (await isFeatureEnabled('voice')) && project.access.canWriteMoney ? { backup: isAiSpeechConfigured() } : null;
  return (
    <>
      <ExtraForm
        phases={project.phases.map((p) => ({ id: p.id, name: p.name }))}
        contracts={contracts.contracts.map((c) => ({ id: c.id, title: c.title }))}
        today={todayInTripoli()}
        backHref={EXTRAS_PATH}
        // Engineering review §5.3: extra works and changes are where a structural element may be changed.
        notice={<StructuralWarning />}
        voice={voice}
      />
      <BottomNav active="home" />
    </>
  );
}
