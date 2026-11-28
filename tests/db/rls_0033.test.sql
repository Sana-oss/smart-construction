-- Tests for the read-only share link (migration 0033; FR-ID-04, UC-28). Uses Owner One (...a1) and Owner Two (...a2) from
-- rls_0006.test.sql, one project each. The visitor is the role anon, recognized only by the token in the request header
-- (PostgREST exposes the headers as the setting request.headers).
reset role;

-- helper: the hash of a token, as the app makes it (the token itself is never stored)
create schema t0033;
create function t0033.hash(t text) returns text language sql immutable as $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
grant usage on schema t0033 to anon, authenticated;

-- 0. Something to share, made by the owner the usual way
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid; v_phase uuid; v_template uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  select id into v_phase from phases where project_id = v_project and position = 2;
  select id into v_template from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل الصب';
  perform create_checklist(v_project, v_phase, 'فحص صب سقف المشاركة', v_template);
  perform create_readiness_checklist(v_project);
  begin perform create_stop_plan(v_project, v_phase); exception when others then null; end;
  insert into tasks (project_id, phase_id, title) values (v_project, v_phase, 'مهمة المشاركة');
  insert into issues (project_id, title, severity, location, responsible) values (v_project, 'عيب المشاركة', 'major', 'الدور الأول', 'شركة البناء');
  insert into concrete_pours (project_id, phase_id, poured_on, location, qty_m3, supplier) values (v_project, v_phase, private.today_tripoli(), 'سقف الدور الأول', 30, 'مصنع الخرسانة');
  insert into contracts (project_id, title, contractor, value_lyd) values (v_project, 'عقد لا يظهر للمهندس', 'مقاول سري', 90000);
  raise notice 'OK: data to share made';
end $$;

-- 1. The owner makes links (project A: all sections; phases only; one to revoke; one to expire), a second owner makes one for B
do $$
declare v_a uuid; v_b uuid; v_uid constant uuid := '00000000-0000-0000-0000-0000000000a1';
begin
  select id into v_a from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  insert into shared_reports (project_id, token_hash, expires_at, created_by, label, scope) values
    (v_a, t0033.hash('tokenA-all-0123456789-0123456789-abcdef'), now() + interval '7 days', v_uid, 'المهندس أحمد', array['phases','checklists','issues','concrete']),
    (v_a, t0033.hash('tokenA-phases-0123456789-0123456789-abc'), now() + interval '14 days', v_uid, 'المورد', array['phases']),
    (v_a, t0033.hash('tokenA-issues-0123456789-0123456789-abc'), now() + interval '7 days', v_uid, 'عيوب فقط', array['issues']),
    (v_a, t0033.hash('tokenA-revoked-0123456789-0123456789-ab'), now() + interval '7 days', v_uid, null, array['phases','issues']),
    (v_a, t0033.hash('tokenA-expired-0123456789-0123456789-ab'), now() + interval '7 days', v_uid, null, array['phases','issues']);
  raise notice 'OK: the owner makes links';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_b uuid;
begin
  select id into v_b from projects where owner_id = '00000000-0000-0000-0000-0000000000a2';
  insert into shared_reports (project_id, token_hash, expires_at, created_by, scope)
    values (v_b, t0033.hash('tokenB-all-0123456789-0123456789-abcdef'), now() + interval '7 days', '00000000-0000-0000-0000-0000000000a2', array['phases','checklists','issues','concrete']);
  raise notice 'OK: the second owner makes a link for the second project';
end $$;

-- the revoked one, by the owner; the expired one, by moving its dates into the past (superuser, the guard off for this setup only)
set app.uid = '00000000-0000-0000-0000-0000000000a1';
update shared_reports set revoked = true where token_hash = t0033.hash('tokenA-revoked-0123456789-0123456789-ab');
reset role;
alter table shared_reports disable trigger shared_reports_guard;
update shared_reports set created_at = now() - interval '10 days', expires_at = now() - interval '1 day' where token_hash = t0033.hash('tokenA-expired-0123456789-0123456789-ab');
alter table shared_reports enable trigger shared_reports_guard;

-- what the visitor must never see, worked out as the superuser: A's phases and checklists (for B's link), and the items of A's readiness and stop plan lists
do $$
declare v_a uuid := (select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a1');
begin
  perform set_config('test.a_phases', (select string_agg(id::text, ',') from phases where project_id = v_a), false);
  perform set_config('test.a_lists', (select string_agg(id::text, ',') from checklists where project_id = v_a), false);
  perform set_config('test.hidden_lists', (select string_agg(id::text, ',') from checklists where project_id = v_a and kind in ('readiness', 'safe_stop')), false);
  if (select count(*) from checklist_items where checklist_id = any(string_to_array(current_setting('test.hidden_lists'), ',')::uuid[])) = 0 then
    raise exception 'FAIL: no readiness or stop plan items to prove the exclusion';
  end if;
end $$;

-- 2. The visitor with the link of project A, all sections. A visitor has no user: auth.uid() is null (the test stand-in reads app.uid).
reset app.uid;
set role anon;
select set_config('request.headers', '{"x-share-token":"tokenA-all-0123456789-0123456789-abcdef","accept":"*/*"}', false);
do $$
begin
  if (select count(*) from share_info_v) <> 1 then raise exception 'FAIL: the link shows no project'; end if;
  if not exists (select 1 from share_info_v where scope @> array['phases','checklists','issues','concrete']) then raise exception 'FAIL: the scope is not shown'; end if;
  if not exists (select 1 from share_info_v where expires_at between now() + interval '6 days' and now() + interval '8 days') then raise exception 'FAIL: the info view does not show this link''s expiry'; end if;
  if (select count(*) from share_phases_v) < 2 then raise exception 'FAIL: phases not shown'; end if;
  if not exists (select 1 from share_tasks_v where title = 'مهمة المشاركة') then raise exception 'FAIL: tasks not shown'; end if;
  if not exists (select 1 from share_checklists_v where title = 'فحص صب سقف المشاركة' and phase_name is not null) then raise exception 'FAIL: the checklist is not shown with its phase'; end if;
  if (select count(*) from share_checklist_items_v i join share_checklists_v c on c.id = i.checklist_id where c.title = 'فحص صب سقف المشاركة') <> 11 then raise exception 'FAIL: the checklist items are not shown'; end if;
  if not exists (select 1 from share_issues_v where title = 'عيب المشاركة' and severity = 'major') then raise exception 'FAIL: the defect is not shown'; end if;
  if not exists (select 1 from share_pours_v where supplier = 'مصنع الخرسانة' and qty_m3 = 30) then raise exception 'FAIL: the pour is not shown'; end if;
  raise notice 'OK: a valid link shows every section it includes';
end $$;

-- only the technical checklists: the readiness list and the stop plan stay out
do $$
declare v_hidden int;
begin
  if exists (select 1 from share_checklists_v where kind in ('readiness', 'safe_stop')) then raise exception 'LEAK: readiness or stop plan checklist shown'; end if;
  if exists (select 1 from share_checklist_items_v where checklist_id = any(string_to_array(current_setting('test.hidden_lists'), ',')::uuid[])) then raise exception 'LEAK: items of the readiness or stop plan list shown'; end if;
  reset role;
  select count(*) into v_hidden from checklists where kind in ('readiness', 'safe_stop') and project_id = (select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a1');
  set role anon;
  if v_hidden = 0 then raise exception 'FAIL: no readiness or stop plan checklist to prove the exclusion'; end if;
  raise notice 'OK: readiness and stop plan checklists are left out';
end $$;

-- 3. A link with fewer sections shows fewer
select set_config('request.headers', '{"x-share-token":"tokenA-phases-0123456789-0123456789-abc"}', false);
do $$
begin
  if (select count(*) from share_phases_v) < 2 then raise exception 'FAIL: phases not shown for the phases-only link'; end if;
  if (select count(*) from share_checklists_v) + (select count(*) from share_checklist_items_v) + (select count(*) from share_issues_v) + (select count(*) from share_pours_v) <> 0 then
    raise exception 'LEAK: a section outside the link''s scope is shown';
  end if;
  if not exists (select 1 from share_info_v where scope = array['phases'] and expires_at between now() + interval '13 days' and now() + interval '15 days') then
    raise exception 'FAIL: the info view does not show the narrower scope and its own expiry';
  end if;
  raise notice 'OK: a link shows only the sections it includes';
end $$;

-- a link without the phases section shows no phases and no tasks, only what it includes
select set_config('request.headers', '{"x-share-token":"tokenA-issues-0123456789-0123456789-abc"}', false);
do $$
begin
  if exists (select 1 from share_phases_v) or exists (select 1 from share_tasks_v) then raise exception 'LEAK: phases or tasks shown to a link that does not include them'; end if;
  if not exists (select 1 from share_issues_v where title = 'عيب المشاركة') or not exists (select 1 from share_info_v) then raise exception 'FAIL: the issues-only link shows nothing'; end if;
  raise notice 'OK: a link without the phases section shows no phases';
end $$;

-- 4. The link of project B shows B only
select set_config('request.headers', '{"x-share-token":"tokenB-all-0123456789-0123456789-abcdef"}', false);
do $$
declare v_names text;
begin
  select string_agg(name, '|') into v_names from share_info_v;
  reset role;
  if v_names is distinct from (select name from projects where owner_id = '00000000-0000-0000-0000-0000000000a2') then raise exception 'FAIL: the link of B shows another project: %', v_names; end if;
  set role anon;
  if exists (select 1 from share_issues_v where title = 'عيب المشاركة') or exists (select 1 from share_pours_v where supplier = 'مصنع الخرسانة') or exists (select 1 from share_tasks_v where title = 'مهمة المشاركة') then
    raise exception 'LEAK: the link of B shows the data of A';
  end if;
  if exists (select 1 from share_phases_v where id = any(string_to_array(current_setting('test.a_phases'), ',')::uuid[]))
     or exists (select 1 from share_checklists_v where id = any(string_to_array(current_setting('test.a_lists'), ',')::uuid[]))
     or exists (select 1 from share_checklist_items_v where checklist_id = any(string_to_array(current_setting('test.a_lists'), ',')::uuid[])) then
    raise exception 'LEAK: the link of B shows the phases or checklists of A';
  end if;
  if (select count(*) from share_phases_v) < 1 then raise exception 'FAIL: the link of B shows no phases of its own'; end if;
  raise notice 'OK: a link shows its own project only';
end $$;

-- 5. No valid token: nothing, whatever the reason
do $$
declare h text; n int;
begin
  foreach h in array array[
    null,
    '',
    'not json',
    '{}',
    '{"x-share-token":""}',
    '{"x-share-token":"short"}',
    '{"x-share-token":"tokenA-all-0123456789-0123456789-abcdeg"}',          -- one letter off
    '{"x-share-token":"TOKENA-ALL-0123456789-0123456789-ABCDEF"}',          -- other case
    '{"X-Share-Token":"tokenA-all-0123456789-0123456789-abcdef"}',          -- not the header name PostgREST gives
    '{"x-share-token":"tokenA-revoked-0123456789-0123456789-ab"}',          -- revoked
    '{"x-share-token":"tokenA-expired-0123456789-0123456789-ab"}',          -- expired
    '{"x-share-token":"' || repeat('a', 300) || '"}'
  ] loop
    perform set_config('request.headers', h, false);
    select (select count(*) from share_info_v) + (select count(*) from share_phases_v) + (select count(*) from share_tasks_v) + (select count(*) from share_checklists_v)
         + (select count(*) from share_checklist_items_v) + (select count(*) from share_issues_v) + (select count(*) from share_pours_v) into n;
    if n <> 0 then raise exception 'LEAK: % rows for the header %', n, coalesce(left(h, 60), 'null'); end if;
  end loop;
  raise notice 'OK: no token, a wrong, short, revoked or expired one: nothing';
end $$;

-- 6. With a valid token the visitor still reaches NO table
select set_config('request.headers', '{"x-share-token":"tokenA-all-0123456789-0123456789-abcdef"}', false);
do $$
declare t text; n bigint;
begin
  foreach t in array array['projects','phases','tasks','profiles','project_members','shared_reports','expenses','contracts','payments','change_orders',
                           'budget_categories','documents','photos','checklists','checklist_items','issues','concrete_pours','quantity_items','audit_log','outbox_events'] loop
    begin
      execute format('select count(*) from public.%I', t) into n;
      if n <> 0 then raise exception 'LEAK: the visitor reads % rows of %', n, t; end if;
    exception when insufficient_privilege then null; -- refused outright is as good
    end;
  end loop;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (gen_random_uuid(), repeat('a', 64), now() + interval '1 day', gen_random_uuid(), array['phases']);
    raise exception 'LEAK: the visitor made a link';
  exception when insufficient_privilege or check_violation or foreign_key_violation then null; end;
  begin
    update phases set status = 'done';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'LEAK: the visitor changed a phase'; end if;
  exception when insufficient_privilege then null; end;
  begin
    insert into share_phases_v (id, position, name, status) values (gen_random_uuid(), 1, 'x', 'done');
    raise exception 'LEAK: the visitor wrote through a view';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK: the visitor reads no table and writes nothing';
end $$;

-- 7. Who may run the functions and read the views
reset role;
do $$
declare v record;
begin
  -- anon runs exactly the four functions the views call (a view's functions are checked on the caller); the hashing helper stays internal
  if not (has_function_privilege('anon', 'private.share_project()', 'execute') and has_function_privilege('anon', 'private.share_has(text)', 'execute')
          and has_function_privilege('anon', 'private.share_scope()', 'execute') and has_function_privilege('anon', 'private.share_expiry()', 'execute')) then
    raise exception 'FAIL: the views cannot run for anon';
  end if;
  if has_function_privilege('anon', 'private.share_token_hash()', 'execute') or has_function_privilege('authenticated', 'private.share_token_hash()', 'execute')
     or has_function_privilege('anon', 'private.share_link()', 'execute') or has_function_privilege('authenticated', 'private.share_link()', 'execute') then
    raise exception 'LEAK: a role may run the hashing helper or read a link row';
  end if;
  if has_function_privilege('authenticated', 'private.share_project()', 'execute') or has_function_privilege('authenticated', 'private.share_has(text)', 'execute')
     or has_function_privilege('authenticated', 'private.share_scope()', 'execute') or has_function_privilege('authenticated', 'private.share_expiry()', 'execute') then
    raise exception 'LEAK: signed-in users may run the share functions';
  end if;
  if not has_table_privilege('anon', 'public.share_info_v', 'select') or has_table_privilege('authenticated', 'public.share_info_v', 'select') then
    raise exception 'FAIL: only anon reads the share views';
  end if;
  for v in select unnest(array['share_info_v','share_phases_v','share_tasks_v','share_checklists_v','share_checklist_items_v','share_issues_v','share_pours_v']) as name loop
    if has_table_privilege('anon', 'public.' || v.name, 'insert') or has_table_privilege('anon', 'public.' || v.name, 'update') or has_table_privilege('anon', 'public.' || v.name, 'delete') then
      raise exception 'LEAK: anon may write through %', v.name;
    end if;
  end loop;
  raise notice 'OK: anon runs only the four functions the views call and only selects the views';
end $$;

-- 8. The views list only the intended columns (a column added to a table later never appears by itself)
do $$
declare v record;
begin
  for v in select * from (values
    -- 0040 added the period of the link at the end (S05/S06; tested in rls_0040).
    ('share_info_v', 'name,city,project_type,scope,expires_at,period_from,period_to'),
    ('share_phases_v', 'id,position,name,status,planned_start,planned_end,actual_start,actual_end'),
    ('share_tasks_v', 'phase_id,title,status,due_date'),
    ('share_checklists_v', 'id,phase_id,phase_name,kind,title,status,template_status,created_at,completed_at'),
    ('share_checklist_items_v', 'id,checklist_id,position,text,result,note,responsible,recheck_on,checked_at,requires_photo'),
    ('share_issues_v', 'id,phase_id,kind,severity,status,title,location,responsible,description,due_on,started_at,closed_at,created_at'),
    ('share_pours_v', 'id,phase_id,poured_on,location,qty_m3,supplier,cube_samples,mix_ref,delivery_ref,curing_until,formwork_on,curing_done_at,formwork_done_at,note,created_at')
  ) as t(view_name, cols) loop
    if (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = v.view_name) <> v.cols then
      raise exception 'FAIL: columns of % are not the intended ones', v.view_name;
    end if;
  end loop;
  raise notice 'OK: every view lists exactly its intended columns';
end $$;

-- 9. Rules on the links themselves (as the owner)
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_a uuid; v_uid constant uuid := '00000000-0000-0000-0000-0000000000a1'; v_id uuid;
begin
  select id into v_a from projects where owner_id = v_uid;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('x1-0123456789-0123456789-0123456789-ab'), now() + interval '7 days', v_uid, '{}');
    raise exception 'FAIL: a link with no section accepted';
  exception when check_violation then raise notice 'OK: a link needs a section'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('x2-0123456789-0123456789-0123456789-ab'), now() + interval '7 days', v_uid, array['expenses']);
    raise exception 'FAIL: a link with a section outside the four accepted';
  exception when check_violation then raise notice 'OK: only the four sections'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('x3-0123456789-0123456789-0123456789-ab'), now() + interval '32 days', v_uid, array['phases']);
    raise exception 'FAIL: a link longer than 31 days accepted';
  exception when check_violation then raise notice 'OK: a link lasts at most 31 days'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('x4-0123456789-0123456789-0123456789-ab'), now() - interval '1 hour', v_uid, array['phases']);
    raise exception 'FAIL: a link that ends before it starts accepted';
  exception when check_violation then raise notice 'OK: a link ends after it starts'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope, label) values (v_a, t0033.hash('x5-0123456789-0123456789-0123456789-ab'), now() + interval '7 days', v_uid, array['phases'], repeat('ب', 61));
    raise exception 'FAIL: a long label accepted';
  exception when check_violation then raise notice 'OK: label length'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, 'the-token-itself-is-not-a-hash', now() + interval '7 days', v_uid, array['phases']);
    raise exception 'FAIL: something that is not a sha-256 hex stored as the hash';
  exception when check_violation then raise notice 'OK: only a hash is stored'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('tokenA-all-0123456789-0123456789-abcdef'), now() + interval '7 days', v_uid, array['phases']);
    raise exception 'FAIL: the same token twice';
  exception when unique_violation then raise notice 'OK: a token is unique'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('x6-0123456789-0123456789-0123456789-ab'), now() + interval '7 days', '00000000-0000-0000-0000-0000000000a2', array['phases']);
    raise exception 'FAIL: a link made in another user''s name';
  exception when check_violation or insufficient_privilege then raise notice 'OK: the creator is the caller'; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope, revoked, revoked_at) values (v_a, t0033.hash('x7-0123456789-0123456789-0123456789-ab'), now() + interval '7 days', v_uid, array['phases'], true, now());
    raise exception 'FAIL: a link made already revoked';
  exception when check_violation then raise notice 'OK: a link is made active'; end;

  select id into v_id from shared_reports where token_hash = t0033.hash('tokenA-phases-0123456789-0123456789-abc');
  begin update shared_reports set scope = array['phases','issues'] where id = v_id; raise exception 'FAIL: the scope changed';
  exception when check_violation then raise notice 'OK: the scope does not change'; end;
  begin update shared_reports set expires_at = now() + interval '20 days' where id = v_id; raise exception 'FAIL: the expiry changed';
  exception when check_violation then raise notice 'OK: the expiry does not change'; end;
  begin update shared_reports set token_hash = t0033.hash('another-token-0123456789-0123456789-abc') where id = v_id; raise exception 'FAIL: the token changed';
  exception when check_violation then raise notice 'OK: the token does not change'; end;
  begin update shared_reports set created_at = now() - interval '1 day' where id = v_id; raise exception 'FAIL: the creation time changed';
  exception when check_violation then raise notice 'OK: the creation time does not change'; end;
  begin update shared_reports set project_id = (select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a2') where id = v_id; raise exception 'FAIL: the link moved';
  exception when check_violation or insufficient_privilege then raise notice 'OK: the link never moves to another owner''s project'; end;
  begin update shared_reports set created_by = '00000000-0000-0000-0000-0000000000a2' where id = v_id; raise exception 'FAIL: the creator changed';
  exception when check_violation then raise notice 'OK: the creator does not change'; end;
  update shared_reports set label = 'مورد الحديد' where id = v_id;
  if (select label from shared_reports where id = v_id) <> 'مورد الحديد' then raise exception 'FAIL: label not changed'; end if;
  begin update shared_reports set revoked_at = now() where id = v_id; raise exception 'FAIL: the revocation time set by hand';
  exception when check_violation then raise notice 'OK: the revocation time is the server''s'; end;
  update shared_reports set revoked_at = timestamptz '2000-01-01', revoked = true where id = v_id;
  if (select revoked_at from shared_reports where id = v_id) < timestamptz '2020-01-01' then raise exception 'FAIL: the revocation time came from the client'; end if;
  begin update shared_reports set revoked = false, revoked_at = null where id = v_id; raise exception 'FAIL: a revoked link came back';
  exception when check_violation then raise notice 'OK: a revoked link stays revoked'; end;
  begin update shared_reports set revoked = false where id = v_id; raise exception 'FAIL: a revoked link came back with its time kept';
  exception when check_violation then raise notice 'OK: not revoked means no revocation time'; end;
  begin update shared_reports set revoked_at = timestamptz '2000-01-01' where id = v_id; raise exception 'FAIL: the time of a revocation was edited';
  exception when check_violation then raise notice 'OK: the time of a revocation is not edited'; end;
end $$;

-- the link just revoked no longer works for the visitor
reset role;
reset app.uid;
set role anon;
select set_config('request.headers', '{"x-share-token":"tokenA-phases-0123456789-0123456789-abc"}', false);
do $$ begin
  if exists (select 1 from share_phases_v) or exists (select 1 from share_info_v) then raise exception 'FAIL: a revoked link still works'; end if;
  raise notice 'OK: revoking stops the link at once';
end $$;
reset role;

-- 10. The audit log says who made and revoked a link, never the token hash
do $$
begin
  if not exists (select 1 from audit_log where table_name = 'shared_reports' and action = 'created' and detail -> 'scope' ? 'issues') then raise exception 'FAIL: creating a link was not audited'; end if;
  if not exists (select 1 from audit_log where table_name = 'shared_reports' and action = 'revoked') then raise exception 'FAIL: revoking a link was not audited'; end if;
  if exists (select 1 from audit_log where table_name = 'shared_reports' and (detail::text ~ '[0-9a-f]{64}' or detail::text ilike '%token%')) then raise exception 'LEAK: the audit log holds a token hash'; end if;
  raise notice 'OK: links are audited, without the token hash';
end $$;

-- 11. A stranger and an editor: a link is the owner's alone
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_a uuid; n int;
begin
  select id into v_a from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  if (select count(*) from shared_reports where project_id = v_a) <> 0 then raise exception 'LEAK: a stranger reads the links of another project'; end if;
  update shared_reports set revoked = true where project_id = v_a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a stranger revoked a link'; end if;
  delete from shared_reports where project_id = v_a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a stranger deleted a link'; end if;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('stranger-0123456789-0123456789-0123456'), now() + interval '7 days', '00000000-0000-0000-0000-0000000000a2', array['phases']);
    raise exception 'LEAK: a stranger made a link for another project';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: a stranger can neither read, revoke, delete nor make a link for another project';
end $$;
reset role;
insert into project_members (project_id, user_id, role)
  select id, '00000000-0000-0000-0000-0000000000a2', 'editor' from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_a uuid;
begin
  select id into v_a from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  if (select count(*) from shared_reports where project_id = v_a) <> 0 then raise exception 'LEAK: an editor reads the links'; end if;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_a, t0033.hash('editor-0123456789-0123456789-01234567'), now() + interval '7 days', '00000000-0000-0000-0000-0000000000a2', array['phases']);
    raise exception 'LEAK: an editor made a link';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: an editor does not manage links either';
end $$;
reset role;
delete from project_members where user_id = '00000000-0000-0000-0000-0000000000a2';

-- 12. Deleting a link is audited, and it works no more
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
delete from shared_reports where token_hash = t0033.hash('tokenA-revoked-0123456789-0123456789-ab');
reset role;
do $$ begin
  if not exists (select 1 from audit_log where table_name = 'shared_reports' and action = 'deleted') then raise exception 'FAIL: the deletion was not audited'; end if;
  raise notice 'OK: deleting a link is audited';
end $$;
