-- 0034: several projects per owner, with archive and restore (3.2 «مشاريعي» S08.1, FR-ID-05; owner's decision D11 of 21 Nov 2026).
--
-- Before: one project per owner (0006 checked inside create_first_project, 0007 added the unique index projects_one_per_owner).
-- Now an owner may have several, but at most FIVE ACTIVE at once (archived ones do not count). The limit lives in the database, so a
-- direct insert or a restore cannot skip it (the same number is MAX_ACTIVE_PROJECTS in the projects domain).
--
-- 1. The unique index goes, and create_first_project stops refusing a second project (the limit guard below does the counting).
-- 2. Guard (security invoker, before insert / before update of status): a project becomes ACTIVE (new, or restored) only while the owner
--    has fewer than five active ones. An advisory lock per owner makes two requests at the same moment count one after the other.
-- 3. Audit (after update of status): archiving and restoring are logged, with private.log_audit, the only writer of audit_log.
-- Archived projects are not deleted: the owner's RLS is unchanged, the weekly report already reads active projects only (0001), and
-- the app opens active projects only.

-- 1. -------------------------------------------------------------------------------------------------------------
drop index public.projects_one_per_owner;

create or replace function public.create_first_project(
  p_name text,
  p_city text,
  p_project_type text,
  p_building_area_m2 numeric,
  p_total_budget_lyd numeric,
  p_available_now_lyd numeric,
  p_spent_before_lyd numeric,
  p_contingency_pct numeric,
  p_phases jsonb,
  p_over_budget_confirmed boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_project uuid;
begin
  if v_owner is null then
    raise exception 'sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_phases is null or jsonb_typeof(p_phases) <> 'array' or jsonb_array_length(p_phases) = 0 then
    raise exception 'phases are required' using errcode = 'check_violation';
  end if;

  insert into public.projects (owner_id, name, city, project_type, building_area_m2, total_budget_lyd,
                               contingency_pct, spent_before_lyd, available_now_lyd, available_as_of)
  values (v_owner, p_name, p_city, p_project_type, p_building_area_m2, p_total_budget_lyd,
          p_contingency_pct, p_spent_before_lyd, p_available_now_lyd,
          (now() at time zone 'Africa/Tripoli')::date)
  returning id into v_project;

  insert into public.phases (project_id, position, name, status)
  select v_project, (p ->> 'position')::int, p ->> 'name', p ->> 'status'
  from jsonb_array_elements(p_phases) as p;

  -- Decision D2: spending above the budget is allowed after an explicit confirmation, and the confirmation is logged.
  if p_over_budget_confirmed then
    perform private.log_audit(v_project, 'projects', 'over_budget_confirmed',
      jsonb_build_object('total_budget_lyd', p_total_budget_lyd, 'spent_before_lyd', p_spent_before_lyd));
  end if;

  return v_project;
end;
$$;

-- 2. -------------------------------------------------------------------------------------------------------------
create function private.projects_limit_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status <> 'active') then
    perform pg_advisory_xact_lock(hashtextextended('projects:' || new.owner_id::text, 0));
    if (select count(*) from public.projects p where p.owner_id = new.owner_id and p.status = 'active') >= 5 then
      raise exception 'at most 5 active projects per owner' using errcode = '54000';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.projects_limit_guard() from public;
create trigger projects_limit_guard before insert or update of status on public.projects
  for each row execute function private.projects_limit_guard();

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.projects_status_audit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform private.log_audit(new.id, 'projects', case when new.status = 'archived' then 'archived' else 'restored' end,
    jsonb_build_object('row_id', new.id, 'name', new.name));
  return null;
end;
$$;

revoke all on function private.projects_status_audit() from public;
create trigger projects_status_audit after update of status on public.projects
  for each row when (old.status is distinct from new.status) execute function private.projects_status_audit();
