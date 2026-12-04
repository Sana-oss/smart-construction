import type { SupabaseClient } from '@supabase/supabase-js';
import type { MarketMaterial, MarketPrice, PriceBasis, SourceKind } from '../domain/market';
import type { MarketFailure, MarketStore, PendingSuggestion } from '../application/market';
import { complete } from './supabase-quantity-store';

// Supabase adapter for market materials, the review queue and market prices (0052). Always the signed-in user's client: RLS
// decides who sees the queue and who writes (reviewers only). Approving a suggestion is an UPDATE of its status; the database
// itself then writes the price (trigger of 0052), so this adapter never writes market_material_prices.

export function mapMarketError(error: { code?: string; message?: string }): MarketFailure {
  switch (error.code) {
    case '42501':
      return 'not_allowed';
    case '23505':
      return 'duplicate';
    case '23503':
    case '23514': // includes "a reviewed suggestion never changes"
    case '23502':
    case '22003':
    case '22007':
      return 'rejected';
    default:
      return 'unavailable';
  }
}

interface PriceRow {
  material_id: string;
  price_lyd: string;
  city: string | null;
  observed_on: string;
  source_kind: SourceKind;
  source_url: string | null;
  source_place: string | null;
  price_basis: PriceBasis | null;
  approved_at: string;
}

interface SuggestionRow {
  id: string;
  material_id: string;
  price_lyd: string;
  city: string | null;
  observed_on: string;
  source_kind: SourceKind;
  source_url: string | null;
  source_place: string | null;
  price_basis: PriceBasis | null;
  note: string | null;
  suggested_at: string;
}

export function supabaseMarketStore(supabase: SupabaseClient): MarketStore {
  return {
    async isReviewer() {
      // RLS (0052) shows a user only their own row: any row means "I am a reviewer"; none (or not signed in) means not.
      const { data, error } = await supabase.from('market_reviewers').select('user_id').limit(1);
      if (error) throw new Error(`market reviewers unavailable: ${error.message}`);
      return (data ?? []).length > 0;
    },

    async listMaterials() {
      const { data, error, count } = await supabase.from('market_materials').select('id, name, unit', { count: 'exact' }).returns<MarketMaterial[]>();
      if (error) throw new Error(`market materials unavailable: ${error.message}`);
      return complete(data, count, 'market materials');
    },

    async listPrices(materialIds) {
      if (materialIds.length === 0) return [];
      // Prices arrive as text ("::text"), never as JS numbers.
      const { data, error, count } = await supabase
        .from('market_material_prices')
        .select('material_id, price_lyd::text, city, observed_on, source_kind, source_url, source_place, price_basis, approved_at', { count: 'exact' })
        .in('material_id', [...materialIds])
        .returns<PriceRow[]>();
      if (error) throw new Error(`market prices unavailable: ${error.message}`);
      return complete(data, count, 'market prices').map(
        (r): MarketPrice => ({
          materialId: r.material_id,
          priceLyd: r.price_lyd,
          city: r.city,
          observedOn: r.observed_on,
          sourceKind: r.source_kind,
          sourceUrl: r.source_url,
          sourcePlace: r.source_place,
          priceBasis: r.price_basis,
          approvedAt: r.approved_at,
        }),
      );
    },

    async listPending() {
      const { data, error, count } = await supabase
        .from('market_price_suggestions')
        .select('id, material_id, price_lyd::text, city, observed_on, source_kind, source_url, source_place, price_basis, note, suggested_at', { count: 'exact' })
        .eq('status', 'pending')
        .order('suggested_at', { ascending: true })
        .returns<SuggestionRow[]>();
      if (error) throw new Error(`price suggestions unavailable: ${error.message}`);
      return complete(data, count, 'price suggestions').map(
        (r): PendingSuggestion => ({
          id: r.id,
          materialId: r.material_id,
          priceLyd: r.price_lyd,
          city: r.city,
          observedOn: r.observed_on,
          sourceKind: r.source_kind,
          sourceUrl: r.source_url,
          sourcePlace: r.source_place,
          priceBasis: r.price_basis,
          note: r.note,
          suggestedAt: r.suggested_at,
        }),
      );
    },

    async addMaterial(m) {
      const { data, error } = await supabase.from('market_materials').insert({ name: m.name, unit: m.unit }).select('id').single();
      if (error) return { status: 'failed', reason: mapMarketError(error) };
      return { status: 'done', id: (data as { id: string }).id };
    },

    async addSuggestion(s) {
      const { data, error } = await supabase
        .from('market_price_suggestions')
        .insert({
          material_id: s.materialId,
          price_lyd: s.priceLyd, // a decimal string; PostgreSQL reads it as numeric
          city: s.city,
          observed_on: s.observedOn,
          source_kind: s.sourceKind,
          source_url: s.sourceUrl,
          source_place: s.sourcePlace,
          price_basis: s.priceBasis,
          note: s.note,
        })
        .select('id')
        .single();
      if (error) return { status: 'failed', reason: mapMarketError(error) };
      return { status: 'done', id: (data as { id: string }).id };
    },

    async review(id, decision, approvedPriceLyd) {
      const change = decision === 'approved' && approvedPriceLyd !== null ? { status: decision, approved_price_lyd: approvedPriceLyd } : { status: decision };
      const { data, error } = await supabase.from('market_price_suggestions').update(change).eq('id', id).eq('status', 'pending').select('id');
      if (error) return { status: 'failed', reason: mapMarketError(error) };
      // 0 rows: not a reviewer (RLS hides the queue), or already reviewed by the other reviewer.
      return (data ?? []).length === 0 ? { status: 'failed', reason: 'not_found' } : { status: 'done', id };
    },

    async linkItem(projectId, itemId, marketMaterialId) {
      const { data, error } = await supabase
        .from('quantity_items')
        .update({ market_material_id: marketMaterialId })
        .eq('project_id', projectId)
        .eq('id', itemId)
        .select('id');
      if (error) return { status: 'failed', reason: mapMarketError(error) };
      return (data ?? []).length === 0 ? { status: 'failed', reason: 'not_found' } : { status: 'done', id: itemId };
    },
  };
}
