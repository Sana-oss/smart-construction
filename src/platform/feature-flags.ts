import { cache } from 'react';
import { createServerSupabase } from './supabase/server';

// Feature flags (architecture rule R6; table feature_flags, migration 0001; rows 'offline' and 'handover' since 0006).
// A part built on internal analysis rather than proven demand (3.20 offline, 3.23 stock count and handover) can be switched
// off without rebuilding anything: set its row to false in the database and its screens and links disappear.
// Read with the signed-in user's client (any signed-in user may read the flags). A missing row means ON (the column's
// default); a read error means OFF, so a broken read never shows a half-working part.

// 'voice' (27 Nov 2026): voice fill-in of the quick expense; since 6 Dec 2026 also of a price (/prices/new), a defect (/issues/new)
// and a pour (/concrete/new); and a purchase, a cash movement, a contract, a contract payment, an extra work and a task; and the
// scenario costs (/decision/inputs). No row is needed (missing = on); insert ('voice', false) to switch it off.
// 'assistant' (28 Nov 2026, FR-KNW-05): the knowledge base and the assistant (3.6). Same rule: no row = on; ('assistant', false) = off.
// 'trades' (29 Nov 2026): the trade packs (3.22). Same rule: no row = on; ('trades', false) = off.
// 'videos' (30 Nov 2026): the learning videos (0046). Same rule: no row = on; ('videos', false) = off.
// 'tour' (2 Dec 2026): the guided tour «جولة في التطبيق» (phase B of docs/ai_agent_audit.md). Same rule: no row = on; ('tour', false) = off.
// 'forecast' (3 Dec 2026, D13, FR-DEC-06): the price forecast and the weekly market-rate job. Row inserted ON by migration 0051;
// ('forecast', false) switches both off.
export type FeatureFlag = 'offline' | 'handover' | 'voice' | 'assistant' | 'trades' | 'videos' | 'tour' | 'forecast';

export const isFeatureEnabled = cache(async (flag: FeatureFlag): Promise<boolean> => {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from('feature_flags').select('enabled').eq('module', flag).maybeSingle<{ enabled: boolean }>();
  if (error) return false;
  return data ? data.enabled : true;
});
