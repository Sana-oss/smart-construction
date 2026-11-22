-- 0035: project members with roles, and money hidden from them (3.11 «أعضاء المشروع» S03.1/S03.2, FR-ID-03; owner's decision D11 of
-- 21 Nov 2026, change register). Slice 2 of D11: the database layer. The member's own experience in the app is slice 3.
--
-- Roles: the owner (projects.owner_id), and members. Members are an ENGINEER or a CONTRACTOR (the old 'editor' and 'viewer' of 0001 stay
-- valid and keep their meaning: full access, money included; the app never offers them).
--   * Everyone reads everything of the project EXCEPT money, unless the owner grants it to that member (project_members.can_see_money).
--     Money = what holds an amount or a price: expenses, contracts, payments, extra works, the budget (also the budget columns of the
--     project row), exchange rates, expected income, obligations, purchases, the price log, decision scenarios, the audit log, the
--     readiness and stop-plan checklists (funding and costs), and the receipt files.
--   * Writing, by area (private.can_write_area): the engineer writes checklists (not readiness / stop plan), defects, concrete, photos,
--     documents and tasks; the contractor writes tasks, defects and photos. Money, phases, quantities and the project itself are the
--     owner's (private.can_write, unchanged). Warnings stay warnings, never blocks (D2).
--
-- 1. project_members: can_see_money, invited_by, created_at; the new roles; a guard (the invited is not the owner, invited_by is the
--    caller, at most ten members, only the role and the money flag change) and an audit trigger (who added, changed, removed whom).
-- 2. Helpers in private (SECURITY DEFINER, like is_member): is_writer, can_write_area, can_read_money, is_project_owner. log_audit and
--    emit_event now accept any WRITER (so an engineer's defect or checklist can be audited), not only the owner and the 'editor'.
-- 3. Policies: money tables are read by can_read_money; the area tables are written by can_write_area; the projects row is read by
--    can_read_money (a member without money reads the project through project_header_v: no budget columns); the checklists of
--    readiness and stop plan follow money; a member reads their own membership; storage files follow the same rules by folder.
-- 4. project_header_v (every member: name, city, type, status, their role and money flag) and project_members_v (the owner: who is a
--    member, with the name from profiles and never an identity number).
-- 5. add_project_member (security INVOKER: the insert goes through RLS) with a lookup in auth.users done by a private definer function
--    that answers only to the project's owner and only for phone logins (@phone.rakeeza.invalid).

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.project_members
  drop constraint project_members_role_check,
  add constraint project_members_role_check check (role in ('editor', 'viewer', 'engineer', 'contractor')),
  add column can_see_money boolean not null default false,
  add column invited_by uuid references public.profiles(id),
  add column created_at timestamptz not null default now();

create function private.project_members_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id = (select p.owner_id from public.projects p where p.id = new.project_id) then
      raise exception 'the owner is not a member of their own project' using errcode = 'check_violation';
    end if;
    -- A member the app adds is invited by the one who is signed in (the old roles may still be inserted by a script).
    if new.role in ('engineer', 'contractor') and new.invited_by is distinct from auth.uid() then
      raise exception 'a member is invited by the one who is signed in' using errcode = 'check_violation';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('members:' || new.project_id::text, 0));
    if (select count(*) from public.project_members m where m.project_id = new.project_id) >= 10 then
      raise exception 'at most 10 members per project' using errcode = '54000';
    end if;
  else
    if new.project_id is distinct from old.project_id or new.user_id is distinct from old.user_id
       or new.invited_by is distinct from old.invited_by or new.created_at is distinct from old.created_at then
      raise exception 'only the role and the money flag of a member can change' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.project_members_guard() from public;
create trigger project_members_guard before insert or update on public.project_members
  for each row execute function private.project_members_guard();

-- Who added, changed or removed whom (the user id, the role and the money flag; never a phone or a name). Only the project's owner signed
-- in changes members in the app, so only that is audited: a script (no auth.uid(), or not the owner) is not an app action, and an account
-- or project deleted in cascade takes its rows with it.
create function private.project_members_audit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.is_project_owner(coalesce(new.project_id, old.project_id)) then return null; end if;
  if tg_op = 'INSERT' then
    perform private.log_audit(new.project_id, 'project_members', 'member_added', jsonb_build_object(
      'user_id', new.user_id, 'role', new.role, 'can_see_money', new.can_see_money));
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role or new.can_see_money is distinct from old.can_see_money then
      perform private.log_audit(new.project_id, 'project_members', 'member_changed', jsonb_build_object(
        'user_id', new.user_id, 'role', new.role, 'can_see_money', new.can_see_money,
        'was_role', old.role, 'was_can_see_money', old.can_see_money));
    end if;
  else
    perform private.log_audit(old.project_id, 'project_members', 'member_removed', jsonb_build_object(
      'user_id', old.user_id, 'role', old.role, 'can_see_money', old.can_see_money));
  end if;
  return null;
end;
$$;

revoke all on function private.project_members_audit() from public;
create trigger project_members_audit after insert or update or delete on public.project_members
  for each row execute function private.project_members_audit();

create policy member_reads_own on public.project_members for select using (user_id = auth.uid());

-- 2. -------------------------------------------------------------------------------------------------------------
create function private.is_project_owner(pid uuid) returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from projects p where p.id = pid and p.owner_id = auth.uid());
$$;

-- Owner, or a member who may write something (not the old read-only 'viewer').
create function private.is_writer(pid uuid) returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from projects p where p.id = pid and p.owner_id = auth.uid())
      or exists (select 1 from project_members m where m.project_id = pid and m.user_id = auth.uid()
                 and m.role in ('editor', 'engineer', 'contractor'));
$$;

-- The ONE table of who writes where. 'money' stands for everything else (money, phases, quantities, the project): owner and 'editor'.
create function private.can_write_area(pid uuid, area text) returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from projects p where p.id = pid and p.owner_id = auth.uid())
      or exists (select 1 from project_members m where m.project_id = pid and m.user_id = auth.uid() and (
           m.role = 'editor'
        or (m.role = 'engineer' and area in ('checklists', 'issues', 'concrete', 'photos', 'documents', 'tasks'))
        or (m.role = 'contractor' and area in ('tasks', 'issues', 'photos'))));
$$;

create function private.can_read_money(pid uuid) returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from projects p where p.id = pid and p.owner_id = auth.uid())
      or exists (select 1 from project_members m where m.project_id = pid and m.user_id = auth.uid()
                 and (m.can_see_money or m.role in ('editor', 'viewer')));
$$;

-- Readiness and stop-plan checklists hold funding and costs: they follow money; the technical kinds follow the area.
create function private.can_write_checklist(pid uuid, p_kind text) returns boolean language sql stable security definer
set search_path = public as $$
  select case when p_kind in ('readiness', 'safe_stop') then private.can_write(pid) else private.can_write_area(pid, 'checklists') end;
$$;

create function private.can_read_checklist(pid uuid, p_kind text) returns boolean language sql stable security definer
set search_path = public as $$
  select private.is_member(pid) and (p_kind not in ('readiness', 'safe_stop') or private.can_read_money(pid));
$$;

do $$ begin
  revoke all on function private.is_project_owner(uuid), private.is_writer(uuid), private.can_write_area(uuid, text),
    private.can_read_money(uuid), private.can_write_checklist(uuid, text), private.can_read_checklist(uuid, text) from public;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function private.is_project_owner(uuid), private.is_writer(uuid), private.can_write_area(uuid, text),
      private.can_read_money(uuid), private.can_write_checklist(uuid, text), private.can_read_checklist(uuid, text) to authenticated;
  end if;
end $$;

-- Does the project still exist? Asked by the audit trigger to tell "the project is being deleted" apart from "the caller cannot read the
-- project row" (a member without money cannot, and must still be audited).
create function private.project_exists(pid uuid) returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from projects p where p.id = pid);
$$;
revoke all on function private.project_exists(uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function private.project_exists(uuid) to authenticated;
  end if;
end $$;

-- The generic audit trigger (updates and deletes of the money tables, defects, pours...): it asked "does the project exist?" with the
-- caller's own rights, and a member who cannot read the project row (no money) got "no" and was silently NOT audited. It asks the helper.
create or replace function private.cashflow_audit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- The project is being deleted (cascade): its audit rows go with it.
  if not private.project_exists(old.project_id) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    if old is not distinct from new then
      return null; -- saved without a change: nothing to record
    end if;
    perform private.log_audit(old.project_id, tg_table_name, 'updated', jsonb_build_object(
      'row_id', old.id, 'before', to_jsonb(old), 'after', to_jsonb(new)
    ));
  else
    perform private.log_audit(old.project_id, tg_table_name, 'deleted', jsonb_build_object(
      'row_id', old.id, 'before', to_jsonb(old)
    ));
  end if;
  return null;
end;
$$;

-- log_audit and emit_event: any writer (an engineer's defect or a contractor's task is audited too), still never a reader.
create or replace function private.log_audit(p_project_id uuid, p_table text, p_action text, p_detail jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not private.is_writer(p_project_id) then
    raise exception 'not allowed to write the audit log of this project' using errcode = 'insufficient_privilege';
  end if;
  insert into public.audit_log (actor_id, project_id, table_name, action, detail)
  values (auth.uid(), p_project_id, p_table, p_action, coalesce(p_detail, '{}'::jsonb));
end;
$$;

create or replace function private.emit_event(p_project_id uuid, p_event_type text, p_payload jsonb default '{}'::jsonb)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not private.is_writer(p_project_id) then
    raise exception 'not allowed to emit events for this project' using errcode = 'insufficient_privilege';
  end if;
  insert into public.outbox_events (project_id, event_type, payload)
  values (p_project_id, p_event_type, coalesce(p_payload, '{}'::jsonb))
  returning id into v_id;
  return v_id;
end;
$$;

-- 3. -------------------------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  -- Money tables: read by the owner and by the members the owner lets see money. Written as before (owner, 'editor').
  foreach t in array array['budget_categories', 'exchange_rates', 'expenses', 'contracts', 'payments', 'change_orders',
                           'expected_income', 'obligations', 'purchases', 'price_records', 'decision_scenarios'] loop
    execute format('drop policy read_%1$s on public.%1$I', t);
    execute format('create policy read_%1$s on public.%1$I for select using (private.can_read_money(project_id))', t);
  end loop;
  -- Area tables: written by who may write that area.
  foreach t in array array['tasks:tasks', 'issues:issues', 'concrete_pours:concrete', 'photos:photos', 'documents:documents'] loop
    execute format('drop policy write_%1$s on public.%1$I', split_part(t, ':', 1));
    execute format('create policy write_%1$s on public.%1$I for all using (private.can_write_area(project_id, %2$L)) with check (private.can_write_area(project_id, %2$L))',
                   split_part(t, ':', 1), split_part(t, ':', 2));
  end loop;
end $$;

drop policy read_checklists on public.checklists;
create policy read_checklists on public.checklists for select using (private.can_read_checklist(project_id, kind));
drop policy write_checklists on public.checklists;
create policy write_checklists on public.checklists for all
  using (private.can_write_checklist(project_id, kind)) with check (private.can_write_checklist(project_id, kind));

drop policy read_checklist_items on public.checklist_items;
create policy read_checklist_items on public.checklist_items for select
  using (exists (select 1 from public.checklists c where c.id = checklist_id and private.can_read_checklist(c.project_id, c.kind)));
drop policy write_checklist_items on public.checklist_items;
create policy write_checklist_items on public.checklist_items for all
  using (exists (select 1 from public.checklists c where c.id = checklist_id and private.can_write_checklist(c.project_id, c.kind)))
  with check (exists (select 1 from public.checklists c where c.id = checklist_id and private.can_write_checklist(c.project_id, c.kind)));

drop policy read_projects on public.projects;
create policy read_projects on public.projects for select using (private.can_read_money(id));
drop policy read_audit_log on public.audit_log;
create policy read_audit_log on public.audit_log for select using (project_id is not null and private.can_read_money(project_id));

-- Storage files (Supabase only): the folder of a path decides. photos, documents, checklists and issues follow their area; receipts and
-- anything else are money.
create function private.area_of_path(p_name text) returns text language sql immutable set search_path = '' as $$
  select case split_part(p_name, '/', 2)
           when 'photos' then 'photos' when 'documents' then 'documents'
           when 'checklists' then 'checklists' when 'issues' then 'issues' else 'money' end;
$$;

create function private.can_read_file(p_name text) returns boolean language sql stable security definer
set search_path = public as $$
  select coalesce(case when private.area_of_path(p_name) = 'money' then private.can_read_money(private.project_of_path(p_name))
                       else private.is_member(private.project_of_path(p_name)) end, false);
$$;

create function private.can_write_file(p_name text) returns boolean language sql stable security definer
set search_path = public as $$
  select coalesce(private.can_write_area(private.project_of_path(p_name), private.area_of_path(p_name)), false);
$$;

do $$ begin
  revoke all on function private.area_of_path(text), private.can_read_file(text), private.can_write_file(text) from public;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function private.area_of_path(text), private.can_read_file(text), private.can_write_file(text) to authenticated;
  end if;
end $$;

do $outer$
begin
  if not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'storage' and c.relname = 'objects') then
    raise notice 'storage schema not present: storage policies skipped (plain PostgreSQL)';
    return;
  end if;
  drop policy if exists project_files_read on storage.objects;
  drop policy if exists project_files_upload on storage.objects;
  drop policy if exists project_files_delete on storage.objects;
  execute $p$ create policy project_files_read on storage.objects for select to authenticated
    using (bucket_id = 'project-files' and private.can_read_file(name)) $p$;
  execute $p$ create policy project_files_upload on storage.objects for insert to authenticated
    with check (bucket_id = 'project-files' and private.can_write_file(name)) $p$;
  execute $p$ create policy project_files_delete on storage.objects for delete to authenticated
    using (bucket_id = 'project-files' and private.can_write_file(name)) $p$;
end
$outer$;

-- 4. -------------------------------------------------------------------------------------------------------------
-- What every member may know of a project: no budget, no owner, no report address.
create view public.project_header_v with (security_barrier = true) as
  select p.id, p.name, p.city, p.project_type, p.status, p.created_at,
         case when p.owner_id = auth.uid() then 'owner' else m.role end as my_role,
         (p.owner_id = auth.uid() or coalesce(m.can_see_money or m.role in ('editor', 'viewer'), false)) as can_see_money
    from public.projects p
    left join public.project_members m on m.project_id = p.id and m.user_id = auth.uid()
   where private.is_member(p.id);

-- The owner's list of members: the name comes from profiles (never an identity number).
create view public.project_members_v with (security_barrier = true) as
  select m.project_id, m.user_id, m.role, m.can_see_money, m.created_at, pr.full_name
    from public.project_members m
    join public.profiles pr on pr.id = m.user_id
   where private.is_project_owner(m.project_id);

revoke all on public.project_header_v, public.project_members_v from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.project_header_v, public.project_members_v from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.project_header_v, public.project_members_v from authenticated;
    grant select on public.project_header_v, public.project_members_v to authenticated;
  end if;
end $$;

-- 5. -------------------------------------------------------------------------------------------------------------
-- The account behind a phone login, for the project's owner only (anyone else, or no such account, gets null: the same answer).
create function private.member_user_id(p_project_id uuid, p_login_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id from auth.users u
   where lower(u.email) = lower(p_login_email) and u.email like '%@phone.rakeeza.invalid'
     and private.is_project_owner(p_project_id);
$$;

revoke all on function private.member_user_id(uuid, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function private.member_user_id(uuid, text) to authenticated;
  end if;
end $$;

create function public.add_project_member(p_project_id uuid, p_login_email text, p_role text, p_can_see_money boolean default false)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_role not in ('engineer', 'contractor') then
    raise exception 'a member is an engineer or a contractor' using errcode = 'check_violation';
  end if;
  v_user := private.member_user_id(p_project_id, p_login_email);
  if v_user is null then
    raise exception 'no account for this phone' using errcode = 'P0002';
  end if;
  insert into public.project_members (project_id, user_id, role, can_see_money, invited_by)
  values (p_project_id, v_user, p_role, coalesce(p_can_see_money, false), auth.uid());
  return v_user;
end;
$$;

revoke all on function public.add_project_member(uuid, text, text, boolean) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.add_project_member(uuid, text, text, boolean) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.add_project_member(uuid, text, text, boolean) to authenticated;
  end if;
end $$;
