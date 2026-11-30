import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getPhaseGuideView, getPhaseVideosView, knowledgeTextAr, PhaseGuideScreen } from '@/modules/knowledge';
import { getMyProject, phasePath, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${knowledgeTextAr.title} · ركيزة` };

// The guide of one phase (3.6 slice 1; FR-KNW-02). The phase comes in the address and must be one of the project's. Every member
// reads it (engineering explanations hold no money). Its entries are tied to the phase's position in the phase template.
// Off with the feature flag 'assistant' (R6, FR-KNW-05).
export default async function GuidePage({ searchParams }: { searchParams: Promise<{ phase?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('assistant'))) notFound();
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { phase: phaseId } = await searchParams;
  const phase = project.phases.find((p) => p.id === phaseId);
  if (!phase) notFound();
  const [guide, videos] = await Promise.all([
    getPhaseGuideView(phase.position),
    // Learning videos (0046), while the flag 'videos' is on.
    isFeatureEnabled('videos').then((on) => (on ? getPhaseVideosView(phase.position) : [])),
  ]);
  return (
    <>
      <PhaseGuideScreen phaseName={phase.name} guide={guide} videos={videos} backHref={phasePath(phase.id)} />
      <BottomNav active="phases" />
    </>
  );
}
