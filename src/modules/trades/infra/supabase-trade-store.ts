import type { SupabaseClient } from '@supabase/supabase-js';
import type { ApplyFailure, PackRecord, TradeStore } from '../application/packs';
import { isTradeKey } from '../domain/packs';

// Supabase adapter of the trade packs (trade_templates, 0001 + 0045). Always the signed-in user's client: users read the packs; the
// pack is applied by apply_trade_pack, whose insert the checklists policy allows only to the owner and the engineer.

interface PackRow {
  trade: string;
  title: string | null;
  position: number | null;
  content: { mistakes?: unknown };
  checklist_template_id: string | null;
  status: 'unreviewed' | 'approved';
  reviewed_by: string | null;
  reviewed_on: string | null;
  source: string | null;
}

export function mapApplyError(error: { code?: string }): ApplyFailure {
  switch (error.code) {
    case '42501':
      return 'not_allowed';
    case '23503':
      return 'unknown';
    case '23514':
    case '23505':
      return 'rejected';
    default:
      return 'unavailable';
  }
}

export const toPack = (r: PackRow): PackRecord | null => {
  if (!isTradeKey(r.trade)) return null;
  const mistakes = Array.isArray(r.content?.mistakes) ? r.content.mistakes.filter((m): m is string => typeof m === 'string') : [];
  return {
    trade: r.trade,
    title: r.title ?? r.trade,
    position: r.position ?? 99,
    mistakes,
    checklistTemplateId: r.checklist_template_id,
    status: r.status,
    reviewedBy: r.reviewed_by,
    reviewedOn: r.reviewed_on,
    source: r.source,
  };
};

export function supabaseTradeStore(supabase: SupabaseClient): TradeStore {
  return {
    async listPacks() {
      const { data, error } = await supabase
        .from('trade_templates')
        .select('trade, title, position, content, checklist_template_id, status, reviewed_by, reviewed_on, source')
        .order('position')
        .returns<PackRow[]>();
      if (error) throw new Error(`trade packs unavailable: ${error.message}`);
      return (data ?? []).map(toPack).filter((p): p is PackRecord => p !== null);
    },
    async apply(projectId, phaseId, trade, gaps) {
      const { data, error } = await supabase.rpc('apply_trade_pack', { p_project_id: projectId, p_phase_id: phaseId, p_trade: trade, p_gaps: gaps });
      if (error) return { status: 'failed', reason: mapApplyError(error) };
      return { status: 'done', checklistId: data as string };
    },
  };
}
