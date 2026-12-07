import type { SupabaseClient } from '@supabase/supabase-js';
import type { SupportRow, SupportStore } from '../application/support';
import { isSupportKind } from '../domain/support';

// Supabase adapter for support_requests (0061). Always the signed-in user's client: the sender and time are stamped by the database,
// and a user reads only their own messages (RLS).

interface Row {
  kind: string;
  message: string;
  created_at: string;
}

export function supabaseSupportStore(client: SupabaseClient): SupportStore {
  return {
    async add(projectId, kind, message) {
      const { error } = await client.from('support_requests').insert({ project_id: projectId, kind, message });
      if (!error) return 'saved';
      // RK429: the database's hourly limit (0062). Anything else is a refusal (RLS) or a check.
      return error.code === 'RK429' ? 'rate_limited' : 'refused';
    },
    async listMine(limit) {
      const { data, error } = await client
        .from('support_requests')
        .select('kind, message, created_at')
        .order('created_at', { ascending: false })
        .limit(limit)
        .returns<Row[]>();
      if (error) throw new Error('support_requests read failed');
      return (data ?? []).flatMap((r): SupportRow[] => (isSupportKind(r.kind) ? [{ kind: r.kind, message: r.message, createdAt: r.created_at }] : []));
    },
  };
}
