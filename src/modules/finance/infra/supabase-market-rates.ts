import type { SupabaseClient } from '@supabase/supabase-js';
import type { DatedValue } from '@/shared-kernel';

// Reads the global market_rates table (0051) with the signed-in user's client: RLS lets every signed-in user read it, nobody write.
// The rate arrives as text (4 places), never a JS number.

interface MarketRateRow {
  observed_on: string;
  lyd_per_unit: string;
}

/** Every stored day of one currency and kind of rate, oldest first. */
export async function readMarketRates(supabase: SupabaseClient, currency: string, rateType: 'parallel' | 'official'): Promise<DatedValue[]> {
  const { data, error, count } = await supabase
    .from('market_rates')
    .select('observed_on, lyd_per_unit::text', { count: 'exact' })
    .eq('currency', currency)
    .eq('rate_type', rateType)
    .order('observed_on', { ascending: true })
    .returns<MarketRateRow[]>();
  if (error) throw new Error(`market rates unavailable: ${error.message}`);
  const rows = data ?? [];
  if (count !== null && rows.length < count) throw new Error(`market rates incomplete: got ${rows.length} of ${count}`);
  return rows.map((r) => ({ date: r.observed_on, value: r.lyd_per_unit }));
}
