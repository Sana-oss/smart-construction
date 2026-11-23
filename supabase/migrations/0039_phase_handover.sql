-- 0039: phase handover «تسليم المرحلة» (3.23 slice 2; FR-PRJ-06, FR-MAT-07, FR-NTF-01; UC-21; master reference §3.23 a and
-- «التكامل»; owner's decisions of 22 Nov 2026, change register).
--
-- Decisions: the handover list has the five items of the master reference, 'unreviewed' until a named engineer approves
-- them; only the «after photos» item needs a photo. The owner and the engineer create and tick it (area 'checklists', like
-- the other technical lists); the contractor reads it. Finishing a phase («مكتملة») while the handover list is missing or
-- not complete, or while a material line of the phase was never counted, is ALLOWED after the owner confirms (decision D2:
-- warn, confirm, log, never block). The weekly mail adds two lines.
--
-- 1. checklist_templates may hold 'closing' (the kind checklists has allowed since 0001), with ONE seeded template.
-- 2. One handover list per phase (unique index), and it belongs to a phase (private.checklists_guard, same body as 0028
--    plus 'closing').
-- 3. public.create_handover_checklist: the phase's handover list, the same one when it exists (like create_stop_plan).
-- 4. phase_closing_checks (projects' table since 0001, empty): the gaps the owner confirmed, as text. Written ONLY by
--    update_phase_schedule (a transaction-local flag, like checklists): no client writes a "complete" handover itself.
--    Never changed or deleted by the API roles (no policy).
-- 5. public.update_phase_schedule gains p_handover_gaps (dropped and created again, body otherwise unchanged, like 0029):
--    null = the handover was not checked (the feature flag 'handover' is off) and nothing is recorded; an empty list =
--    complete; a non-empty list = finished with these gaps, confirmed by the owner, and audited. Which gaps exist is the
--    app's (quality and materials); the database records what was confirmed.
-- 6. weekly_report_v gets two columns at the end: phases finished in the last seven days without a complete handover, and
--    lines whose latest count shows consumption above the allowed quantity (consumed = purchased − remaining, the same
--    rule as materials/domain/stock-count.ts, written out here because n8n displays only, rule R5).

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.checklist_templates drop constraint checklist_templates_kind_check;
alter table public.checklist_templates add constraint checklist_templates_kind_check
  check (kind in ('hold_point', 'readiness', 'safe_stop', 'closing'));

insert into public.checklist_templates (kind, title, items, source) values
  ('closing', 'تسليم المرحلة',
   '[{"text": "إزالة المخلفات من الموقع", "requires_photo": false},
     {"text": "تنظيف الأرضيات والأسطح", "requires_photo": false},
     {"text": "تجميع المواد المتبقية في مكان آمن", "requires_photo": false},
     {"text": "حماية الأعمال المنجزة (أرضيات، زجاج، أبواب)", "requires_photo": false},
     {"text": "صور «بعد» من زوايا محددة", "requires_photo": true}]'::jsonb,
   'بنود المرجع الرئيسي 3.23 (أ)، بانتظار مراجعة المهندس');

-- 2. -------------------------------------------------------------------------------------------------------------
create unique index checklists_one_handover on public.checklists (project_id, phase_id) where kind = 'closing';

create or replace function private.checklists_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(current_setting('app.creating_checklist', true), '') <> 'yes' then
      raise exception 'a checklist is created from a template (create_checklist)' using errcode = 'check_violation';
    end if;
    if new.kind = 'readiness' and new.phase_id is not null then
      raise exception 'the readiness list belongs to the project, not a phase' using errcode = 'check_violation';
    end if;
    if new.kind in ('hold_point', 'safe_stop', 'closing') and new.phase_id is null then
      raise exception 'a pre-pour checklist, a stop plan or a handover list belongs to a phase' using errcode = 'check_violation';
    end if;
    new.status := 'open';
    new.completed_at := null;
    return new;
  end if;
  if new.project_id is distinct from old.project_id or new.phase_id is distinct from old.phase_id
     or new.template_id is distinct from old.template_id or new.kind is distinct from old.kind
     or new.template_status is distinct from old.template_status or new.created_at is distinct from old.created_at then
    raise exception 'a checklist keeps its project, phase and template' using errcode = 'check_violation';
  end if;
  if (new.status is distinct from old.status or new.completed_at is distinct from old.completed_at)
     and coalesce(current_setting('app.checklist_sync', true), '') <> new.id::text then
    raise exception 'a checklist is completed by checking its items' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- 3. -------------------------------------------------------------------------------------------------------------
create function public.create_handover_checklist(p_project_id uuid, p_phase_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_template public.checklist_templates%rowtype;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_phase_id is null or not exists (
    select 1 from public.phases ph where ph.id = p_phase_id and ph.project_id = p_project_id
  ) then
    raise exception 'the phase does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  select c.id into v_id from public.checklists c
   where c.project_id = p_project_id and c.phase_id = p_phase_id and c.kind = 'closing';
  if found then
    return v_id;
  end if;
  select * into v_template from public.checklist_templates t where t.kind = 'closing' order by t.id limit 1;
  if not found then
    raise exception 'no handover template' using errcode = 'foreign_key_violation';
  end if;

  -- The insert policy decides who may (private.can_write_checklist: 'closing' is the area 'checklists').
  perform set_config('app.creating_checklist', 'yes', true);
  insert into public.checklists (project_id, phase_id, template_id, kind, title, template_status)
  values (p_project_id, p_phase_id, v_template.id, 'closing', v_template.title, v_template.status)
  returning id into v_id;
  insert into public.checklist_items (checklist_id, position, text, requires_photo)
  select v_id, e.ordinality, e.value ->> 'text', coalesce((e.value ->> 'requires_photo')::boolean, false)
  from jsonb_array_elements(v_template.items) with ordinality as e;
  perform set_config('app.creating_checklist', '', true);
  return v_id;
end;
$$;

revoke all on function public.create_handover_checklist(uuid, uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.create_handover_checklist(uuid, uuid) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.create_handover_checklist(uuid, uuid) to authenticated;
  end if;
end $$;

-- 4. -------------------------------------------------------------------------------------------------------------
alter table public.phase_closing_checks
  add column gaps jsonb not null default '[]'::jsonb,
  add constraint phase_closing_checks_gaps check (jsonb_typeof(gaps) = 'array'),
  add constraint phase_closing_checks_result_gaps check ((result = 'complete') = (jsonb_array_length(gaps) = 0)),
  add constraint phase_closing_checks_confirmed check (confirmed_by_owner = (result = 'incomplete_confirmed'));

create index phase_closing_checks_phase_idx on public.phase_closing_checks (project_id, phase_id, created_at desc);

create function private.phase_closing_checks_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if coalesce(current_setting('app.closing_phase', true), '') <> new.phase_id::text then
    raise exception 'a closing check is written when the phase is finished (update_phase_schedule)' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.phases ph where ph.id = new.phase_id and ph.project_id = new.project_id) then
    raise exception 'the phase does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function private.phase_closing_checks_guard() from public;

create trigger phase_closing_checks_guard before insert on public.phase_closing_checks
  for each row execute function private.phase_closing_checks_guard();

-- Read: every member (whether a phase was handed over is not money). Insert: who may write phases (the owner and the old
-- editor), and only through the flag above. No update or delete policy.
drop policy write_phase_closing_checks on public.phase_closing_checks;
create policy insert_phase_closing_checks on public.phase_closing_checks for insert
  with check (private.can_write(project_id));

-- 5. -------------------------------------------------------------------------------------------------------------
drop function public.update_phase_schedule(uuid, text, date, date, date, date, jsonb, jsonb);

create function public.update_phase_schedule(
  p_phase_id uuid,
  p_status text,
  p_planned_start date default null,
  p_planned_end date default null,
  p_actual_start date default null,
  p_actual_end date default null,
  p_start_gaps jsonb default null,
  p_close_open_issues jsonb default null,
  p_handover_gaps jsonb default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_project uuid;
  v_old record;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = 'insufficient_privilege';
  end if;
  if p_actual_start > private.today_tripoli() or p_actual_end > private.today_tripoli() then
    raise exception 'actual dates cannot be after today' using errcode = 'check_violation';
  end if;
  if p_start_gaps is not null and (jsonb_typeof(p_start_gaps) <> 'array' or jsonb_array_length(p_start_gaps) = 0) then
    raise exception 'start gaps must be a non-empty list' using errcode = 'check_violation';
  end if;
  if p_close_open_issues is not null and (jsonb_typeof(p_close_open_issues) <> 'array' or jsonb_array_length(p_close_open_issues) = 0) then
    raise exception 'open issues must be a non-empty list' using errcode = 'check_violation';
  end if;
  -- An empty list is allowed here: it means the handover was checked and nothing is missing.
  if p_handover_gaps is not null and jsonb_typeof(p_handover_gaps) <> 'array' then
    raise exception 'handover gaps must be a list' using errcode = 'check_violation';
  end if;

  -- Read the old values first (only visible rows: RLS), for the audit row.
  select project_id, status, planned_start, planned_end, actual_start, actual_end
    into v_old
    from public.phases where id = p_phase_id;

  update public.phases
     set status = p_status,
         planned_start = p_planned_start,
         planned_end = p_planned_end,
         actual_start = p_actual_start,
         actual_end = p_actual_end
   where id = p_phase_id
  returning project_id into v_project;

  -- No row updated: the phase does not exist, or RLS hid it (not a member, or a member who cannot write).
  if v_project is null then
    raise exception 'phase not found or not allowed' using errcode = 'insufficient_privilege';
  end if;

  perform private.log_audit(v_project, 'phases', 'schedule_updated', jsonb_build_object(
    'phase_id', p_phase_id,
    'old', jsonb_build_object('status', v_old.status, 'planned_start', v_old.planned_start, 'planned_end', v_old.planned_end,
                              'actual_start', v_old.actual_start, 'actual_end', v_old.actual_end),
    'new', jsonb_build_object('status', p_status, 'planned_start', p_planned_start, 'planned_end', p_planned_end,
                              'actual_start', p_actual_start, 'actual_end', p_actual_end)
  ));

  -- FR-PRJ-05 / D2: the owner started the phase knowing these readiness gaps (0027).
  if p_start_gaps is not null and v_old.status = 'not_started' and p_status = 'in_progress' then
    perform private.log_audit(v_project, 'phases', 'start_confirmed_with_gaps', jsonb_build_object(
      'phase_id', p_phase_id, 'gaps', p_start_gaps
    ));
  end if;

  -- FR-QLT-07 / D2: the owner finished the phase knowing these defects are still open.
  if p_close_open_issues is not null and v_old.status <> 'done' and p_status = 'done' then
    perform private.log_audit(v_project, 'phases', 'close_confirmed_with_open_issues', jsonb_build_object(
      'phase_id', p_phase_id, 'open_issues', p_close_open_issues
    ));
  end if;

  -- FR-PRJ-06 / D2: the handover when the phase is finished, in the same transaction.
  if p_handover_gaps is not null and v_old.status <> 'done' and p_status = 'done' then
    perform set_config('app.closing_phase', p_phase_id::text, true);
    insert into public.phase_closing_checks (project_id, phase_id, result, confirmed_by_owner, gaps)
    values (v_project, p_phase_id,
            case when jsonb_array_length(p_handover_gaps) = 0 then 'complete' else 'incomplete_confirmed' end,
            jsonb_array_length(p_handover_gaps) > 0, p_handover_gaps);
    perform set_config('app.closing_phase', '', true);
    if jsonb_array_length(p_handover_gaps) > 0 then
      perform private.log_audit(v_project, 'phases', 'close_confirmed_without_handover', jsonb_build_object(
        'phase_id', p_phase_id, 'gaps', p_handover_gaps
      ));
    end if;
  end if;
end;
$$;

revoke all on function public.update_phase_schedule(uuid, text, date, date, date, date, jsonb, jsonb, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.update_phase_schedule(uuid, text, date, date, date, date, jsonb, jsonb, jsonb) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.update_phase_schedule(uuid, text, date, date, date, date, jsonb, jsonb, jsonb) to authenticated;
  end if;
end $$;

-- 6. -------------------------------------------------------------------------------------------------------------
create or replace view public.weekly_report_v as
  select p.id as project_id,
         p.name as project_name,
         s.email,
         s.weekday,
         private.today_tripoli() - 6 as week_from,
         private.today_tripoli() as week_to,
         (select count(*) from public.expenses e
           where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli()) as expenses_count,
         (select coalesce(sum(e.amount_lyd), 0) from public.expenses e
           where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli())::numeric(14, 3) as expenses_total_lyd,
         (select count(*) from public.phases ph where ph.project_id = p.id and ph.status = 'closing') as phases_closing,
         (select count(*) from public.phases ph
           where ph.project_id = p.id and ph.status <> 'done' and ph.planned_end < private.today_tripoli()) as phases_late,
         (select count(*) from public.issues i where i.project_id = p.id and i.status <> 'closed') as open_issues,
         (select count(*) from public.quantity_items q
           where q.project_id = p.id
             and (select coalesce(sum(pu.qty), 0) from public.purchases pu where pu.quantity_item_id = q.id) > q.planned_qty * (1 + q.waste_pct / 100)) as materials_over,
         (select count(*) from public.price_records pr
           where pr.project_id = p.id and pr.is_quote
             and pr.quote_expires_on between private.today_tripoli() and private.today_tripoli() + 7) as quotes_expiring,
         not exists (select 1 from public.expenses e
                      where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli()) as needs_reminder,
         -- New in 0039 (at the end, so the view can be replaced in place):
         (select count(distinct c.phase_id) from public.phase_closing_checks c
           where c.project_id = p.id and c.result = 'incomplete_confirmed'
             and (c.created_at at time zone 'Africa/Tripoli')::date between private.today_tripoli() - 6 and private.today_tripoli()) as phases_closed_without_handover,
         (select count(*) from public.quantity_items q
            join lateral (select sc.remaining_qty from public.stock_counts sc
                           where sc.quantity_item_id = q.id order by sc.counted_at desc, sc.id desc limit 1) last_count on true
           where q.project_id = p.id
             and (select coalesce(sum(pu.qty), 0) from public.purchases pu where pu.quantity_item_id = q.id) - last_count.remaining_qty
                 > q.planned_qty * (1 + q.waste_pct / 100)) as materials_consumed_over
    from public.projects p
    join public.notification_settings s on s.project_id = p.id
   where p.status = 'active' and s.enabled and s.email is not null
     and s.weekday = private.weekday_code(private.today_tripoli())
     and not exists (select 1 from public.notification_log l
                      where l.project_id = p.id and l.status = 'sent'
                        and (l.sent_at at time zone 'Africa/Tripoli')::date = private.today_tripoli());
