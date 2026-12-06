import type { SupabaseClient } from '@supabase/supabase-js';
import type { AccountStore } from '../application/account';

// «حسابي» (FR-ID-10), as the signed-in user under RLS (policy own_profile): only their own profile row is read or written, and
// only full_name (migration 0005 grants UPDATE on that column alone). The identity document columns are never selected.
export function supabaseAccountStore(supabase: SupabaseClient): AccountStore {
  return {
    async read() {
      const { data, error } = await supabase.auth.getUser();
      const user = data.user;
      if (error || !user) return null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle<{ full_name: string | null }>();
      return { fullName: profile?.full_name ?? null, loginEmail: user.email ?? null };
    },

    async saveFullName(fullName) {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return false;
      // .select('id'): RLS turns a refused update into "no row", not an error, so the returned row is the proof it was saved.
      const { data: rows, error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', data.user.id).select('id');
      return !error && (rows?.length ?? 0) === 1;
    },
  };
}
