import { readMoneyInput, type Money } from '@/shared-kernel';

// A trade pack's plan in one phase (3.22 slice 2; design S29.2): the owner's estimated budget and the contract the pack is done under.
// Pure. The estimate is money (Decimal, never a JS number) typed by the owner; it is NOT a budget line (owner's decision of 1 Dec 2026).
// The contract must be one of the project's own contracts (the app passes their ids; finance owns them).

export type PlanField = 'budgetLyd' | 'contractId';
export type PlanErrorCode = 'invalid_number' | 'too_large' | 'unknown_contract';

export interface PackPlan {
  budgetLyd: Money | null;
  contractId: string | null;
}

export function validatePackPlan(
  input: Partial<Record<PlanField, string | null>>,
  contractIds: readonly string[],
): { ok: true; value: PackPlan } | { ok: false; errors: { field: PlanField; code: PlanErrorCode }[] } {
  const errors: { field: PlanField; code: PlanErrorCode }[] = [];
  let budgetLyd: Money | null = null;
  if ((input.budgetLyd ?? '').trim() !== '') {
    const r = readMoneyInput(input.budgetLyd, { allowZero: true });
    if (r.ok) budgetLyd = r.value;
    else errors.push({ field: 'budgetLyd', code: r.code === 'too_large' ? 'too_large' : 'invalid_number' });
  }
  const contractId = (input.contractId ?? '').trim().toLowerCase() || null;
  if (contractId !== null && !contractIds.map((c) => c.toLowerCase()).includes(contractId)) errors.push({ field: 'contractId', code: 'unknown_contract' });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { budgetLyd, contractId } };
}
