-- Tests for project members, roles and money hidden from them (migration 0035; FR-ID-03, decision D11). Uses Owner One (...a1) and
-- Owner Two (...a2) from rls_0006.test.sql, one project each. New people: b1 engineer, b2 contractor, b3 engineer who may see money,
-- b4 outsider, b5 old 'viewer', b6 old 'editor' (the old roles of 0001, added by a script). Sections that add many rows roll back.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b1', '2189300000001@phone.rakeeza.invalid', '{"full_name":"م. أحمد المهندس","nationality":"libyan","national_id":"119950000071"}'),
  ('00000000-0000-0000-0000-0000000000b2', '2189300000002@phone.rakeeza.invalid', '{"full_name":"شركة البناء","nationality":"libyan","national_id":"119950000072"}'),
  ('00000000-0000-0000-0000-0000000000b3', '2189300000003@phone.rakeeza.invalid', '{"full_name":"م. سارة","nationality":"libyan","national_id":"119950000073"}'),
  ('00000000-0000-0000-0000-0000000000b4', '2189300000004@phone.rakeeza.invalid', '{"full_name":"غريب","nationality":"libyan","national_id":"119950000074"}'),
  ('00000000-0000-0000-0000-0000000000b5', '2189300000005@phone.rakeeza.invalid', '{"full_name":"قارئ قديم","nationality":"libyan","national_id":"119950000075"}'),
  ('00000000-0000-0000-0000-0000000000b6', '2189300000006@phone.rakeeza.invalid', '{"full_name":"محرر قديم","nationality":"libyan","national_id":"119950000076"}'),
  ('00000000-0000-0000-0000-0000000000b7', 'someone@gmail.com', '{"full_name":"بريد عادي","nationality":"libyan","national_id":"119950000077"}');
update auth.users set email = '2189300000099@phone.rakeeza.invalid' where id = '00000000-0000-0000-0000-0000000000a1';

-- 0. The owner's project gets something of every kind (the usual way), and the old roles are added by a script
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid; v_phase uuid; v_template uuid; r record;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  select id into v_phase from phases where project_id = v_project and position = 2;
  select id into v_template from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل الصب';
  perform create_checklist(v_project, v_phase, 'فحص الأعضاء', v_template);
  perform create_readiness_checklist(v_project);
  insert into tasks (project_id, phase_id, title) values (v_project, v_phase, 'مهمة الأعضاء');
  insert into issues (project_id, title, severity) values (v_project, 'عيب الأعضاء', 'minor');
  insert into concrete_pours (project_id, phase_id, poured_on, location, qty_m3, supplier) values (v_project, v_phase, private.today_tripoli(), 'سقف', 10, 'مصنع');
  insert into photos (project_id, phase_id, storage_path, taken_on, size_bytes) values (v_project, v_phase, v_project || '/photos/' || gen_random_uuid() || '.jpg', private.today_tripoli(), 1000);
  insert into documents (project_id, kind, storage_path, title, content_type, size_bytes) values (v_project, 'plan', v_project || '/documents/' || gen_random_uuid() || '.pdf', 'مخطط', 'application/pdf', 1000);
  insert into contracts (project_id, title, contractor, value_lyd) values (v_project, 'عقد الأعضاء', 'مقاول', 50000);
  insert into budget_categories (project_id, name, planned_lyd) values (v_project, 'مواد', 100000);
  insert into price_records (project_id, material, unit, supplier, price_lyd, recorded_on) values (v_project, 'حديد', 'طن', 'مورد', 4000, private.today_tripoli());
  select * into r from create_expense(v_project, 1500, gen_random_uuid(), 'مصروف الأعضاء', 'materials', v_phase, 'مورد', private.today_tripoli());
  raise notice 'OK: data of every kind made by the owner';
end $$;
reset role;
reset app.uid;
insert into project_members (project_id, user_id, role)
  select id, '00000000-0000-0000-0000-0000000000b5', 'viewer' from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
insert into project_members (project_id, user_id, role)
  select id, '00000000-0000-0000-0000-0000000000b6', 'editor' from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';

-- 1. The owner invites by phone login: the answer is the same for "no such account", "not a phone login" and "you are not the owner"
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid; v_user uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  v_user := add_project_member(v_project, '2189300000001@phone.rakeeza.invalid', 'engineer');
  if v_user <> '00000000-0000-0000-0000-0000000000b1' then raise exception 'FAIL: wrong user added'; end if;
  perform add_project_member(v_project, '2189300000002@PHONE.rakeeza.invalid', 'contractor', false); -- the case of the login does not matter
  perform add_project_member(v_project, '2189300000003@phone.rakeeza.invalid', 'engineer', true);
  if (select count(*) from project_members where project_id = v_project and role in ('engineer', 'contractor')) <> 3 then raise exception 'FAIL: not three members'; end if;
  if (select can_see_money from project_members where user_id = '00000000-0000-0000-0000-0000000000b1') then raise exception 'FAIL: money is on by default'; end if;
  if not (select can_see_money from project_members where user_id = '00000000-0000-0000-0000-0000000000b3') then raise exception 'FAIL: money flag not kept'; end if;
  if (select invited_by from project_members where user_id = '00000000-0000-0000-0000-0000000000b1') <> '00000000-0000-0000-0000-0000000000a1' then
    raise exception 'FAIL: invited_by is not the owner';
  end if;
  raise notice 'OK: the owner added an engineer, a contractor and an engineer with money';

  begin perform add_project_member(v_project, '2189300000004@phone.rakeeza.invalid', 'editor'); raise exception 'LEAK: an old role by the function';
  exception when check_violation then null; end;
  begin perform add_project_member(v_project, '2189300000001@phone.rakeeza.invalid', 'contractor'); raise exception 'LEAK: the same person twice';
  exception when unique_violation then null; end;
  begin perform add_project_member(v_project, '2189300000099@phone.rakeeza.invalid', 'engineer'); raise exception 'LEAK: the owner as a member of their own project';
  exception when check_violation then null; end;
  begin perform add_project_member(v_project, '2189399999999@phone.rakeeza.invalid', 'engineer'); raise exception 'LEAK: a phone with no account';
  exception when no_data_found then null; end;
  begin perform add_project_member(v_project, 'someone@gmail.com', 'engineer'); raise exception 'LEAK: a mail account (not a phone login) reached';
  exception when no_data_found then null; end;
  raise notice 'OK: an old role, a repeat, the owner themselves, no account and a mail account are all refused';
end $$;

-- 1b. Others cannot invite: a member (even an engineer), a stranger, someone not signed in
set app.uid = '00000000-0000-0000-0000-0000000000b1';
do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  begin perform add_project_member(v_project, '2189300000004@phone.rakeeza.invalid', 'engineer'); raise exception 'LEAK: an engineer invited someone';
  exception when no_data_found then null; end;
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1'; -- null for a stranger (RLS)
  begin perform add_project_member(coalesce(v_project, gen_random_uuid()), '2189300000004@phone.rakeeza.invalid', 'engineer'); raise exception 'LEAK: a stranger invited someone';
  exception when no_data_found then null; end;
  begin insert into project_members (project_id, user_id, role, invited_by) values (
      (select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a2'), '00000000-0000-0000-0000-0000000000b4', 'engineer', auth.uid());
    -- this IS their own project: allowed; remove it again
    delete from project_members where user_id = '00000000-0000-0000-0000-0000000000b4';
  end;
  raise notice 'OK: only the owner of the project can invite';
end $$;
reset app.uid;
do $$ begin
  perform add_project_member(gen_random_uuid(), 'x@phone.rakeeza.invalid', 'engineer');
  raise exception 'LEAK: invited without being signed in';
exception when insufficient_privilege then raise notice 'OK: not signed in, no invitation'; end $$;
reset role;

-- 2. At most ten members; the audit of adding, changing and removing, without a phone or a name
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid; i int;
begin
  begin
    select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
    reset role;
    for i in 1..8 loop
      insert into auth.users(id, email, raw_user_meta_data) values (('00000000-0000-0000-0000-00000000c0' || lpad(i::text, 2, '0'))::uuid,
        '21893100000' || lpad(i::text, 2, '0') || '@phone.rakeeza.invalid', jsonb_build_object('full_name', 'عضو ' || i, 'nationality', 'libyan', 'national_id', '1199500001' || lpad(i::text, 2, '0')));
    end loop;
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a1';
    -- the project has b1, b2, b3 and the two old ones (b5, b6) = 5 members: five more fit, the sixth does not
    for i in 1..5 loop perform add_project_member(v_project, '21893100000' || lpad(i::text, 2, '0') || '@phone.rakeeza.invalid', 'contractor'); end loop;
    begin perform add_project_member(v_project, '2189310000006@phone.rakeeza.invalid', 'contractor'); raise exception 'LEAK: an eleventh member';
    exception when program_limit_exceeded then null; end;
    if (select count(*) from project_members where project_id = v_project) <> 10 then raise exception 'FAIL: not ten members'; end if;
    raise exception 'ROLLBACK_ON_PURPOSE';
  exception when others then
    if sqlerrm <> 'ROLLBACK_ON_PURPOSE' then raise; end if;
  end;
  raise notice 'OK: ten members at most';
end $$;
reset role;

do $$
declare v_project uuid; n int;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  if (select count(*) from audit_log where project_id = v_project and table_name = 'project_members' and action = 'member_added'
        and actor_id = '00000000-0000-0000-0000-0000000000a1'
        and detail ->> 'user_id' in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b3')) <> 3 then raise exception 'FAIL: the three invitations are not audited by the owner'; end if;
  if exists (select 1 from audit_log where table_name = 'project_members' and (detail::text ~ 'phone' or detail::text ~ '218930' or detail::text ~ 'أحمد')) then
    raise exception 'LEAK: the audit of members holds a phone or a name';
  end if;
  -- the old roles were added by a script: no audit row, no error
  if exists (select 1 from audit_log where table_name = 'project_members' and detail ->> 'user_id' in ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b6')) then
    raise exception 'FAIL: a script change was audited';
  end if;
  raise notice 'OK: members added are audited (user id, role, money flag) without a phone or a name';
end $$;

-- 3. Changing a member: only the role and the money flag, by the owner; a member cannot change or remove their own row
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  begin update project_members set user_id = '00000000-0000-0000-0000-0000000000b4' where user_id = '00000000-0000-0000-0000-0000000000b1'; raise exception 'LEAK: the person of a member changed';
  exception when check_violation then null; end;
  begin update project_members set invited_by = '00000000-0000-0000-0000-0000000000a2' where user_id = '00000000-0000-0000-0000-0000000000b1'; raise exception 'LEAK: invited_by changed';
  exception when check_violation then null; end;
  begin update project_members set project_id = (select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a2') where user_id = '00000000-0000-0000-0000-0000000000b1';
    raise exception 'LEAK: a member moved to another project';
  exception when others then if sqlerrm like 'LEAK%' then raise; end if; end;
  -- a member row the owner inserts directly must be invited by the owner; and a member never moves between the owner's own projects
  begin insert into project_members (project_id, user_id, role, invited_by) values (v_project, '00000000-0000-0000-0000-0000000000b4', 'engineer', '00000000-0000-0000-0000-0000000000a2');
    raise exception 'LEAK: a member invited by someone else';
  exception when check_violation then null; end;
  begin
    declare v_second uuid;
    begin
      v_second := create_first_project('مشروع ثان', 'طرابلس', 'new', 100, 1000, 0, 0, 10, '[{"position":1,"name":"x","status":"in_progress"}]'::jsonb, false);
      begin update project_members set project_id = v_second where user_id = '00000000-0000-0000-0000-0000000000b1'; raise exception 'LEAK: a member moved between projects';
      exception when check_violation then null; end;
      raise exception 'ROLLBACK_ON_PURPOSE';
    end;
  exception when others then
    if sqlerrm <> 'ROLLBACK_ON_PURPOSE' then raise; end if;
  end;
  update project_members set role = 'contractor', can_see_money = true where user_id = '00000000-0000-0000-0000-0000000000b1';
  update project_members set role = 'engineer', can_see_money = false where user_id = '00000000-0000-0000-0000-0000000000b1';
  update project_members set role = 'engineer' where user_id = '00000000-0000-0000-0000-0000000000b1'; -- nothing changes: nothing logged
  raise notice 'OK: only the role and the money flag change';
end $$;
reset role;
do $$
declare n int;
begin
  select count(*) into n from audit_log where table_name = 'project_members' and action = 'member_changed' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000b1';
  if n <> 2 then raise exception 'FAIL: expected two audited changes, got %', n; end if;
  if not exists (select 1 from audit_log where table_name = 'project_members' and action = 'member_changed'
                   and detail ->> 'role' = 'contractor' and detail ->> 'was_role' = 'engineer' and (detail ->> 'can_see_money')::boolean and not (detail ->> 'was_can_see_money')::boolean) then
    raise exception 'FAIL: the change does not say what it was';
  end if;
  raise notice 'OK: role and money changes are audited with what they were';
end $$;

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000b1';
do $$
declare n int;
begin
  update project_members set role = 'engineer', can_see_money = true where user_id = '00000000-0000-0000-0000-0000000000b1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a member changed their own row'; end if;
  -- (a member may remove THEIR OWN row since 0036, "leaving": tested in rls_0036; here only the update and the invitation are refused)
  insert into project_members (project_id, user_id, role, invited_by) values ((select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a1'), '00000000-0000-0000-0000-0000000000b4', 'engineer', auth.uid());
  raise exception 'LEAK: a member invited someone by a direct insert';
exception when insufficient_privilege then raise notice 'OK: a member changes or invites no one'; end $$;
reset role;

-- 4. What each one reads: the engineer and the contractor everything except money; the money engineer also money; the stranger nothing
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000b1';
do $$
declare v_project uuid;
begin
  reset role;
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b1';
  -- the technical side
  if (select count(*) from phases where project_id = v_project) < 4 then raise exception 'FAIL: the engineer does not read the phases'; end if;
  if not exists (select 1 from tasks where project_id = v_project) then raise exception 'FAIL: tasks hidden'; end if;
  if not exists (select 1 from issues where project_id = v_project) then raise exception 'FAIL: issues hidden'; end if;
  if not exists (select 1 from concrete_pours where project_id = v_project) then raise exception 'FAIL: pours hidden'; end if;
  if not exists (select 1 from photos where project_id = v_project) then raise exception 'FAIL: photos hidden'; end if;
  if not exists (select 1 from documents where project_id = v_project) then raise exception 'FAIL: documents hidden'; end if;
  if not exists (select 1 from checklists where project_id = v_project and kind = 'hold_point') then raise exception 'FAIL: the pre-pour checklist is hidden'; end if;
  if not exists (select 1 from checklist_items i join checklists c on c.id = i.checklist_id where c.project_id = v_project and c.kind = 'hold_point') then raise exception 'FAIL: its items are hidden'; end if;
  raise notice 'OK: the engineer reads phases, tasks, defects, pours, photos, documents and the technical checklists';
  -- money
  if exists (select 1 from expenses where project_id = v_project) then raise exception 'LEAK: an expense read without money'; end if;
  if exists (select 1 from contracts where project_id = v_project) then raise exception 'LEAK: a contract read without money'; end if;
  if exists (select 1 from budget_categories where project_id = v_project) then raise exception 'LEAK: the budget read without money'; end if;
  if exists (select 1 from price_records where project_id = v_project) then raise exception 'LEAK: prices read without money'; end if;
  if exists (select 1 from payments where project_id = v_project) or exists (select 1 from change_orders where project_id = v_project)
     or exists (select 1 from expected_income where project_id = v_project) or exists (select 1 from obligations where project_id = v_project)
     or exists (select 1 from purchases where project_id = v_project) or exists (select 1 from decision_scenarios where project_id = v_project)
     or exists (select 1 from exchange_rates where project_id = v_project) then raise exception 'LEAK: a money table read without money'; end if;
  if exists (select 1 from checklists where project_id = v_project and kind in ('readiness', 'safe_stop')) then raise exception 'LEAK: the readiness list (funding) read without money'; end if;
  if exists (select 1 from checklist_items i join checklists c on c.id = i.checklist_id where c.project_id = v_project and c.kind in ('readiness', 'safe_stop')) then
    raise exception 'LEAK: the items of the readiness list read without money';
  end if;
  if exists (select 1 from audit_log where project_id = v_project) then raise exception 'LEAK: the audit log read without money'; end if;
  if exists (select 1 from projects where id = v_project) then raise exception 'LEAK: the project row (the budget) read without money'; end if;
  if exists (select 1 from budget_summary) then raise exception 'LEAK: the budget summary read without money'; end if;
  raise notice 'OK: the engineer without money reads no money table, no readiness list, no audit log and not the project row';
  -- what the member does see of the project
  if (select count(*) from project_header_v) <> 1 then raise exception 'FAIL: the member does not see the project header'; end if;
  if (select my_role from project_header_v) <> 'engineer' or (select can_see_money from project_header_v) then raise exception 'FAIL: header role or money flag'; end if;
  if (select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'project_header_v')
     <> 'can_see_money,city,created_at,id,my_role,name,project_type,status' then raise exception 'FAIL: the header view has other columns'; end if;
  if (select count(*) from project_members_v) <> 0 then raise exception 'LEAK: a member lists the members'; end if;
  if (select count(*) from project_members) <> 1 then raise exception 'FAIL: a member should read only their own membership'; end if;
  raise notice 'OK: the member sees the header (no budget) and only their own membership';
end $$;

set app.uid = '00000000-0000-0000-0000-0000000000b3';
do $$
declare v_project uuid;
begin
  reset role;
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b3';
  if not exists (select 1 from expenses where project_id = v_project) or not exists (select 1 from contracts where project_id = v_project)
     or not exists (select 1 from budget_categories where project_id = v_project) or not exists (select 1 from price_records where project_id = v_project)
     or not exists (select 1 from projects where id = v_project) or not exists (select 1 from checklists where project_id = v_project and kind = 'readiness')
     or not exists (select 1 from audit_log where project_id = v_project) then
    raise exception 'FAIL: the engineer with money does not read money';
  end if;
  if not (select can_see_money from project_header_v) then raise exception 'FAIL: header money flag'; end if;
  raise notice 'OK: with the money flag the engineer reads money, the readiness list, the audit log and the project row';
end $$;

-- the old roles keep what they had (money included); the stranger reads nothing
do $$
declare v_project uuid; u text;
begin
  reset role;
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  foreach u in array array['00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b6'] loop
    set role authenticated; perform set_config('app.uid', u, false);
    if not exists (select 1 from expenses where project_id = v_project) or not exists (select 1 from projects where id = v_project)
       or not (select can_see_money from project_header_v) then raise exception 'FAIL: an old role lost money (%)', u; end if;
    reset role;
  end loop;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b4';
  if exists (select 1 from tasks where project_id = v_project) or exists (select 1 from expenses where project_id = v_project)
     or exists (select 1 from projects where id = v_project) or exists (select 1 from project_header_v) or exists (select 1 from project_members_v) then
    raise exception 'LEAK: a stranger reads the project';
  end if;
  raise notice 'OK: the old roles keep money; a stranger reads nothing';
end $$;
reset role;

-- 5. What each one writes
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000b1';
do $$
declare v_project uuid; v_phase uuid; v_list uuid; n int;
begin
  reset role;
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  select id into v_phase from phases where project_id = v_project and position = 2;
  select id into v_list from checklists where project_id = v_project and kind = 'hold_point' limit 1;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b1';
  -- the engineer writes his areas
  insert into tasks (project_id, phase_id, title) values (v_project, v_phase, 'مهمة المهندس');
  insert into issues (project_id, title, severity) values (v_project, 'عيب المهندس', 'minor');
  insert into concrete_pours (project_id, phase_id, poured_on, location, qty_m3, supplier) values (v_project, v_phase, private.today_tripoli(), 'عمود', 2, 'مصنع');
  insert into photos (project_id, phase_id, storage_path, taken_on, size_bytes) values (v_project, v_phase, v_project || '/photos/' || gen_random_uuid() || '.jpg', private.today_tripoli(), 10);
  insert into documents (project_id, kind, storage_path, title, content_type, size_bytes) values (v_project, 'plan', v_project || '/documents/' || gen_random_uuid() || '.pdf', 'مخطط المهندس', 'application/pdf', 10);
  perform create_checklist(v_project, v_phase, 'فحص المهندس', (select id from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل الصب'));
  update checklist_items set result = 'ok' where checklist_id = v_list and position = 1;
  update issues set status = 'in_progress' where title = 'عيب الأعضاء';
  raise notice 'OK: the engineer writes tasks, defects, pours, photos, documents and checklists';
  -- and audited / evented like the owner's
  reset role;
  if not exists (select 1 from audit_log where table_name = 'issues' and actor_id = '00000000-0000-0000-0000-0000000000b1') then
    raise exception 'FAIL: the engineer''s change of a defect was not audited';
  end if;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b1';
  perform private.emit_event(v_project, 'checklist.completed', '{}'::jsonb);
  -- and not the owner's
  begin insert into expenses (project_id, amount_lyd, paid_on) values (v_project, 1, private.today_tripoli()); raise exception 'LEAK: the engineer wrote an expense';
  exception when insufficient_privilege then null; end;
  begin insert into contracts (project_id, title, contractor, value_lyd) values (v_project, 'عقد غير مسموح', 'مقاول غير مسموح', 1); raise exception 'LEAK: the engineer wrote a contract';
  exception when insufficient_privilege then null; end;
  update phases set status = 'done' where id = v_phase; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the engineer changed a phase'; end if;
  update projects set name = 'x' where id = v_project; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the engineer changed the project'; end if;
  begin perform create_readiness_checklist(v_project); raise exception 'LEAK: the engineer made the readiness list';
  exception when insufficient_privilege then null; end;
  begin insert into quantity_items (project_id, material, unit, planned_qty) values (v_project, 'x', 'طن', 1); raise exception 'LEAK: the engineer wrote a quantity';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the engineer writes no money, no phase, no project, no quantity and no readiness list';
end $$;
reset role;

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000b2';
do $$
declare v_project uuid; v_phase uuid; v_list uuid;
begin
  reset role;
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  select id into v_phase from phases where project_id = v_project and position = 2;
  select id into v_list from checklists where project_id = v_project and kind = 'hold_point' limit 1;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b2';
  insert into tasks (project_id, phase_id, title) values (v_project, v_phase, 'مهمة المقاول');
  insert into issues (project_id, title, severity) values (v_project, 'عيب المقاول', 'minor');
  insert into photos (project_id, phase_id, storage_path, taken_on, size_bytes) values (v_project, v_phase, v_project || '/photos/' || gen_random_uuid() || '.jpg', private.today_tripoli(), 10);
  update tasks set status = 'done' where title = 'مهمة الأعضاء';
  raise notice 'OK: the contractor writes tasks, defects and photos';
  begin perform create_checklist(v_project, v_phase, 'فحص المقاول', (select id from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل الصب')); raise exception 'LEAK: the contractor made a checklist';
  exception when insufficient_privilege then null; end;
  begin update checklist_items set result = 'ok' where checklist_id = v_list; if found then raise exception 'LEAK: the contractor checked an item'; end if; end;
  begin insert into concrete_pours (project_id, phase_id, poured_on, location, qty_m3, supplier) values (v_project, v_phase, private.today_tripoli(), 'x', 1, 'y'); raise exception 'LEAK: the contractor wrote a pour';
  exception when insufficient_privilege then null; end;
  begin insert into documents (project_id, kind, storage_path, title, content_type, size_bytes) values (v_project, 'plan', v_project || '/documents/' || gen_random_uuid() || '.pdf', 'x', 'application/pdf', 1); raise exception 'LEAK: the contractor wrote a document';
  exception when insufficient_privilege then null; end;
  begin insert into expenses (project_id, amount_lyd, paid_on) values (v_project, 1, private.today_tripoli()); raise exception 'LEAK: the contractor wrote an expense';
  exception when insufficient_privilege then null; end;
  update issues set status = 'in_progress' where title = 'عيب المقاول';
  reset role;
  if not exists (select 1 from audit_log where table_name = 'issues' and actor_id = '00000000-0000-0000-0000-0000000000b2' and detail -> 'after' ->> 'title' = 'عيب المقاول') then
    raise exception 'FAIL: the contractor''s change of a defect was not audited';
  end if;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b2';
  raise notice 'OK: the contractor writes no checklist, pour, document or money';
end $$;
reset role;

-- the money flag lets read, never write; the old viewer reads only; the stranger writes nothing
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000b3';
do $$
declare v_project uuid;
begin
  reset role; select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b3';
  begin insert into expenses (project_id, amount_lyd, paid_on) values (v_project, 1, private.today_tripoli()); raise exception 'LEAK: money to read became money to write';
  exception when insufficient_privilege then null; end;
  begin insert into contracts (project_id, title, contractor, value_lyd) values (v_project, 'عقد غير مسموح', 'مقاول غير مسموح', 1); raise exception 'LEAK: a contract written with the money flag';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the money flag is to read only';
end $$;
do $$
declare v_project uuid; v_list uuid; n int;
begin
  reset role; select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b3';
  select id into v_list from checklists where project_id = v_project and kind = 'readiness' limit 1;
  if v_list is null then raise exception 'FAIL: the engineer with money does not see the readiness list'; end if;
  update checklist_items set note = 'x' where checklist_id = v_list; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the money flag let an engineer write the readiness items'; end if;
  update checklists set title = 'عنوان جديد' where id = v_list; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the money flag let an engineer write the readiness list'; end if;
  raise notice 'OK: the readiness list is read with money but never written by a member';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000b5';
do $$
declare v_project uuid;
begin
  reset role; select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b5';
  begin insert into tasks (project_id, title) values (v_project, 'x'); raise exception 'LEAK: the old viewer wrote';
  exception when insufficient_privilege then null; end;
  begin perform private.log_audit(v_project, 'x', 'y'); raise exception 'LEAK: the old viewer wrote the audit log';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the old viewer writes nothing';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000b6';
do $$
declare v_project uuid;
begin
  reset role; select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b6';
  insert into tasks (project_id, title) values (v_project, 'مهمة المحرر القديم');
  insert into contracts (project_id, title, contractor, value_lyd) values (v_project, 'عقد المحرر القديم', 'مقاول قديم', 1);
  raise notice 'OK: the old editor still writes everywhere';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000b4';
do $$
declare v_project uuid;
begin
  reset role; select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000b4';
  begin insert into tasks (project_id, title) values (v_project, 'x'); raise exception 'LEAK: a stranger wrote a task';
  exception when insufficient_privilege then null; end;
  begin insert into issues (project_id, title, severity) values (v_project, 'x', 'minor'); raise exception 'LEAK: a stranger wrote a defect';
  exception when insufficient_privilege then null; end;
  begin perform private.emit_event(v_project, 'x.y', '{}'::jsonb); raise exception 'LEAK: a stranger emitted an event';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: a stranger writes nothing';
end $$;
reset role;

-- the owner's own header: role owner, money on
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  if not exists (select 1 from project_header_v where my_role = 'owner' and can_see_money) then raise exception 'FAIL: the owner''s header'; end if;
  raise notice 'OK: the owner sees their project as owner, with money';
end $$;
reset role;

-- 6. The owner lists the members with their names, and removes one: the member loses the project at once, and it is audited
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  if (select count(*) from project_members_v where project_id = v_project) <> 5 then raise exception 'FAIL: the owner should list five members'; end if;
  if not exists (select 1 from project_members_v where user_id = '00000000-0000-0000-0000-0000000000b1' and full_name = 'م. أحمد المهندس' and role = 'engineer') then
    raise exception 'FAIL: the list lacks the name or the role';
  end if;
  if (select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'project_members_v')
     <> 'can_see_money,created_at,full_name,project_id,role,user_id' then raise exception 'FAIL: the members view has other columns (an identity number?)'; end if;
  delete from project_members where user_id = '00000000-0000-0000-0000-0000000000b2';
  raise notice 'OK: the owner lists the members (name and role only) and removes one';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000b2';
do $$ begin
  if exists (select 1 from tasks) or exists (select 1 from project_header_v) then raise exception 'LEAK: a removed member still reads the project'; end if;
  begin insert into tasks (project_id, title) values ((select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a1'), 'x'); exception when others then null; end;
  raise notice 'OK: a removed member reads nothing';
end $$;
reset role;
do $$ begin
  if not exists (select 1 from audit_log where table_name = 'project_members' and action = 'member_removed' and detail ->> 'user_id' = '00000000-0000-0000-0000-0000000000b2'
                   and actor_id = '00000000-0000-0000-0000-0000000000a1') then raise exception 'FAIL: the removal was not audited'; end if;
  raise notice 'OK: the removal is audited';
end $$;

-- 7. Storage rules by folder (the policies call these; the real policies exist only on Supabase)
do $$
declare v_project uuid; v text;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  if private.area_of_path(v_project || '/photos/a.jpg') <> 'photos' or private.area_of_path(v_project || '/documents/a.pdf') <> 'documents'
     or private.area_of_path(v_project || '/checklists/a.jpg') <> 'checklists' or private.area_of_path(v_project || '/issues/a.jpg') <> 'issues'
     or private.area_of_path(v_project || '/receipts/a.jpg') <> 'money' or private.area_of_path(v_project || '/anything/a.jpg') <> 'money'
     or private.area_of_path(v_project || '/x.jpg') <> 'money' then raise exception 'FAIL: the folder of a path does not give its area'; end if;
  -- engineer b1
  perform set_config('app.uid', '00000000-0000-0000-0000-0000000000b1', false); set role authenticated;
  if not private.can_read_file(v_project || '/photos/a.jpg') or not private.can_read_file(v_project || '/documents/a.pdf') then raise exception 'FAIL: the engineer cannot read files'; end if;
  if private.can_read_file(v_project || '/receipts/a.jpg') then raise exception 'LEAK: the engineer reads a receipt without money'; end if;
  if not private.can_write_file(v_project || '/photos/a.jpg') or not private.can_write_file(v_project || '/documents/a.pdf')
     or not private.can_write_file(v_project || '/checklists/a.jpg') or not private.can_write_file(v_project || '/issues/a.jpg') then raise exception 'FAIL: the engineer cannot write files'; end if;
  if private.can_write_file(v_project || '/receipts/a.jpg') then raise exception 'LEAK: the engineer writes a receipt'; end if;
  reset role;
  -- contractor b2 was removed; use b5 (old viewer): reads receipts, writes nothing
  perform set_config('app.uid', '00000000-0000-0000-0000-0000000000b5', false); set role authenticated;
  if not private.can_read_file(v_project || '/receipts/a.jpg') or private.can_write_file(v_project || '/photos/a.jpg') then raise exception 'FAIL: the old viewer files'; end if;
  reset role;
  -- money engineer b3 reads receipts but does not write them
  perform set_config('app.uid', '00000000-0000-0000-0000-0000000000b3', false); set role authenticated;
  if not private.can_read_file(v_project || '/receipts/a.jpg') or private.can_write_file(v_project || '/receipts/a.jpg') then raise exception 'FAIL: the money flag and receipts'; end if;
  reset role;
  -- owner and stranger
  perform set_config('app.uid', '00000000-0000-0000-0000-0000000000a1', false); set role authenticated;
  if not private.can_read_file(v_project || '/receipts/a.jpg') or not private.can_write_file(v_project || '/receipts/a.jpg') then raise exception 'FAIL: the owner and receipts'; end if;
  reset role;
  perform set_config('app.uid', '00000000-0000-0000-0000-0000000000b4', false); set role authenticated;
  if private.can_read_file(v_project || '/photos/a.jpg') or private.can_write_file(v_project || '/photos/a.jpg') or private.can_read_file('not-a-project/photos/a.jpg') then
    raise exception 'LEAK: a stranger and files';
  end if;
  reset role;
  raise notice 'OK: files follow the folder: photos, documents, checklists and issues by area, receipts as money';
end $$;

-- 8. Privileges: the new functions and views are not for anon; the helpers are for signed-in users only
do $$ begin
  if has_function_privilege('anon', 'public.add_project_member(uuid, text, text, boolean)', 'execute') then raise exception 'LEAK: anon can call add_project_member'; end if;
  if has_function_privilege('anon', 'private.can_write_area(uuid, text)', 'execute') or has_function_privilege('anon', 'private.can_read_money(uuid)', 'execute')
     or has_function_privilege('anon', 'private.member_user_id(uuid, text)', 'execute') or has_function_privilege('anon', 'private.is_writer(uuid)', 'execute') then
    raise exception 'LEAK: anon can call a helper of 0035';
  end if;
  if has_table_privilege('anon', 'public.project_header_v', 'select') or has_table_privilege('anon', 'public.project_members_v', 'select') then raise exception 'LEAK: anon reads a members view'; end if;
  if not has_table_privilege('authenticated', 'public.project_header_v', 'select') or has_table_privilege('authenticated', 'public.project_header_v', 'insert') then raise exception 'FAIL: the header view privileges'; end if;
  if has_function_privilege('authenticated', 'private.project_members_guard()', 'execute') or has_function_privilege('authenticated', 'private.project_members_audit()', 'execute') then
    raise exception 'LEAK: a trigger function of 0035 is callable';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef and p.proname = 'add_project_member') then
    raise exception 'FAIL: add_project_member must be security invoker';
  end if;
  raise notice 'OK: privileges of the members functions and views';
end $$;

-- 9. The policies: money tables read by can_read_money, area tables written by can_write_area (the rule is in the policy, not only the helper)
do $$
declare t text;
begin
  foreach t in array array['budget_categories', 'exchange_rates', 'expenses', 'contracts', 'payments', 'change_orders', 'expected_income',
                           'obligations', 'purchases', 'price_records', 'decision_scenarios'] loop
    if not exists (select 1 from pg_policies where tablename = t and policyname = 'read_' || t and qual like '%can_read_money%') then
      raise exception 'FAIL: % is not read through can_read_money', t;
    end if;
    if not exists (select 1 from pg_policies where tablename = t and policyname = 'write_' || t and qual like '%can_write(%') then
      raise exception 'FAIL: % is not written by the owner only', t;
    end if;
  end loop;
  foreach t in array array['tasks', 'issues', 'concrete_pours', 'photos', 'documents'] loop
    if not exists (select 1 from pg_policies where tablename = t and policyname = 'write_' || t and qual like '%can_write_area%') then
      raise exception 'FAIL: % is not written by area', t;
    end if;
  end loop;
  raise notice 'OK: the policies name their helpers';
end $$;
