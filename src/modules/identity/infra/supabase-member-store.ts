import type { SupabaseClient } from '@supabase/supabase-js';
import type { MemberFailure, MemberOutcome, MemberRow, MemberStore, StoredRole } from '../application/project-members';

// Supabase adapter for the members of a project. Always used with the signed-in OWNER's client: RLS (owner_manages_members) and the
// guard and audit triggers of 0035 are the database's. Names come from project_members_v (the owner's view: no identity numbers).

interface MemberViewRow {
  user_id: string;
  full_name: string;
  role: string;
  can_see_money: boolean;
  created_at: string;
}

const ROLES: readonly StoredRole[] = ['engineer', 'contractor', 'editor', 'viewer'];

export function toMemberRow(r: MemberViewRow): MemberRow {
  return {
    userId: String(r.user_id),
    fullName: String(r.full_name),
    role: (ROLES as readonly string[]).includes(r.role) ? (r.role as StoredRole) : 'viewer',
    canSeeMoney: r.can_see_money === true,
    createdAt: String(r.created_at),
  };
}

/** The database's answer, in words: P0002 = no such account (or not the owner: the same), 23505 = already a member, 23514 = the owner
 *  themselves (or a wrong role), 54000 = ten members, 42501 = not allowed. */
export function memberFailure(error: { code?: string }): MemberFailure {
  switch (error.code) {
    case 'P0002':
      return 'no_account';
    case '23505':
      return 'already_member';
    case '23514':
      return 'is_owner';
    case '54000':
      return 'too_many';
    case '42501':
      return 'not_allowed';
    default:
      return 'unavailable';
  }
}

export function supabaseMemberStore(supabase: SupabaseClient): MemberStore {
  const done: MemberOutcome = { status: 'done' };
  return {
    async list(projectId) {
      const { data, error } = await supabase
        .from('project_members_v')
        .select('user_id, full_name, role, can_see_money, created_at')
        .eq('project_id', projectId)
        .order('created_at');
      if (error) throw new Error(`members unavailable: ${error.message}`);
      return (data ?? []).map((r) => toMemberRow(r as MemberViewRow));
    },

    async add(projectId, loginEmail, role, canSeeMoney) {
      const { error } = await supabase.rpc('add_project_member', {
        p_project_id: projectId,
        p_login_email: loginEmail,
        p_role: role,
        p_can_see_money: canSeeMoney,
      });
      return error ? { status: 'failed', reason: memberFailure(error) } : done;
    },

    async change(projectId, userId, role, canSeeMoney) {
      const { data, error } = await supabase
        .from('project_members')
        .update({ role, can_see_money: canSeeMoney })
        .eq('project_id', projectId)
        .eq('user_id', userId)
        .select('user_id');
      if (error) return { status: 'failed', reason: memberFailure(error) };
      return (data ?? []).length === 1 ? done : { status: 'failed', reason: 'not_allowed' };
    },

    async leave(projectId, userId) {
      // Under RLS (0036): only the caller's own row can be deleted; anything else matches no row.
      const { data, error } = await supabase.from('project_members').delete().eq('project_id', projectId).eq('user_id', userId).select('user_id');
      if (error) return { status: 'failed', reason: memberFailure(error) };
      return (data ?? []).length === 1 ? done : { status: 'failed', reason: 'not_allowed' };
    },

    async remove(projectId, userId) {
      const { data, error } = await supabase.from('project_members').delete().eq('project_id', projectId).eq('user_id', userId).select('user_id');
      if (error) return { status: 'failed', reason: memberFailure(error) };
      return (data ?? []).length === 1 ? done : { status: 'failed', reason: 'not_allowed' };
    },
  };
}
