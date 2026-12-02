import type { SupabaseClient } from '@supabase/supabase-js';
import type { DesignRefsStore } from '../application/design-refs';
import type { DesignRefs } from '../domain/design-refs';

// Supabase adapter for project_design_refs (0048). Always the signed-in user's client: members read, the owner writes (RLS).

interface Row {
  design_code: string | null;
  code_version: string | null;
  design_engineer: string | null;
  design_office: string | null;
  drawings_ref: string | null;
  drawings_revised_on: string | null;
  updated_at: string;
}

const toRow = (r: DesignRefs) => ({
  design_code: r.designCode,
  code_version: r.codeVersion,
  design_engineer: r.designEngineer,
  design_office: r.designOffice,
  drawings_ref: r.drawingsRef,
  drawings_revised_on: r.drawingsRevisedOn,
});

export function supabaseDesignRefsStore(client: SupabaseClient): DesignRefsStore {
  return {
    async get(projectId) {
      const { data, error } = await client
        .from('project_design_refs')
        .select('design_code, code_version, design_engineer, design_office, drawings_ref, drawings_revised_on, updated_at')
        .eq('project_id', projectId)
        .maybeSingle<Row>();
      if (error) throw new Error('project_design_refs read failed');
      if (!data) return null;
      return {
        designCode: data.design_code,
        codeVersion: data.code_version,
        designEngineer: data.design_engineer,
        designOffice: data.design_office,
        drawingsRef: data.drawings_ref,
        drawingsRevisedOn: data.drawings_revised_on,
        updatedAt: data.updated_at,
      };
    },
    async save(projectId, refs) {
      const { data, error } = await client
        .from('project_design_refs')
        .upsert({ project_id: projectId, ...toRow(refs) }, { onConflict: 'project_id' })
        .select('project_id');
      return !error && (data ?? []).length === 1;
    },
  };
}
