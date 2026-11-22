'use server';

// The readiness gate (3.15; FR-PRJ-05; owner's decision of 20 Nov 2026). In the app layer because it uses two modules:
// projects (the phase) and quality (the readiness list), and projects may not import quality (rule R2).
// Starting a phase («لم تبدأ» -> «قيد التنفيذ») while the readiness list has gaps is allowed (decision D2: never block),
// but the form shows the gaps first and asks; the confirmation and the gaps go to the audit log in the same transaction
// as the start (0027). Any other change of the phase saves as before.
// Finishing a phase («مكتملة») asks the same way about open defects (FR-QLT-07, quality) and, while the feature flag
// 'handover' is on, about the handover (FR-PRJ-06, 3.23): the handover list (quality) and the lines never counted
// (materials). Both questions come together, so the owner confirms once per warning in one round. The handover result,
// complete or confirmed with its gaps, is recorded with the phase in one transaction (0039).

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  getMyProject,
  isPhaseClose,
  isPhaseStart,
  phasePath,
  readPhaseForm,
  savePhaseSchedule,
  type PhaseFormState,
  type PhaseStatus,
} from '@/modules/projects';
import { getUncountedLinesOfPhaseAr } from '@/modules/materials';
import { getHandoverGapsAr, getOpenIssuesOfPhaseAr, getReadinessGapsAr } from '@/modules/quality';
import { isFeatureEnabled } from '@/platform/feature-flags';

const STATUSES: PhaseStatus[] = ['not_started', 'in_progress', 'closing', 'done', 'blocked'];

export async function savePhaseWithGateAction(phaseId: string, _prev: PhaseFormState, form: FormData): Promise<PhaseFormState> {
  const values = readPhaseForm(form);
  const project = await getMyProject();
  const phase = project?.phases.find((p) => p.id === phaseId);
  let startGaps: string[] | null = null;
  if (project && phase && STATUSES.includes(values.status as PhaseStatus) && isPhaseStart(phase.status, values.status as PhaseStatus)) {
    const gaps = await getReadinessGapsAr(project.id);
    if (gaps.length > 0) {
      if (form.get('startConfirmed') !== 'yes') return { startGaps: gaps, values };
      startGaps = gaps;
    }
  }
  // FR-QLT-07 (3.17): finishing a phase with open defects asks first, the same way (D2).
  let closeOpenIssues: string[] | null = null;
  // FR-PRJ-06 (3.23): null = not checked (flag off); [] = nothing missing; else the gaps the owner confirmed.
  let handoverGaps: string[] | null = null;
  if (project && phase && STATUSES.includes(values.status as PhaseStatus) && isPhaseClose(phase.status, values.status as PhaseStatus)) {
    const [open, handover] = await Promise.all([
      getOpenIssuesOfPhaseAr(project.id, phase.id),
      (async () => {
        if (!(await isFeatureEnabled('handover'))) return null;
        const [list, counts] = await Promise.all([getHandoverGapsAr(project.id, phase.id), getUncountedLinesOfPhaseAr(project.id, phase.id)]);
        return [...list, ...counts];
      })(),
    ]);
    const askIssues = open.length > 0 && form.get('closeConfirmed') !== 'yes';
    const askHandover = handover !== null && handover.length > 0 && form.get('handoverConfirmed') !== 'yes';
    if (askIssues || askHandover) {
      return {
        closeOpenIssues: open.length > 0 ? open : undefined,
        handoverGaps: handover && handover.length > 0 ? handover : undefined,
        startGaps: startGaps ?? undefined,
        values,
      };
    }
    if (open.length > 0) closeOpenIssues = open;
    handoverGaps = handover;
  }
  const failed = await savePhaseSchedule(phaseId, values, startGaps, closeOpenIssues, handoverGaps);
  if (failed) return failed;
  revalidatePath('/', 'layout');
  redirect(phasePath(phaseId));
}
