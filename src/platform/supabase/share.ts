import { createClient } from '@supabase/supabase-js';
import { publicEnv } from '../env';

/**
 * Supabase client for the PUBLIC share page (3.11, FR-ID-04). The visitor has no account: it is the anon role, recognized
 * only by the link's token, which travels in the header x-share-token. The database hashes it and answers only through the
 * share_*_v views (0033). No cookie, no session kept, and the service-role key is never used (architecture rule R7/R8).
 * A new client for every request, never shared: the token belongs to one visitor.
 */
export function createShareSupabase(token: string) {
  const { supabaseUrl, supabaseKey } = publicEnv();
  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { 'x-share-token': token } },
  });
}
