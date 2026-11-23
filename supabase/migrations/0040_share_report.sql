-- 0040: the share report «مشاركة تقرير» (design S05.1, S06.1; FR-ID-04, UC-28; owner's decisions of 23 Nov 2026, change register).
--
-- The read-only share link of 0033 gains what the designed report screens show:
--   * two sections: 'materials' (the quantity table: planned, bought and the latest count, never a price or a supplier) and 'money'
--     (TOTALS only: the approved budget, spent so far, spent in the period; never an expense, a contract, a price or a payee).
--     'money' reverses the owner's decision of 21 Nov 2026 «the link never shows money»: it is off by default and the app asks the
--     owner to confirm it for each link;
--   * a period (one month): the state stays «now» (phases, tasks, materials, totals) and the period limits the ACTIVITY shown:
--     checklists created or checked in it, defects opened or closed in it, pours poured in it, and the money spent in it. A link
--     without a period shows everything, as before (the links made under 0033 keep working unchanged).
-- Photos stay out (owner's decision: not in this slice). Nothing here uses the service role, and no table is opened to anon.
--
-- 1. shared_reports: period_from / period_to (both or neither; one calendar month at most); the scope may hold the two new sections.
-- 2. The guard (0033) also keeps the period from changing; the audit also records it.
-- 3. private.share_period_from() / share_period_to(): the presented link's period (null without one), granted to anon like the four
--    functions of 0033 (a view's functions are checked on the caller).
-- 4. share_info_v gains the period (two columns at the end); the checklist, item, defect and pour views apply it.
-- 5. Two new views, each gated by its section: share_money_v and share_materials_v.
-- 6. Grants: anon reads the views and nothing else.

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.shared_reports
  add column period_from date,
  add column period_to date,
  add constraint shared_reports_period_valid check (
    (period_from is null and period_to is null)
    or (period_from is not null and period_to is not null and period_to >= period_from and period_to <= period_from + 30)
  ),
  drop constraint shared_reports_scope_valid,
  add constraint shared_reports_scope_valid check (
    cardinality(scope) between 1 and 6
    and scope <@ array['phases', 'checklists', 'issues', 'concrete', 'materials', 'money']::text[]
  );

-- 2. -------------------------------------------------------------------------------------------------------------
create or replace function private.shared_reports_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.created_by is distinct from auth.uid() then
      raise exception 'a share link is made by the one who is signed in' using errcode = 'check_violation';
    end if;
    if new.revoked or new.revoked_at is not null then
      raise exception 'a share link is made active' using errcode = 'check_violation';
    end if;
  else
    if new.project_id is distinct from old.project_id
       or new.token_hash is distinct from old.token_hash
       or new.scope is distinct from old.scope
       or new.period_from is distinct from old.period_from
       or new.period_to is distinct from old.period_to
       or new.expires_at is distinct from old.expires_at
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'only the label and the revocation of a share link can change' using errcode = 'check_violation';
    end if;
    if new.revoked and not old.revoked then
      new.revoked_at := now();
    elsif new.revoked_at is distinct from old.revoked_at then
      raise exception 'the revocation time is the server''s' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create or replace function private.shared_reports_audit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' and not exists (select 1 from public.projects p where p.id = old.project_id) then
    return null;
  end if;
  if tg_op = 'INSERT' then
    perform private.log_audit(new.project_id, 'shared_reports', 'created', jsonb_build_object(
      'row_id', new.id, 'label', new.label, 'scope', to_jsonb(new.scope), 'expires_at', new.expires_at,
      'period_from', new.period_from, 'period_to', new.period_to
    ));
  elsif tg_op = 'UPDATE' then
    if new.revoked and not old.revoked then
      perform private.log_audit(new.project_id, 'shared_reports', 'revoked', jsonb_build_object('row_id', new.id, 'label', new.label));
    end if;
  else
    perform private.log_audit(old.project_id, 'shared_reports', 'deleted', jsonb_build_object(
      'row_id', old.id, 'label', old.label, 'scope', to_jsonb(old.scope)
    ));
  end if;
  return null;
end;
$$;

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.share_period_from()
returns date
language sql
stable
security definer
set search_path = ''
as $$ select (private.share_link()).period_from; $$;

create function private.share_period_to()
returns date
language sql
stable
security definer
set search_path = ''
as $$ select (private.share_link()).period_to; $$;

revoke all on function private.share_period_from() from public;
revoke all on function private.share_period_to() from public;

-- A date of an event in Libya (timestamps are stored in UTC).
create function private.share_in_period(p_day date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.share_period_from() is null or p_day between private.share_period_from() and private.share_period_to();
$$;
revoke all on function private.share_in_period(date) from public;

-- 4. -------------------------------------------------------------------------------------------------------------
create or replace view public.share_info_v with (security_barrier = true) as
  select p.name, p.city, p.project_type, private.share_scope() as scope, private.share_expiry() as expires_at,
         private.share_period_from() as period_from, private.share_period_to() as period_to
    from public.projects p
   where p.id = private.share_project();

-- Checklists created in the period, or with an item checked in it (all of them without a period).
create or replace view public.share_checklists_v with (security_barrier = true) as
  select c.id, c.phase_id, ph.name as phase_name, c.kind, c.title, c.status, c.template_status, c.created_at, c.completed_at
    from public.checklists c
    left join public.phases ph on ph.id = c.phase_id
   where c.project_id = private.share_project() and private.share_has('checklists')
     and c.kind in ('hold_point', 'concrete', 'closing', 'trade')
     and (private.share_in_period((c.created_at at time zone 'Africa/Tripoli')::date)
          or exists (select 1 from public.checklist_items i2
                      where i2.checklist_id = c.id and i2.checked_at is not null
                        and private.share_in_period((i2.checked_at at time zone 'Africa/Tripoli')::date)));

-- The items of the checklists shown above (a checklist is shown whole).
create or replace view public.share_checklist_items_v with (security_barrier = true) as
  select i.id, i.checklist_id, i.position, i.text, i.result, i.note, i.responsible, i.recheck_on, i.checked_at, i.requires_photo
    from public.checklist_items i
    join public.checklists c on c.id = i.checklist_id
   where c.project_id = private.share_project() and private.share_has('checklists')
     and c.kind in ('hold_point', 'concrete', 'closing', 'trade')
     and (private.share_in_period((c.created_at at time zone 'Africa/Tripoli')::date)
          or exists (select 1 from public.checklist_items i2
                      where i2.checklist_id = c.id and i2.checked_at is not null
                        and private.share_in_period((i2.checked_at at time zone 'Africa/Tripoli')::date)));

-- Defects opened or closed in the period.
create or replace view public.share_issues_v with (security_barrier = true) as
  select s.id, s.phase_id, s.kind, s.severity, s.status, s.title, s.location, s.responsible, s.description, s.due_on,
         s.started_at, s.closed_at, s.created_at
    from public.issues s
   where s.project_id = private.share_project() and private.share_has('issues')
     and (private.share_in_period((s.created_at at time zone 'Africa/Tripoli')::date)
          or (s.closed_at is not null and private.share_in_period((s.closed_at at time zone 'Africa/Tripoli')::date)));

-- Pours poured in the period.
create or replace view public.share_pours_v with (security_barrier = true) as
  select o.id, o.phase_id, o.poured_on, o.location, o.qty_m3, o.supplier, o.cube_samples, o.mix_ref, o.delivery_ref,
         o.curing_until, o.formwork_on, o.curing_done_at, o.formwork_done_at, o.note, o.created_at
    from public.concrete_pours o
   where o.project_id = private.share_project() and private.share_has('concrete')
     and private.share_in_period(o.poured_on);

-- 5. -------------------------------------------------------------------------------------------------------------
-- Money TOTALS only (owner's decision of 23 Nov 2026). Numbers are read here; the percentage is the app's (finance domain).
create view public.share_money_v with (security_barrier = true) as
  select p.total_budget_lyd as budget_lyd,
         (select coalesce(sum(e.amount_lyd), 0) from public.expenses e where e.project_id = p.id)::numeric(14, 3) as spent_lyd,
         case when private.share_period_from() is null then null
              else (select coalesce(sum(e.amount_lyd), 0) from public.expenses e
                     where e.project_id = p.id and e.paid_on between private.share_period_from() and private.share_period_to())::numeric(14, 3)
         end as spent_in_period_lyd
    from public.projects p
   where p.id = private.share_project() and private.share_has('money');

-- The quantity table: quantities only (never a price or a supplier), with the latest stock count (3.23) when there is one.
create view public.share_materials_v with (security_barrier = true) as
  select q.id, q.material, q.unit, q.phase_id, q.planned_qty, q.waste_pct,
         (select coalesce(sum(pu.qty), 0) from public.purchases pu where pu.quantity_item_id = q.id)::numeric(14, 3) as purchased_qty,
         last_count.remaining_qty as counted_remaining_qty,
         last_count.counted_at
    from public.quantity_items q
    left join lateral (select sc.remaining_qty, sc.counted_at from public.stock_counts sc
                        where sc.quantity_item_id = q.id order by sc.counted_at desc, sc.id desc limit 1) last_count on true
   where q.project_id = private.share_project() and private.share_has('materials');

-- 6. -------------------------------------------------------------------------------------------------------------
revoke all on public.share_money_v, public.share_materials_v from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.share_money_v, public.share_materials_v from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.share_money_v, public.share_materials_v from anon;
    grant select on public.share_money_v, public.share_materials_v to anon;
    grant execute on function private.share_period_from(), private.share_period_to(), private.share_in_period(date) to anon;
  end if;
end $$;
