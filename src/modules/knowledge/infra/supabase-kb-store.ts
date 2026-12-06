import type { SupabaseClient } from '@supabase/supabase-js';
import type { KbStore } from '../application/phase-guide';
import type { KbEntry, KbKind } from '../domain/phase-guide';

// Supabase adapter for the knowledge base (kb_entries, 0001 + 0042). Always used with the signed-in user's client, so RLS
// decides: users read approved entries and, since 0058 (D16), drafts that name their source. The phase guide still asks for
// status = 'approved' (and the domain checks again); only the assistant reads drafts, marked unreviewed.

export interface KbRow {
  id: string;
  phase_position: number | null;
  kind: KbKind;
  title: string;
  content: string;
  source: string | null;
  status: 'draft' | 'approved';
  reviewed_by: string | null;
  reviewed_on: string | null;
  position: number;
}

export const toKbEntry = (r: KbRow): KbEntry => ({
  id: r.id,
  phasePosition: r.phase_position,
  kind: r.kind,
  title: r.title,
  content: r.content,
  source: r.source,
  status: r.status,
  reviewedBy: r.reviewed_by,
  reviewedOn: r.reviewed_on,
  position: r.position,
});

const COLUMNS = 'id, phase_position, kind, title, content, source, status, reviewed_by, reviewed_on, position';

/**
 * The assistant's knowledge (the base is small, ai_scope §4): approved entries and, since 0058 (D16, 6 Dec 2026), drafts that name their
 * source, by phase then part then order. RLS decides what the user reads; the domain marks each draft «غير مراجَعة».
 */
export async function listAssistantEntries(client: SupabaseClient): Promise<KbEntry[]> {
  const { data, error } = await client
    .from('kb_entries')
    .select(COLUMNS)
    .in('status', ['approved', 'draft'])
    .order('phase_position', { ascending: true, nullsFirst: false })
    .order('kind')
    .order('position')
    .returns<KbRow[]>();
  if (error) throw new Error('kb_entries read failed');
  return (data ?? []).map(toKbEntry);
}

export function supabaseKbStore(client: SupabaseClient): KbStore {
  return {
    async listForPhase(phasePosition) {
      const { data, error } = await client
        .from('kb_entries')
        .select('id, phase_position, kind, title, content, source, status, reviewed_by, reviewed_on, position')
        .eq('status', 'approved')
        .eq('phase_position', phasePosition)
        .returns<KbRow[]>();
      if (error) throw new Error('kb_entries read failed');
      return (data ?? []).map(toKbEntry);
    },
  };
}
