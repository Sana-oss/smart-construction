import { isShareScope, type ShareScope } from '../domain/share-link';
import type {
  SharedChecklist,
  SharedChecklistItem,
  SharedInfo,
  SharedIssue,
  SharedItemResult,
  SharedMaterial,
  SharedMoney,
  SharedPhase,
  SharedPhaseStatus,
  SharedPour,
  SharedTask,
  SharedTaskStatus,
} from '../domain/shared-report';

// Rows of the share_*_v views (0033) -> the page's records. A row with a value the page does not know (a status added later)
// is left out rather than shown wrong. Numbers that are not money stay text where the database sends them as numeric.

type Row = Record<string, unknown>;
const text = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const has = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

const PHASE_STATUSES = ['not_started', 'in_progress', 'closing', 'done', 'blocked'] as const satisfies readonly SharedPhaseStatus[];
const TASK_STATUSES = ['todo', 'doing', 'done'] as const satisfies readonly SharedTaskStatus[];
const RESULTS = ['ok', 'issue', 'na'] as const satisfies readonly SharedItemResult[];
const SEVERITIES = ['minor', 'major', 'critical'] as const;
const ISSUE_STATUSES = ['open', 'in_progress', 'closed'] as const;

export function toSharedInfo(r: Row): SharedInfo | null {
  const scope = Array.isArray(r.scope) ? (r.scope as unknown[]).filter((s): s is ShareScope => isShareScope(s)) : [];
  if (typeof r.name !== 'string' || typeof r.expires_at !== 'string' || !has(['new', 'add_floor'] as const, r.project_type)) return null;
  return { name: r.name, city: text(r.city), projectType: r.project_type, scope, expiresAt: r.expires_at, periodFrom: text(r.period_from), periodTo: text(r.period_to) };
}

export function toSharedMoney(r: Row): SharedMoney | null {
  if (typeof r.budget_lyd !== 'string' || typeof r.spent_lyd !== 'string' || typeof r.spent_before_lyd !== 'string') return null;
  return { budgetLyd: r.budget_lyd, spentLyd: r.spent_lyd, spentBeforeLyd: r.spent_before_lyd, spentInPeriodLyd: text(r.spent_in_period_lyd) };
}

export function toSharedMaterial(r: Row): SharedMaterial | null {
  if (typeof r.id !== 'string' || typeof r.material !== 'string' || typeof r.unit !== 'string') return null;
  if (typeof r.planned_qty !== 'string' || typeof r.waste_pct !== 'string' || typeof r.purchased_qty !== 'string') return null;
  return {
    id: r.id,
    material: r.material,
    unit: r.unit,
    phaseId: text(r.phase_id),
    plannedQty: r.planned_qty,
    wastePct: r.waste_pct,
    purchasedQty: r.purchased_qty,
    countedRemainingQty: text(r.counted_remaining_qty),
    countedAt: text(r.counted_at),
  };
}

export function toSharedPhase(r: Row): SharedPhase | null {
  if (typeof r.id !== 'string' || typeof r.name !== 'string' || typeof r.position !== 'number' || !has(PHASE_STATUSES, r.status)) return null;
  return {
    id: r.id,
    position: r.position,
    name: r.name,
    status: r.status,
    plannedStart: text(r.planned_start),
    plannedEnd: text(r.planned_end),
    actualStart: text(r.actual_start),
    actualEnd: text(r.actual_end),
  };
}

export function toSharedTask(r: Row): SharedTask | null {
  if (typeof r.title !== 'string' || !has(TASK_STATUSES, r.status)) return null;
  return { phaseId: text(r.phase_id), title: r.title, status: r.status, dueDate: text(r.due_date) };
}

export function toSharedChecklist(r: Row): SharedChecklist | null {
  if (typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.kind !== 'string' || typeof r.created_at !== 'string') return null;
  if (!has(['open', 'completed'] as const, r.status) || !has(['unreviewed', 'approved'] as const, r.template_status)) return null;
  return {
    id: r.id,
    phaseId: text(r.phase_id),
    phaseName: text(r.phase_name),
    kind: r.kind,
    title: r.title,
    status: r.status,
    templateStatus: r.template_status,
    createdAt: r.created_at,
    completedAt: text(r.completed_at),
  };
}

export function toSharedItem(r: Row): SharedChecklistItem | null {
  if (typeof r.id !== 'string' || typeof r.checklist_id !== 'string' || typeof r.text !== 'string' || typeof r.position !== 'number') return null;
  if (r.result !== null && !has(RESULTS, r.result)) return null;
  return {
    id: r.id,
    checklistId: r.checklist_id,
    position: r.position,
    text: r.text,
    result: r.result as SharedItemResult | null,
    note: text(r.note),
    responsible: text(r.responsible),
    recheckOn: text(r.recheck_on),
    checkedAt: text(r.checked_at),
    requiresPhoto: r.requires_photo === true,
  };
}

export function toSharedIssue(r: Row): SharedIssue | null {
  if (typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.kind !== 'string' || typeof r.created_at !== 'string') return null;
  if (!has(SEVERITIES, r.severity) || !has(ISSUE_STATUSES, r.status)) return null;
  return {
    id: r.id,
    phaseId: text(r.phase_id),
    kind: r.kind,
    severity: r.severity,
    status: r.status,
    title: r.title,
    location: text(r.location),
    responsible: text(r.responsible),
    description: text(r.description),
    dueOn: text(r.due_on),
    startedAt: text(r.started_at),
    closedAt: text(r.closed_at),
    createdAt: r.created_at,
  };
}

export function toSharedPour(r: Row): SharedPour | null {
  if (typeof r.id !== 'string' || typeof r.poured_on !== 'string' || typeof r.location !== 'string' || typeof r.supplier !== 'string') return null;
  if (typeof r.qty_m3 !== 'string' || typeof r.cube_samples !== 'number' || typeof r.created_at !== 'string') return null;
  return {
    id: r.id,
    phaseId: text(r.phase_id),
    pouredOn: r.poured_on,
    location: r.location,
    qtyM3: r.qty_m3,
    supplier: r.supplier,
    cubeSamples: r.cube_samples,
    mixRef: text(r.mix_ref),
    deliveryRef: text(r.delivery_ref),
    curingUntil: text(r.curing_until),
    formworkOn: text(r.formwork_on),
    curingDoneAt: text(r.curing_done_at),
    formworkDoneAt: text(r.formwork_done_at),
    note: text(r.note),
    createdAt: r.created_at,
  };
}
