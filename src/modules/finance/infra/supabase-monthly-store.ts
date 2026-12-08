import type { SupabaseClient } from '@supabase/supabase-js';
import type { MonthlySpendingStore } from '../application/monthly-spending';

// Supabase adapter for the «الصرف شهرًا بشهر» chart (S15.1). Always used with the signed-in user's client, so RLS decides
// what is visible. Reads only the finance module's own table: expenses.

export function supabaseMonthlyStore(supabase: SupabaseClient): MonthlySpendingStore {
  return {
    async expensesIn(projectId, range) {
      // Amounts arrive as text, never as JS numbers (data rules).
      const { data, error, count } = await supabase
        .from('expenses')
        .select('paid_on, amount_lyd::text', { count: 'exact' })
        .eq('project_id', projectId)
        .gte('paid_on', range.from)
        .lt('paid_on', range.to)
        .returns<{ paid_on: string; amount_lyd: string }[]>();
      if (error) throw new Error(`expenses unavailable: ${error.message}`);
      const rows = data ?? [];
      // Supabase caps a response at 1,000 rows: fewer rows than the count would give a short column.
      if (count !== null && rows.length < count) throw new Error(`expenses incomplete: got ${rows.length} of ${count}`);
      return rows.map((r) => ({ paidOn: r.paid_on, amountLyd: r.amount_lyd }));
    },
  };
}
