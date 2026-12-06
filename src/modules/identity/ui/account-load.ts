// «حسابي» (FR-ID-10): the signed-in user's name and phone for the page. Server-only, read as the user under RLS. Kept out of
// account-actions.ts on purpose: every function exported from a 'use server' file becomes a callable endpoint.

import { createServerSupabase } from '@/platform/supabase/server';
import { getAccount, type AccountView } from '../application/account';
import { supabaseAccountStore } from '../infra/supabase-account-store';

export async function loadAccount(): Promise<AccountView | null> {
  return getAccount(supabaseAccountStore(await createServerSupabase()));
}
