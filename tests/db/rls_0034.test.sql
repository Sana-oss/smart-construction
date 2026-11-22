-- Tests for several projects per owner, the limit of five active ones, archive and restore (migration 0034; FR-ID-05, decision D11).
-- Uses Owner One (...a1) and Owner Two (...a2) from rls_0006.test.sql, one project each. Every section that adds projects is rolled
-- back at its end, so later tests still see exactly one project per owner.
reset role;

-- 1. Up to five active projects, the sixth is refused (by the function and by a direct insert); archived ones do not count
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_first uuid; v_new uuid; i int;
begin
  begin
    select id into v_first from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
    for i in 2..5 loop
      v_new := create_first_project('مشروع ' || i, 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);
    end loop;
    if (select count(*) from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' and status = 'active') <> 5 then
      raise exception 'FAIL: not five active projects';
    end if;

    begin
      perform create_first_project('السادس', 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);
      raise exception 'LEAK: a sixth active project by the function';
    exception when program_limit_exceeded then null; end;
    begin
      insert into projects(owner_id, name) values ('00000000-0000-0000-0000-0000000000a1', 'sixth, inserted directly');
      raise exception 'LEAK: a sixth active project by a direct insert';
    exception when program_limit_exceeded then null; end;
    -- nothing was left behind by the refused ones
    if (select count(*) from projects where owner_id = '00000000-0000-0000-0000-0000000000a1') <> 5 then
      raise exception 'FAIL: a refused project left a row';
    end if;

    -- archiving frees a place; the archived one does not count
    update projects set status = 'archived' where id = v_new;
    if (select count(*) from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' and status = 'active') <> 4 then
      raise exception 'FAIL: archiving did not free a place';
    end if;
    perform create_first_project('بديل', 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);

    -- restoring with five active is refused; the project stays archived
    begin
      update projects set status = 'active' where id = v_new;
      raise exception 'LEAK: restored a sixth active project';
    exception when program_limit_exceeded then null; end;
    if (select status from projects where id = v_new) <> 'archived' then
      raise exception 'FAIL: a refused restore changed the status';
    end if;

    -- one more archived, then the restore works
    update projects set status = 'archived' where id = v_first;
    update projects set status = 'active' where id = v_new;
    if (select status from projects where id = v_new) <> 'active' then raise exception 'FAIL: restore did not work'; end if;

    -- the audit rows: who archived and restored, the project's name, no more
    reset role;
    if (select count(*) from audit_log where project_id = v_new and table_name = 'projects' and action = 'archived'
          and actor_id = '00000000-0000-0000-0000-0000000000a1' and detail ->> 'name' = 'مشروع 5') <> 1 then
      raise exception 'FAIL: the archiving was not audited';
    end if;
    if (select count(*) from audit_log where project_id = v_new and table_name = 'projects' and action = 'restored'
          and actor_id = '00000000-0000-0000-0000-0000000000a1') <> 1 then
      raise exception 'FAIL: the restoring was not audited';
    end if;
    -- other updates of the project (its name) log nothing about status
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a1';
    update projects set name = 'اسم جديد' where id = v_new;
    reset role;
    if (select count(*) from audit_log where project_id = v_new and table_name = 'projects' and action in ('archived', 'restored')) <> 2 then
      raise exception 'FAIL: a rename logged a status change';
    end if;
    raise exception 'ROLLBACK_ON_PURPOSE';
  exception when others then
    if sqlerrm <> 'ROLLBACK_ON_PURPOSE' then raise; end if;
  end;
  raise notice 'OK: five active at most, archive frees a place, restore respects the limit, both audited';
end $$;
reset role;

-- 2. Another owner is not counted with this one, and cannot see, archive or restore this owner's projects
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_other uuid; v_mine uuid; n int;
begin
  begin
    select id into v_other from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
    select id into v_mine from projects where owner_id = '00000000-0000-0000-0000-0000000000a2';
    -- Owner Two sees and changes nothing of Owner One's
    if exists (select 1 from projects where id = v_other) then raise exception 'LEAK: a stranger reads another owner''s project'; end if;
    update projects set status = 'archived' where id = v_other;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'LEAK: a stranger archived another owner''s project'; end if;
    -- Owner Two's own limit is theirs: four more are fine, the sixth is not
    for i in 2..5 loop
      perform create_first_project('لثاني ' || i, 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);
    end loop;
    begin
      perform create_first_project('لثاني 6', 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);
      raise exception 'LEAK: a sixth for owner two';
    exception when program_limit_exceeded then null; end;
    -- and they cannot insert a project in another owner's name
    begin
      insert into projects(owner_id, name) values ('00000000-0000-0000-0000-0000000000a1', 'in another''s name');
      raise exception 'LEAK: a project made in another owner''s name';
    exception when insufficient_privilege then null; end;
    raise exception 'ROLLBACK_ON_PURPOSE';
  exception when others then
    if sqlerrm <> 'ROLLBACK_ON_PURPOSE' then raise; end if;
  end;
  raise notice 'OK: the limit is per owner and a stranger changes nothing of another''s projects';
end $$;
reset role;

-- 3. The weekly report still reads active projects only (an archived project is left out)
do $$
declare v uuid;
begin
  begin
    select id into v from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
    -- (since 0037 the switch is in notification_settings and the view also needs an email and today's day)
    insert into notification_settings (project_id, enabled, email, weekday) values (v, true, 'owner@example.com', private.weekday_code(private.today_tripoli()))
      on conflict (project_id) do update set enabled = true, email = 'owner@example.com', weekday = private.weekday_code(private.today_tripoli());
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a1';
    update projects set status = 'archived' where id = v;
    reset role;
    if exists (select 1 from weekly_report_v where project_id = v) then raise exception 'FAIL: an archived project is in the weekly report'; end if;
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a1';
    update projects set status = 'active' where id = v;
    reset role;
    if not exists (select 1 from weekly_report_v where project_id = v) then raise exception 'FAIL: an active project is not in the weekly report'; end if;
    raise exception 'ROLLBACK_ON_PURPOSE';
  exception when others then
    if sqlerrm <> 'ROLLBACK_ON_PURPOSE' then raise; end if;
  end;
  raise notice 'OK: the weekly report leaves archived projects out';
end $$;

-- 4. Not signed in: create_first_project refuses; setting the status to what it already is logs nothing; the trigger functions are not callable
set role authenticated;
reset app.uid;
do $$ begin
  perform create_first_project('بلا دخول', 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);
  raise exception 'LEAK: a project made without being signed in';
exception when insufficient_privilege then raise notice 'OK: no project without signing in'; end $$;

set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v uuid; n_before int; n_after int;
begin
  select id into v from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  reset role;
  select count(*) into n_before from audit_log where project_id = v;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a1';
  update projects set status = status where id = v;
  reset role;
  select count(*) into n_after from audit_log where project_id = v;
  if n_after <> n_before then raise exception 'FAIL: a status that did not change was logged'; end if;
  if has_function_privilege('authenticated', 'private.projects_limit_guard()', 'execute')
     or has_function_privilege('authenticated', 'private.projects_status_audit()', 'execute') then
    raise exception 'LEAK: a trigger function of 0034 is callable by authenticated';
  end if;
  raise notice 'OK: an unchanged status logs nothing and the trigger functions are not callable';
end $$;
