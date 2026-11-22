import type { SupabaseClient } from '@supabase/supabase-js';
import type { StockCountRow, StockStore } from '../application/stock';
import { complete, mapQuantityError } from './supabase-quantity-store';

// Supabase adapter for the stock count (0038). Always used with the signed-in user's client, so RLS decides (members read;
// the owner and the engineer count; the owner deletes any count, the engineer his own). Only the materials module's table.

interface CountRow {
  id: string;
  quantity_item_id: string;
  phase_id: string | null;
  remaining_qty: string;
  counted_at: string;
  counted_by: string | null;
}

export function toStockCountRow(r: CountRow): StockCountRow {
  return { id: r.id, quantityItemId: r.quantity_item_id, phaseId: r.phase_id, remainingQty: r.remaining_qty, countedAt: r.counted_at, countedBy: r.counted_by };
}

export function supabaseStockStore(supabase: SupabaseClient): StockStore {
  return {
    async listCounts(projectId) {
      // Quantities arrive as text ("::text"), never as JS numbers.
      const { data, error, count } = await supabase
        .from('stock_counts')
        .select('id, quantity_item_id, phase_id, remaining_qty::text, counted_at, counted_by', { count: 'exact' })
        .eq('project_id', projectId)
        .returns<CountRow[]>();
      if (error) throw new Error(`stock counts unavailable: ${error.message}`);
      return complete(data, count, 'stock counts').map(toStockCountRow);
    },

    async recordCount(c) {
      // One database function = one transaction: the count and its stock.counted event (0038).
      const { data, error } = await supabase.rpc('record_stock_count', {
        p_project_id: c.projectId,
        p_quantity_item_id: c.itemId,
        p_remaining_qty: c.remainingQty, // a decimal string; PostgreSQL reads it as numeric
        p_client_op_id: c.clientOpId,
        p_phase_id: c.phaseId,
      });
      if (error) return { status: 'failed', reason: mapQuantityError(error) };
      const row = (Array.isArray(data) ? data[0] : data) as { stock_count_id?: unknown; created?: unknown } | null;
      if (!row || typeof row.stock_count_id !== 'string') return { status: 'failed', reason: 'unavailable' };
      return { status: 'done', id: row.stock_count_id, created: row.created === true };
    },

    async deleteCount(projectId, id) {
      const { data, error } = await supabase.from('stock_counts').delete().eq('project_id', projectId).eq('id', id).select('id');
      if (error) return { status: 'failed', reason: mapQuantityError(error) };
      // RLS hides what one may not delete: 0 rows = not found.
      return (data ?? []).length === 0 ? { status: 'failed', reason: 'not_found' } : { status: 'done' };
    },
  };
}
