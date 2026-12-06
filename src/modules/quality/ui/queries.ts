// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { createServerSupabase } from '@/platform/supabase/server';
import { supabaseFileStore } from '@/platform/supabase/storage';
import {
  getChecklistCounts,
  getChecklistDetail,
  getPhaseChecklists,
  getReadiness,
  getHandover,
  getStopPlan,
  type ChecklistDetail,
  type ChecklistWithProgress,
  type ReadinessView,
  type HandoverView,
  type StopPlanView,
  type TemplateRecord,
} from '../application/checklists';
import { checklistProgress } from '../domain/checklist';
import { supabaseChecklistStore } from '../infra/supabase-checklist-store';
import { handoverTextAr, readinessTextAr } from './messages.ar';

const store = async () => supabaseChecklistStore(await createServerSupabase());

export async function getPhaseChecklistsView(projectId: string, phaseId: string): Promise<ChecklistWithProgress[]> {
  return getPhaseChecklists(await store(), projectId, phaseId);
}

export async function getChecklistCountsView(projectId: string): Promise<Record<string, { count: number; open: number }>> {
  return getChecklistCounts(await store(), projectId);
}

export async function getChecklistDetailView(projectId: string, checklistId: string): Promise<ChecklistDetail | null> {
  return getChecklistDetail(await store(), projectId, checklistId);
}

/** The templates a phase's pre-pour checklist can copy (not the project's readiness template, 3.15). */
export async function getChecklistTemplates(): Promise<TemplateRecord[]> {
  return (await (await store()).listTemplates()).filter((t) => t.kind === 'hold_point');
}

/** Every list template with its items' text (all kinds), for the assistant's references (D16, 6 Dec 2026). Read only. */
export async function getAllChecklistTemplates(): Promise<TemplateRecord[]> {
  return (await store()).listTemplates();
}

/** A short-lived link to an item's photo (NFR-SEC-03: private bucket), or null when it is not readable. */
export async function getCheckPhotoUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const urls = await supabaseFileStore(await createServerSupabase()).signedUrls([path], 10 * 60);
  return urls.get(path) ?? null;
}

/** The project's readiness list and its gaps (3.15). */
export async function getReadinessView(projectId: string): Promise<ReadinessView> {
  return getReadiness(await store(), projectId);
}

/**
 * What the gate shows when a phase starts (FR-PRJ-05), one line per gap. With no list yet, that is the one gap.
 * Empty = ready. Formatted here (quality's own words) so the app passes plain text to the projects module.
 */
export async function getReadinessGapsAr(projectId: string): Promise<string[]> {
  const view = await getReadiness(await store(), projectId);
  if (!view.detail) return [readinessTextAr.notCreated];
  return view.gaps.map((g) => readinessTextAr.gap(g.text, g.state));
}

/** A phase's stop plan and the owner's protection cost estimates (3.14). */
export async function getStopPlanView(projectId: string, phaseId: string): Promise<StopPlanView> {
  return getStopPlan(await store(), projectId, phaseId);
}

/** For the phase page's link: each phase's stop plan, if any, with «x من y». */
export async function getStopPlanProgress(projectId: string): Promise<Record<string, { checked: number; total: number }>> {
  const s = await store();
  const lists = (await s.listChecklists(projectId)).filter((l) => l.kind === 'safe_stop' && l.phaseId);
  const out: Record<string, { checked: number; total: number }> = {};
  for (const l of lists) {
    const d = await getChecklistDetail(s, projectId, l.id);
    if (d) out[l.phaseId!] = { checked: d.progress.checked, total: d.progress.total };
  }
  return out;
}

/** A phase's handover list (3.23). */
export async function getHandoverView(projectId: string, phaseId: string): Promise<HandoverView> {
  return getHandover(await store(), projectId, phaseId);
}

/** FR-PRJ-06: what is missing in the phase's handover list, one line, for the warning when the phase is finished. Empty = nothing. */
export async function getHandoverGapsAr(projectId: string, phaseId: string): Promise<string[]> {
  const { gap } = await getHandover(await store(), projectId, phaseId);
  if (gap === null) return [];
  return [gap.kind === 'not_created' ? handoverTextAr.gapNotCreated : handoverTextAr.gapIncomplete(gap.checked, gap.total)];
}

/** For the phase page's link: each phase's handover list, if any, with «x من y». */
export async function getHandoverProgress(projectId: string): Promise<Record<string, { checked: number; total: number }>> {
  const s = await store();
  const [lists, items] = await Promise.all([s.listChecklists(projectId), s.listItems(projectId)]);
  const out: Record<string, { checked: number; total: number }> = {};
  for (const l of lists) {
    if (l.kind !== 'closing' || !l.phaseId) continue;
    const p = checklistProgress(items.filter((i) => i.checklistId === l.id));
    out[l.phaseId] = { checked: p.checked, total: p.total };
  }
  return out;
}

/** One trade pack list (3.22) with its progress, for the trades module (L3), which never reads the checklists table itself. */
export interface TradeListView {
  id: string;
  phaseId: string;
  templateId: string;
  title: string;
  checked: number;
  total: number;
  complete: boolean;
}

/** Every trade pack list of the project (all phases: the plaster rule looks at the whole project, FR-TRD-03). */
export async function getTradeListsView(projectId: string): Promise<TradeListView[]> {
  const s = await store();
  const [lists, items] = await Promise.all([s.listChecklists(projectId), s.listItems(projectId)]);
  const out: TradeListView[] = [];
  for (const l of lists) {
    if (l.kind !== 'trade' || !l.phaseId || !l.templateId) continue;
    const p = checklistProgress(items.filter((i) => i.checklistId === l.id));
    out.push({ id: l.id, phaseId: l.phaseId, templateId: l.templateId, title: l.title, checked: p.checked, total: p.total, complete: p.complete });
  }
  return out;
}
