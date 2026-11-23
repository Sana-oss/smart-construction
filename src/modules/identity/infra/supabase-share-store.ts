import type { SupabaseClient } from '@supabase/supabase-js';
import type { ShareFailure, ShareLinkRecord, ShareLinkStore } from '../application/share-links';
import { isShareScope } from '../domain/share-link';

// Supabase adapter for the owner's share links (table shared_reports). Always used with the signed-in owner's client, so RLS
// decides (0001: the owner alone); the guard and the audit are the database's (0033). The token hash is never read back.

interface LinkRow {
  id: string;
  label: string | null;
  scope: string[];
  expires_at: string;
  revoked: boolean;
  revoked_at: string | null;
  created_at: string;
  period_from: string | null;
  period_to: string | null;
}

export function toShareLinkRecord(r: LinkRow): ShareLinkRecord {
  return {
    id: r.id,
    label: r.label,
    scope: r.scope.filter(isShareScope),
    expiresAt: r.expires_at,
    revoked: r.revoked,
    revokedAt: r.revoked_at,
    createdAt: r.created_at,
    period: r.period_from && r.period_to ? { from: r.period_from, to: r.period_to } : null,
  };
}

function failure(error: { code?: string }): ShareFailure {
  switch (error.code) {
    case '42501':
      return 'not_allowed';
    case '23514':
    case '23505':
    case '23503':
      return 'rejected';
    default:
      return 'unavailable';
  }
}

export function supabaseShareStore(supabase: SupabaseClient): ShareLinkStore {
  return {
    async list(projectId) {
      const { data, error } = await supabase
        .from('shared_reports')
        .select('id, label, scope, expires_at, revoked, revoked_at, created_at, period_from, period_to')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .returns<LinkRow[]>();
      if (error) throw new Error(`share links unavailable: ${error.message}`);
      return (data ?? []).map(toShareLinkRecord);
    },

    async add(l) {
      const { error } = await supabase.from('shared_reports').insert({
        project_id: l.projectId,
        created_by: l.createdBy,
        token_hash: l.tokenHash,
        expires_at: l.expiresAt,
        label: l.label,
        scope: l.scope,
        period_from: l.period?.from ?? null,
        period_to: l.period?.to ?? null,
      });
      return error ? { status: 'failed', reason: failure(error) } : { status: 'done' };
    },

    async revoke(projectId, id) {
      const { data, error } = await supabase
        .from('shared_reports')
        .update({ revoked: true })
        .eq('id', id)
        .eq('project_id', projectId)
        .eq('revoked', false)
        .select('id');
      if (error) return { status: 'failed', reason: failure(error) };
      return data && data.length === 1 ? { status: 'done' } : { status: 'failed', reason: 'not_found' };
    },
  };
}
