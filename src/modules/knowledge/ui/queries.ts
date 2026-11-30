// Reads for Server Components (pages). Server-only: uses the signed-in user's session cookie (RLS applies).

import { createServerSupabase } from '@/platform/supabase/server';
import { getPhaseGuide } from '../application/phase-guide';
import type { PhaseGuide } from '../domain/phase-guide';
import { supabaseKbStore } from '../infra/supabase-kb-store';
import { getItemVideos, getPhaseVideos } from '../application/videos';
import type { LearningVideo } from '../domain/videos';
import { supabaseVideoStore } from '../infra/supabase-video-store';

/** The guide of the phase at this template position (the phase's own `position`). */
export async function getPhaseGuideView(phasePosition: number): Promise<PhaseGuide> {
  return getPhaseGuide(supabaseKbStore(await createServerSupabase()), phasePosition);
}

/** The learning videos of the phase at this template position (0046). */
export async function getPhaseVideosView(phasePosition: number): Promise<LearningVideo[]> {
  return getPhaseVideos(supabaseVideoStore(await createServerSupabase()), phasePosition);
}

/** The learning videos of one item of a project's list: the item of its template at the same position (0046). */
export async function getItemVideosView(templateId: string | null, itemPosition: number): Promise<LearningVideo[]> {
  return getItemVideos(supabaseVideoStore(await createServerSupabase()), templateId, itemPosition);
}
