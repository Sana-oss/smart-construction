-- Tests for a member leaving a project by themselves (migration 0036; decision D11 slice 3). Uses Owner One (...a1) and Owner Two (...a2)
-- from rls_0006.test.sql. Its own people: d1 engineer, d2 contractor, d3 old viewer (added by a script), d4 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', '2189400000001@phone.rakeeza.invalid', '{"full_name":"م. ليلى","nationality":"libyan","national_id":"119950000081"}'),
  ('00000000-0000-0000-0000-0000000000e2', '2189400000002@phone.rakeeza.invalid', '{"full_name":"شركة الإعمار","nationality":"libyan","national_id":"119950000082"}'),
  ('00000000-0000-0000-0000-0000000000e3', '2189400000003@phone.rakeeza.invalid', '{"full_name":"قارئ قديم آخر","nationality":"libyan","national_id":"119950000083"}'),
  ('00000000-0000-0000-0000-0000000000e4', '2189400000004@phone.rakeeza.invalid', '{"full_name":"غريب آخر","nationality":"libyan","national_id":"119950000084"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  perform add_project_member(v_project, '2189400000001@phone.rakeeza.invalid', 'engineer');
  perform add_project_member(v_project, '2189400000002@phone.rakeeza.invalid', 'contractor', true);
  reset role;
  insert into project_members (project_id, user_id, role) values (v_project, '00000000-0000-0000-0000-0000000000e3', 'viewer');
  raise notice 'OK: members made';
end $$;
reset role;

-- 1. A member cannot remove another member, nor change one; a stranger neither
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000e1';
do $$
declare n int;
begin
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000e2'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a member removed another member'; end if;
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000e3'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a member removed the old viewer'; end if;
  raise notice 'OK: a member removes only themselves';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000e4';
do $$
declare n int;
begin
  delete from project_members where user_id in ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2'); get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a stranger removed members'; end if;
  raise notice 'OK: a stranger removes no one';
end $$;
reset role;

-- 2. The engineer leaves: the row goes, the departure is audited as his own act, and he loses the project at once
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000e1';
do $$
declare v_project uuid; n int;
begin
  reset role;
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000e1';
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000e1'; get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: the member did not leave'; end if;
  if exists (select 1 from project_header_v) then raise exception 'LEAK: a member who left still sees the project'; end if;
  reset role;
  if (select count(*) from audit_log where project_id = v_project and table_name = 'project_members' and action = 'member_left'
        and actor_id = '00000000-0000-0000-0000-0000000000e1' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000e1' and detail ->> 'role' = 'engineer') <> 1 then
    raise exception 'FAIL: the departure was not audited once, by the member';
  end if;
  if exists (select 1 from audit_log where project_id = v_project and action = 'member_removed' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000e1') then
    raise exception 'FAIL: a departure was logged as a removal';
  end if;
  if exists (select 1 from audit_log where action = 'member_left' and (detail::text ~ 'phone' or detail::text ~ '21894' or detail::text ~ 'ليلى')) then
    raise exception 'LEAK: the audit of a departure holds a phone or a name';
  end if;
  raise notice 'OK: the engineer left, audited as member_left, and the project is gone for him';
end $$;

-- 3. The owner removing a member is still 'member_removed' (and not 'member_left')
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
begin
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000e2';
  reset role;
  if not exists (select 1 from audit_log where action = 'member_removed' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000e2' and actor_id = '00000000-0000-0000-0000-0000000000a1') then
    raise exception 'FAIL: the owner''s removal is not audited as a removal';
  end if;
  if exists (select 1 from audit_log where action = 'member_left' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000e2') then
    raise exception 'FAIL: the owner''s removal was logged as a departure';
  end if;
  raise notice 'OK: the owner''s removal stays a removal';
end $$;

-- 4. The old viewer (not a writer) may leave, unlogged, without an error; the owner is not a member row, so has nothing to leave
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000e3';
do $$
declare n int;
begin
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000e3'; get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: the old viewer could not leave'; end if;
  reset role;
  if exists (select 1 from audit_log where action = 'member_left' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000e3') then
    raise exception 'FAIL: a non-writer departure was logged (log_audit would have refused)';
  end if;
  raise notice 'OK: the old viewer left without an error and without a log';
end $$;
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare n int;
begin
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000a1'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: the owner has a member row'; end if;
  raise notice 'OK: the owner has no member row to leave';
end $$;
reset role;

-- 5. The privileges: the trigger function is not callable
do $$ begin
  if has_function_privilege('authenticated', 'private.project_members_leave_audit()', 'execute') then raise exception 'LEAK: the leave-audit trigger function is callable'; end if;
  if not exists (select 1 from pg_policies where tablename = 'project_members' and policyname = 'member_leaves' and cmd = 'DELETE') then raise exception 'FAIL: the member_leaves policy is missing'; end if;
  raise notice 'OK: 0036 privileges and policy';
end $$;
