import type { SupabaseClient } from '@supabase/supabase-js';
import { currentPhaseOf, type PhaseStatus } from '../domain/phase-plan';
import type { ProjectStatus } from '../domain/project-choice';
import { projectAccess } from '../domain/project-access';
import type { ProjectType } from '../domain/project-setup';
import type { MyProject, ProjectGateway, ProjectPhase, ProjectSummary, SetStatusOutcome, TemplatePhase } from '../application/project-gateway';

// Supabase adapter for the projects module. Always used with the signed-in user's client: RLS decides what is visible.
// Money columns come back from PostgREST as numbers or strings depending on size; they are turned into strings here
// and only ever handled as Decimal in the domain.

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const strOrNull = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));

interface PhaseRow {
  id: string;
  position: number;
  name: string;
  status: PhaseStatus;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
}

/** Row -> phase. Dates arrive as "YYYY-MM-DD" text (PostgreSQL date), never as JS Date objects. */
export function toProjectPhase(p: PhaseRow): ProjectPhase {
  return {
    id: String(p.id),
    position: Number(p.position),
    name: String(p.name),
    status: p.status,
    plannedStart: p.planned_start,
    plannedEnd: p.planned_end,
    actualStart: p.actual_start,
    actualEnd: p.actual_end,
  };
}

export function supabaseProjectGateway(supabase: SupabaseClient): ProjectGateway {
  return {
    async phaseTemplate(): Promise<TemplatePhase[]> {
      const { data, error } = await supabase
        .from('phase_templates')
        .select('position, name, description, status')
        .order('position');
      if (error) throw new Error(`phase template unavailable: ${error.message}`);
      return (data ?? []).map((r) => ({
        position: Number(r.position),
        name: String(r.name),
        description: r.description === null ? null : String(r.description),
        status: r.status === 'approved' ? 'approved' : 'unreviewed',
      }));
    },

    async activeProjectIds(): Promise<string[]> {
      // Through the header view (every member can read it): the projects they own and those they were invited to.
      const { data, error } = await supabase.from('project_header_v').select('id').eq('status', 'active').order('created_at');
      if (error) throw new Error(`projects unavailable: ${error.message}`);
      return (data ?? []).map((r) => String(r.id));
    },

    async projectById(id: string): Promise<MyProject | null> {
      // The header first: every member reads it, and it says what the caller is (role, money).
      const { data: header, error: headerError } = await supabase
        .from('project_header_v')
        .select('id, name, city, project_type, my_role, can_see_money')
        .eq('id', id)
        .eq('status', 'active')
        .maybeSingle();
      if (headerError) throw new Error(`project unavailable: ${headerError.message}`);
      if (!header) return null;
      const access = projectAccess(header.my_role, header.can_see_money === true);

      if (!access.canSeeMoney) {
        // A member without money cannot read the project row (its budget columns): the header and the phases are all there is.
        const { data: ph, error: phError } = await supabase
          .from('phases')
          .select('id, position, name, status, planned_start, planned_end, actual_start, actual_end')
          .eq('project_id', id);
        if (phError) throw new Error(`phases unavailable: ${phError.message}`);
        return {
          access,
          id: String(header.id),
          name: String(header.name),
          city: strOrNull(header.city),
          projectType: header.project_type as ProjectType,
          buildingAreaM2: null,
          totalBudgetLyd: '0.000',
          spentBeforeLyd: '0.000',
          contingencyPct: '0.00',
          availableNowLyd: null,
          availableAsOf: null,
          phases: ((ph ?? []) as PhaseRow[]).map(toProjectPhase).sort((a, b) => a.position - b.position),
        };
      }

      const { data, error } = await supabase
        .from('projects')
        .select(
          'id, name, city, project_type, building_area_m2, total_budget_lyd, spent_before_lyd, contingency_pct, available_now_lyd, available_as_of, phases(id, position, name, status, planned_start, planned_end, actual_start, actual_end)',
        )
        .eq('id', id)
        .eq('status', 'active')
        .maybeSingle();
      if (error) throw new Error(`project unavailable: ${error.message}`);
      if (!data) return null;
      return {
        access,
        id: String(data.id),
        name: String(data.name),
        city: strOrNull(data.city),
        projectType: data.project_type as ProjectType,
        buildingAreaM2: strOrNull(data.building_area_m2),
        totalBudgetLyd: str(data.total_budget_lyd),
        spentBeforeLyd: str(data.spent_before_lyd),
        contingencyPct: str(data.contingency_pct),
        availableNowLyd: strOrNull(data.available_now_lyd),
        availableAsOf: strOrNull(data.available_as_of),
        phases: ((data.phases ?? []) as PhaseRow[]).map(toProjectPhase).sort((a, b) => a.position - b.position),
      };
    },

    async listProjects(): Promise<ProjectSummary[]> {
      const { data, error } = await supabase
        .from('project_header_v')
        .select('id, name, city, status, created_at, my_role, can_see_money')
        .order('created_at');
      if (error) throw new Error(`projects unavailable: ${error.message}`);
      const rows = data ?? [];
      // The phase in progress of each project (the phases are readable by every member).
      const phases = new Map<string, { position: number; status: PhaseStatus; name: string }[]>();
      if (rows.length > 0) {
        const { data: ph, error: e2 } = await supabase
          .from('phases')
          .select('project_id, position, name, status')
          .in('project_id', rows.map((r) => String(r.id)))
          .eq('status', 'in_progress');
        if (e2) throw new Error(`phases unavailable: ${e2.message}`);
        for (const p of ph ?? []) {
          const key = String(p.project_id);
          phases.set(key, [...(phases.get(key) ?? []), { position: Number(p.position), status: p.status as PhaseStatus, name: String(p.name) }]);
        }
      }
      const out: ProjectSummary[] = rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        city: strOrNull(r.city),
        status: r.status === 'archived' ? 'archived' : 'active',
        currentPhaseName: currentPhaseOf(phases.get(String(r.id)) ?? [])?.name ?? null,
        createdAt: String(r.created_at),
        myRole: projectAccess(r.my_role, r.can_see_money === true).role,
      }));
      return [...out.filter((p) => p.status === 'active'), ...out.filter((p) => p.status === 'archived')];
    },

    async setProjectStatus(id: string, status: ProjectStatus): Promise<SetStatusOutcome> {
      // Runs under RLS: only the owner changes a project; a stranger's update matches no row. The database refuses a sixth active one.
      const { data, error } = await supabase.from('projects').update({ status }).eq('id', id).select('id');
      if (error) {
        if (error.code === '54000') return { status: 'failed', reason: 'too_many_projects' };
        if (error.code === '42501') return { status: 'failed', reason: 'not_allowed' };
        return { status: 'failed', reason: 'unavailable' };
      }
      return (data ?? []).length === 1 ? { status: 'updated' } : { status: 'failed', reason: 'not_allowed' };
    },

    async updatePhaseSchedule(phaseId, s, startGaps = null, closeOpenIssues = null, handoverGaps = null) {
      // One database function = one transaction: the phase and its audit row (0010). Runs under RLS.
      const { error } = await supabase.rpc('update_phase_schedule', {
        p_phase_id: phaseId,
        p_status: s.status,
        p_planned_start: s.plannedStart,
        p_planned_end: s.plannedEnd,
        p_actual_start: s.actualStart,
        p_actual_end: s.actualEnd,
        // 0027: what the owner confirmed when starting with readiness gaps (FR-PRJ-05), or null.
        p_start_gaps: startGaps && startGaps.length > 0 ? startGaps : null,
        // 0029: the open defects the owner confirmed when finishing the phase (FR-QLT-07), or null.
        p_close_open_issues: closeOpenIssues && closeOpenIssues.length > 0 ? closeOpenIssues : null,
        // 0039: the handover when the phase is finished (FR-PRJ-06): null = not checked, [] = complete, else the confirmed gaps.
        p_handover_gaps: handoverGaps,
      });
      if (!error) return { status: 'updated' };
      if (error.code === '42501') return { status: 'failed', reason: 'not_allowed' };
      if (error.code === '23514' || error.code === '22007' || error.code === '22008') return { status: 'failed', reason: 'rejected' };
      return { status: 'failed', reason: 'unavailable' };
    },

    async createFirstProject(p) {
      // One database function = one transaction: project, phases and the audit row are saved together (0006).
      const { data, error } = await supabase.rpc('create_first_project', {
        p_name: p.name,
        p_city: p.city,
        p_project_type: p.projectType,
        p_building_area_m2: p.buildingAreaM2,
        p_total_budget_lyd: p.totalBudgetLyd,
        p_available_now_lyd: p.availableNowLyd,
        p_spent_before_lyd: p.spentBeforeLyd,
        p_contingency_pct: p.contingencyPct,
        p_phases: p.phases,
        p_over_budget_confirmed: p.overBudgetConfirmed,
      });
      if (error) {
        if (error.code === '54000') return { status: 'failed', reason: 'too_many_projects' };
        if (error.code === '42501') return { status: 'failed', reason: 'not_signed_in' };
        return { status: 'failed', reason: 'unavailable' };
      }
      return { status: 'created', projectId: String(data) };
    },
  };
}
