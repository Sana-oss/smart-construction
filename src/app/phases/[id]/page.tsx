import { notFound, redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { documentsOfPhasePath, documentsTextAr, filesCountAr, getProjectDocuments } from '@/modules/documents';
import { getPhaseGuideView, getPhaseVideosView, knowledgeTextAr, phaseGuidePath, videoTextAr } from '@/modules/knowledge';
import { getAppliedPackCount, tradesPath, tradesTextAr } from '@/modules/trades';
import { getMyProject, getProjectTasks, PhaseDetail, PHASES_PATH, SETUP_DETAILS_PATH } from '@/modules/projects';
import {
  checklistTextAr,
  concretePath,
  concreteTextAr,
  getChecklistCountsView,
  getConcreteLogView,
  getHandoverProgress,
  getOpenIssueCounts,
  getStopPlanProgress,
  handoverPath,
  handoverTextAr,
  issuesPath,
  issueTextAr,
  openCountAr,
  phaseChecklistsPath,
  stopPlanPath,
  stopPlanTextAr,
} from '@/modules/quality';
import { isAiSpeechConfigured } from '@/platform/ai/openai-compatible';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: 'المرحلة · ركيزة' };

// One phase: its progress and tasks (FR-PRJ-04, design S10.1/S10.2). Only phases of the owner's own project are
// found (RLS); any other id gives "page not found", whether it exists or not.
export default async function PhasePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);

  const { id } = await params;
  const phase = project.phases.find((p) => p.id === id);
  if (!phase) notFound();

  const [allTasks, documents, checklists, stopPlans, issues, concrete, handoverOn, handovers, guideOn, tradesOn, videosOn] = await Promise.all([
    getProjectTasks(project.id),
    getProjectDocuments(project.id),
    getChecklistCountsView(project.id),
    getStopPlanProgress(project.id),
    getOpenIssueCounts(project.id),
    getConcreteLogView(project.id, id),
    isFeatureEnabled('handover'),
    getHandoverProgress(project.id),
    isFeatureEnabled('assistant'),
    isFeatureEnabled('trades'),
    isFeatureEnabled('videos'),
  ]);
  // 3.6 (FR-KNW-02): the phase guide, from the knowledge module, while the flag 'assistant' is on.
  const guide = guideOn ? await getPhaseGuideView(phase.position) : null;
  // Learning videos (0046) are on the guide page; the row says how many.
  const videoCount = guideOn && videosOn ? (await getPhaseVideosView(phase.position)).length : 0;
  // 3.22 (design S10.1 «حزم التشطيب»): how many packs are applied to this phase, from the trades module.
  const packs = tradesOn ? await getAppliedPackCount(project.id, phase.id) : null;
  const tasks = allTasks.filter((t) => t.phaseId === phase.id);
  // Design S10.4: the phase's documents, from the documents module (projects may not import it).
  const phaseDocs = documents.filter((d) => d.phaseId === phase.id).length;
  // Design S10.1 «قائمة الفحص»: the phase's pre-pour checklists, from the quality module (3.12).
  const lists = checklists[phase.id];
  const links = [
    ...(guide
      ? [
          {
            label: knowledgeTextAr.phaseLink.title,
            note: [guide.count > 0 ? knowledgeTextAr.phaseLink.count(guide.count) : knowledgeTextAr.phaseLink.none, ...(videoCount > 0 ? [videoTextAr.count(videoCount)] : [])].join(' · '),
            href: phaseGuidePath(phase.id),
          },
        ]
      : []),
    {
      label: checklistTextAr.phaseLink.title,
      note: lists ? checklistTextAr.phaseLink.count(lists.count, lists.open) : checklistTextAr.phaseLink.none,
      href: phaseChecklistsPath(phase.id),
    },
    // Design S10.1 «نقاط التوقف الآمنة» (3.14): the phase's stop plan.
    // (the stop plan holds funding and costs: money, so only for those who may see money; decision D11, slice 3)
    ...(project.access.canSeeMoney
      ? [
          {
            label: stopPlanTextAr.phaseLink.title,
            note: stopPlans[phase.id] ? stopPlanTextAr.phaseLink.plan(stopPlans[phase.id].checked, stopPlans[phase.id].total) : stopPlanTextAr.phaseLink.none,
            href: stopPlanPath(phase.id),
          },
        ]
      : []),
    // 3.23 (FR-PRJ-06): the phase's handover list, while the feature flag 'handover' is on.
    ...(handoverOn
      ? [
          {
            label: handoverTextAr.phaseLink.title,
            note: handovers[phase.id] ? handoverTextAr.phaseLink.progress(handovers[phase.id].checked, handovers[phase.id].total) : handoverTextAr.phaseLink.none,
            href: handoverPath(phase.id),
          },
        ]
      : []),
    // Design S10.1 «حزم التشطيب» (3.22): the trade packs of the phase, while the flag 'trades' is on.
    ...(packs
      ? [
          {
            label: tradesTextAr.phaseLink.title,
            note: packs.applied > 0 ? tradesTextAr.phaseLink.count(packs.applied, packs.total) : tradesTextAr.phaseLink.none,
            href: tradesPath(phase.id),
          },
        ]
      : []),
    // Design S28.1 (3.17): the phase's defects.
    // Design S10.1 «سجل الخرسانة» (3.13): the phase's pours.
    { label: concreteTextAr.phaseLink.title, note: concreteTextAr.log.count(concrete.count), href: concretePath(phase.id) },
    { label: issueTextAr.phaseLink.title, note: openCountAr(issues.byPhase[phase.id] ?? 0), href: issuesPath(phase.id) },
    { label: documentsTextAr.list.phaseTitle, note: filesCountAr(phaseDocs), href: documentsOfPhasePath(phase.id) },
  ];
  return (
    <>
      <PhaseDetail
        phase={phase}
        tasks={tasks}
        today={todayInTripoli()}
        backHref={PHASES_PATH}
        links={links}
        canManage={project.access.isOwner}
        // Voice fill-in of a new task for members who plan the work (not the viewer), while the flag 'voice' is on (6 Dec 2026).
        taskVoice={(await isFeatureEnabled('voice')) && project.access.role !== 'viewer' ? { backup: isAiSpeechConfigured() } : null}
      />
      <BottomNav active="phases" />
    </>
  );
}
