import type { SupabaseClient } from '@supabase/supabase-js';
import type { SiteLocationStore } from '../application/site-location';

// Supabase adapter for project_site (0060). Always the signed-in user's client: members read, the owner writes (RLS).
// numeric columns may come back as numbers or strings; Number() reads both.

interface Row {
  latitude: number | string;
  longitude: number | string;
  updated_at: string;
}

export function supabaseSiteLocationStore(client: SupabaseClient): SiteLocationStore {
  return {
    async get(projectId) {
      const { data, error } = await client
        .from('project_site')
        .select('latitude, longitude, updated_at')
        .eq('project_id', projectId)
        .maybeSingle<Row>();
      if (error) throw new Error('project_site read failed');
      if (!data) return null;
      return { latitude: Number(data.latitude), longitude: Number(data.longitude), updatedAt: data.updated_at };
    },
    async save(projectId, site) {
      const { data, error } = await client
        .from('project_site')
        .upsert({ project_id: projectId, latitude: site.latitude, longitude: site.longitude }, { onConflict: 'project_id' })
        .select('project_id');
      return !error && (data ?? []).length === 1;
    },
    async remove(projectId) {
      const { data, error } = await client.from('project_site').delete().eq('project_id', projectId).select('project_id');
      return !error && (data ?? []).length === 1;
    },
  };
}
