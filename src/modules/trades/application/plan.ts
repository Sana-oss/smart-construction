// Use cases: a pack's plan in one phase (3.22 slice 2; design S29.2). The store works with the signed-in user's session: those who
// may see money read it, those who may write money write it (RLS, migration 0050).

import type { Money } from '@/shared-kernel';
import { validatePackPlan, type PackPlan, type PlanErrorCode, type PlanField } from '../domain/plan';
import type { TradeKey } from '../domain/packs';

export interface PlanRecord {
  phaseId: string;
  trade: TradeKey;
  budgetLyd: Money | null;
  contractId: string | null;
}

export interface PlanStore {
  /** The project's plans (empty for a user who may not see money). */
  list(projectId: string): Promise<PlanRecord[]>;
  /** Insert or replace the plan of one pack in one phase; false when the database refused. */
  save(projectId: string, phaseId: string, trade: TradeKey, plan: PackPlan): Promise<boolean>;
}

export async function getPhasePlans(store: PlanStore, projectId: string, phaseId: string): Promise<PlanRecord[]> {
  try {
    return (await store.list(projectId)).filter((p) => p.phaseId === phaseId);
  } catch {
    return [];
  }
}

export type SavePlanResult =
  | { ok: true }
  | { ok: false; kind: 'invalid'; errors: { field: PlanField; code: PlanErrorCode }[] }
  | { ok: false; kind: 'failed' };

/** @param contractIds the project's contracts (finance's public query), the only ones a plan may name. */
export async function savePackPlan(
  store: PlanStore,
  projectId: string,
  phaseId: string,
  trade: TradeKey,
  input: Partial<Record<PlanField, string | null>>,
  contractIds: readonly string[],
): Promise<SavePlanResult> {
  const v = validatePackPlan(input, contractIds);
  if (!v.ok) return { ok: false, kind: 'invalid', errors: v.errors };
  try {
    return (await store.save(projectId, phaseId, trade, v.value)) ? { ok: true } : { ok: false, kind: 'failed' };
  } catch {
    return { ok: false, kind: 'failed' };
  }
}
