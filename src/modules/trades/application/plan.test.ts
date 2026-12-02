import { describe, expect, it } from 'vitest';
import type { PackPlan } from '../domain/plan';
import { getPhasePlans, savePackPlan, type PlanRecord, type PlanStore } from './plan';

const PROJECT = '0b9d3c1a-2e4f-4a6b-8c7d-9e0f1a2b3c4d';
const PHASE = '7f1c0d2e-5b8a-4c3d-9e6f-1a2b3c4d5e6f';
const OTHER = '8a2d1e3f-6c9b-4d4e-8f70-2b3c4d5e6f70';
const CONTRACT = '11111111-1111-4111-8111-111111111111';

function fakeStore(allowed = true) {
  const rows: PlanRecord[] = [];
  const store: PlanStore = {
    list: async () => rows,
    async save(_p, phaseId, trade, plan: PackPlan) {
      if (!allowed) return false;
      const i = rows.findIndex((r) => r.phaseId === phaseId && r.trade === trade);
      const row = { phaseId, trade, ...plan };
      if (i >= 0) rows[i] = row;
      else rows.push(row);
      return true;
    },
  };
  return store;
}

describe('pack plans (3.22 slice 2)', () => {
  it('saves one plan per pack and phase, and reads those of the phase', async () => {
    const store = fakeStore();
    await savePackPlan(store, PROJECT, PHASE, 'plumbing', { budgetLyd: '15000' }, []);
    await savePackPlan(store, PROJECT, PHASE, 'plumbing', { budgetLyd: '16000', contractId: CONTRACT }, [CONTRACT]);
    await savePackPlan(store, PROJECT, OTHER, 'plaster', { budgetLyd: '9000' }, []);
    const plans = await getPhasePlans(store, PROJECT, PHASE);
    expect(plans.map((p) => [p.trade, p.budgetLyd?.toFixed(0), p.contractId])).toEqual([['plumbing', '16000', CONTRACT]]);
  });

  it('does not reach the store with invalid values, and reports a refusal', async () => {
    expect(await savePackPlan(fakeStore(), PROJECT, PHASE, 'plumbing', { contractId: CONTRACT }, [])).toEqual({
      ok: false,
      kind: 'invalid',
      errors: [{ field: 'contractId', code: 'unknown_contract' }],
    });
    expect(await savePackPlan(fakeStore(false), PROJECT, PHASE, 'plumbing', {}, [])).toEqual({ ok: false, kind: 'failed' });
  });

  it('reads nothing when the store fails', async () => {
    const broken: PlanStore = { list: () => Promise.reject(new Error('down')), save: () => Promise.reject(new Error('down')) };
    expect(await getPhasePlans(broken, PROJECT, PHASE)).toEqual([]);
  });
});
