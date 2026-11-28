// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { createServerSupabase } from '@/platform/supabase/server';
import { getPhaseGuide } from '../application/phase-guide';
import type { PhaseGuide } from '../domain/phase-guide';
import { supabaseKbStore } from '../infra/supabase-kb-store';

/** The guide of the phase at this template position (the phase's own `position`). */
export async function getPhaseGuideView(phasePosition: number): Promise<PhaseGuide> {
  return getPhaseGuide(supabaseKbStore(await createServerSupabase()), phasePosition);
}
