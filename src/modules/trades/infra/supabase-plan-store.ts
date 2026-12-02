import { money, toDb } from '@/shared-kernel';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PlanRecord, PlanStore } from '../application/plan';
import { isTradeKey } from '../domain/packs';

// Supabase adapter for trade_pack_plans (0050). The signed-in user's client: RLS lets those who may see money read and those who may
// write money write. Money travels as text and becomes a Decimal.

interface Row {
  phase_id: string;
  trade: string;
  budget_lyd: string | null;
  contract_id: string | null;
}

export function supabasePlanStore(client: SupabaseClient): PlanStore {
  return {
    async list(projectId) {
      const { data, error } = await client
        .from('trade_pack_plans')
        .select('phase_id, trade, budget_lyd::text, contract_id')
        .eq('project_id', projectId)
        .returns<Row[]>();
      if (error) throw new Error('trade_pack_plans read failed');
      return (data ?? []).flatMap((r): PlanRecord[] =>
        isTradeKey(r.trade)
          ? [{ phaseId: r.phase_id, trade: r.trade, budgetLyd: r.budget_lyd === null ? null : money(r.budget_lyd), contractId: r.contract_id }]
          : [],
      );
    },
    async save(projectId, phaseId, trade, plan) {
      const { data, error } = await client
        .from('trade_pack_plans')
        .upsert(
          {
            project_id: projectId,
            phase_id: phaseId,
            trade,
            budget_lyd: plan.budgetLyd === null ? null : toDb(plan.budgetLyd),
            contract_id: plan.contractId,
          },
          { onConflict: 'project_id,phase_id,trade' },
        )
        .select('id');
      return !error && (data ?? []).length === 1;
    },
  };
}
