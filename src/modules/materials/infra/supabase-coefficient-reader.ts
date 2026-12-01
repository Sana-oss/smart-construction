import Decimal from 'decimal.js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CoefficientReader } from '../application/calculators';
import type { StoredCoefficient } from '../domain/calculators';

// Reads the calculator coefficients (migrations 0023 and 0047) with the signed-in user's client: RLS lets signed-in users read
// them. Values arrive as text, never as JS numbers, and become Decimals.

interface CoefficientRow {
  key: string;
  value: string;
  status: 'unreviewed' | 'approved';
  source: string;
  reviewed_by: string | null;
  reviewed_on: string | null;
}

const toStored = (row: CoefficientRow): StoredCoefficient => ({
  value: new Decimal(row.value),
  status: row.status,
  source: row.source,
  reviewedBy: row.reviewed_by,
  reviewedOn: row.reviewed_on,
});

export function supabaseCoefficientReader(supabase: SupabaseClient): CoefficientReader {
  async function read(keys: string[]): Promise<CoefficientRow[]> {
    const { data, error } = await supabase
      .from('calc_coefficients')
      .select('key, value::text, status, source, reviewed_by, reviewed_on')
      .in('key', keys)
      .returns<CoefficientRow[]>();
    if (error) throw new Error(`coefficient unavailable: ${error.message}`);
    return data ?? [];
  }

  return {
    async rebarCoefficient() {
      const row = (await read(['rebar_kg_per_m_divisor']))[0];
      if (!row) return null;
      const c = toStored(row);
      return { divisor: c.value, status: c.status, source: c.source, reviewedBy: c.reviewedBy, reviewedOn: c.reviewedOn };
    },

    // The mortar pair (0047): both rows, or null and no number on the screen.
    async mortarCoefficients() {
      const rows = await read(['mortar_dry_volume_factor', 'cement_bulk_density_kg_m3']);
      const dry = rows.find((r) => r.key === 'mortar_dry_volume_factor');
      const density = rows.find((r) => r.key === 'cement_bulk_density_kg_m3');
      return dry && density ? { dryFactor: toStored(dry), cementDensity: toStored(density) } : null;
    },
  };
}
