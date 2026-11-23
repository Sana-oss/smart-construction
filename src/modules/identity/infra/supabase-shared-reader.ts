import type { SupabaseClient } from '@supabase/supabase-js';
import type { SharedReportData } from '../domain/shared-report';
import { toSharedChecklist, toSharedInfo, toSharedIssue, toSharedItem, toSharedMaterial, toSharedMoney, toSharedPhase, toSharedPour, toSharedTask } from './shared-report-rows';

// Reads what a share link shows: the share_*_v views (0033), as the anonymous visitor with the token in x-share-token
// (platform/supabase/share.ts). A view is empty without a valid token, and a section outside the link's scope is empty too,
// so this reader never needs to know the scope: it asks for everything and gets what the link allows.

type Row = Record<string, unknown>;

async function all(supabase: SupabaseClient, view: string, columns: string, order: string): Promise<Row[]> {
  const { data, error, count } = await supabase.from(view).select(columns, { count: 'exact' }).order(order, { ascending: true });
  if (error) throw new Error(`${view} unavailable: ${error.message}`);
  const rows = (data ?? []) as unknown as Row[];
  // Supabase caps a response at 1,000 rows: a partial list would be shown as if it were the whole.
  if (count !== null && rows.length < count) throw new Error(`${view} incomplete: got ${rows.length} of ${count}`);
  return rows;
}

const compact = <T>(rows: (T | null)[]): T[] => rows.filter((r): r is T => r !== null);

/** The data of the link the token opens, or null when the link is not valid (unknown, revoked, expired): never says which. */
export async function readSharedReport(supabase: SupabaseClient): Promise<SharedReportData | null> {
  const info = await all(supabase, 'share_info_v', 'name, city, project_type, scope, expires_at, period_from, period_to', 'name');
  const parsed = info.length === 1 ? toSharedInfo(info[0]) : null;
  if (!parsed) return null;

  const [phases, tasks, checklists, items, issues, pours, money, materials] = await Promise.all([
    all(supabase, 'share_phases_v', 'id, position, name, status, planned_start, planned_end, actual_start, actual_end', 'position'),
    all(supabase, 'share_tasks_v', 'phase_id, title, status, due_date', 'title'),
    all(supabase, 'share_checklists_v', 'id, phase_id, phase_name, kind, title, status, template_status, created_at, completed_at', 'created_at'),
    all(supabase, 'share_checklist_items_v', 'id, checklist_id, position, text, result, note, responsible, recheck_on, checked_at, requires_photo', 'position'),
    all(supabase, 'share_issues_v', 'id, phase_id, kind, severity, status, title, location, responsible, description, due_on, started_at, closed_at, created_at', 'created_at'),
    all(supabase, 'share_pours_v', 'id, phase_id, poured_on, location, qty_m3::text, supplier, cube_samples, mix_ref, delivery_ref, curing_until, formwork_on, curing_done_at, formwork_done_at, note, created_at', 'poured_on'),
    // 0040: money totals and the quantity table (empty without their sections). Numbers as text, never JS numbers.
    all(supabase, 'share_money_v', 'budget_lyd::text, spent_lyd::text, spent_in_period_lyd::text, spent_before_lyd::text', 'budget_lyd'),
    all(supabase, 'share_materials_v', 'id, material, unit, phase_id, planned_qty::text, waste_pct::text, purchased_qty::text, counted_remaining_qty::text, counted_at', 'material'),
  ]);
  return {
    info: parsed,
    phases: compact(phases.map(toSharedPhase)),
    tasks: compact(tasks.map(toSharedTask)),
    checklists: compact(checklists.map(toSharedChecklist)),
    items: compact(items.map(toSharedItem)),
    issues: compact(issues.map(toSharedIssue)),
    pours: compact(pours.map(toSharedPour)),
    money: money.length === 1 ? toSharedMoney(money[0]) : null,
    materials: compact(materials.map(toSharedMaterial)),
  };
}
