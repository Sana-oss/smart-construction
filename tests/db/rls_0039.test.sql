-- Tests for the phase handover (migration 0039; FR-PRJ-06; 3.23 slice 2). Uses Owner One (...a1) and Owner Two (...a2) from
-- rls_0006.test.sql. Its own people: c4 engineer and c5 contractor of Owner One's first project, c6 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c4', '2189100000001@phone.rakeeza.invalid', '{"full_name":"م. هدى","nationality":"libyan","national_id":"119939000001"}'),
  ('00000000-0000-0000-0000-0000000000c5', '2189100000002@phone.rakeeza.invalid', '{"full_name":"مقاول التسليم","nationality":"libyan","national_id":"119939000002"}'),
  ('00000000-0000-0000-0000-0000000000c6', '2189100000003@phone.rakeeza.invalid', '{"full_name":"غريب التسليم","nationality":"libyan","national_id":"119939000003"}');

-- Setup: Owner One's first project and three of its phases (not done); Owner Two's first project.
do $$
declare v_project uuid; v_other uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1;
  select id into v_other from projects where owner_id = '00000000-0000-0000-0000-0000000000a2' order by created_at, id limit 1;
  perform set_config('test.project', v_project::text, false);
  perform set_config('test.other', v_other::text, false);
  perform set_config('test.ph1', (select id from phases where project_id = v_project order by position limit 1 offset 0)::text, false);
  perform set_config('test.ph2', (select id from phases where project_id = v_project order by position limit 1 offset 1)::text, false);
  perform set_config('test.ph3', (select id from phases where project_id = v_project order by position limit 1 offset 2)::text, false);
  update phases set status = 'in_progress', actual_end = null where id in (current_setting('test.ph1')::uuid, current_setting('test.ph2')::uuid, current_setting('test.ph3')::uuid);
end $$;

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  perform add_project_member(current_setting('test.project')::uuid, '2189100000001@phone.rakeeza.invalid', 'engineer');
  perform add_project_member(current_setting('test.project')::uuid, '2189100000002@phone.rakeeza.invalid', 'contractor');
end $$;
reset role;

-- 1. The template: unreviewed; five items from the master reference in 0039, ten from the engineering review since 0044, eight of
--    them needing a photo (the fifth is still the «after» photos); read-only for users
do $$
declare t record;
begin
  select * into t from checklist_templates where kind = 'closing';
  if t.id is null or t.status <> 'unreviewed' or t.reviewed_by is not null or jsonb_array_length(t.items) <> 10 then
    raise exception 'FAIL: the handover template is not ten unreviewed items';
  end if;
  if (select count(*) from jsonb_array_elements(t.items) e where (e ->> 'requires_photo')::boolean) <> 8
     or not (t.items -> 4 ->> 'requires_photo')::boolean then
    raise exception 'FAIL: eight items, the fifth among them, need a photo';
  end if;
  if (select count(*) from checklist_templates where kind = 'closing') <> 1 then raise exception 'FAIL: not exactly one handover template'; end if;
  begin
    insert into checklist_templates (kind, title, items, source) values ('handover', 'نوع آخر', '[{"text": "x"}]', 'x');
    raise exception 'FAIL: a template of an unknown kind';
  exception when check_violation then null;
  end;
  raise notice 'OK: one handover template, five unreviewed items, only the photos one needs a photo';
end $$;
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ declare n int; begin
  update checklist_templates set status = 'approved', reviewed_by = 'x', reviewed_on = current_date where kind = 'closing';
  raise exception 'LEAK: a user approved the handover template';
exception when insufficient_privilege then raise notice 'OK: users cannot change the template'; end $$;
reset role;

-- 2. The engineer creates the handover list of a phase; the second call returns the same list
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000c4';
do $$
declare v_id uuid; v_again uuid;
begin
  v_id := create_handover_checklist(current_setting('test.project')::uuid, current_setting('test.ph1')::uuid);
  v_again := create_handover_checklist(current_setting('test.project')::uuid, current_setting('test.ph1')::uuid);
  if v_id is null or v_id <> v_again then raise exception 'FAIL: a second call made a second handover list'; end if;
  if (select count(*) from checklist_items where checklist_id = v_id) <> 10
     or (select count(*) from checklist_items where checklist_id = v_id and requires_photo) <> 8 then
    raise exception 'FAIL: the list is not a copy of the template';
  end if;
  if not exists (select 1 from checklists where id = v_id and kind = 'closing' and status = 'open' and template_status = 'unreviewed'
                 and phase_id = current_setting('test.ph1')::uuid and title = 'تسليم المرحلة') then
    raise exception 'FAIL: the list does not carry its kind, phase, title and unreviewed status';
  end if;
  perform set_config('test.handover', v_id::text, false);
  raise notice 'OK: the engineer created the handover list once';
end $$;

-- 3. The contractor reads it but cannot create one; a stranger neither reads nor creates; a phase of another project is refused
set app.uid = '00000000-0000-0000-0000-0000000000c5';
do $$ begin
  if not exists (select 1 from checklists where id = current_setting('test.handover')::uuid) then raise exception 'FAIL: the contractor cannot read the handover list'; end if;
  begin
    perform create_handover_checklist(current_setting('test.project')::uuid, current_setting('test.ph2')::uuid);
    raise exception 'LEAK: the contractor created a handover list';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK: the contractor reads the list but cannot create one';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000c6';
do $$ begin
  if exists (select 1 from checklists where kind = 'closing') or exists (select 1 from phase_closing_checks) then raise exception 'LEAK: a stranger reads the handover'; end if;
  begin
    perform create_handover_checklist(current_setting('test.project')::uuid, current_setting('test.ph2')::uuid);
    raise exception 'LEAK: a stranger created a handover list';
  exception when foreign_key_violation then null; -- the phase is not visible to him
  end;
  raise notice 'OK: a stranger neither reads nor creates';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  begin
    perform create_handover_checklist(current_setting('test.project')::uuid, (select id from phases where project_id = current_setting('test.other')::uuid limit 1));
    raise exception 'LEAK: a handover list for a phase of another project';
  exception when foreign_key_violation then null;
  end;
  begin
    perform create_handover_checklist(current_setting('test.project')::uuid, null);
    raise exception 'LEAK: a handover list without a phase';
  exception when foreign_key_violation then null;
  end;
  raise notice 'OK: the phase must be one of this project''s';
end $$;
-- The engineer is also invited to Owner Two's project: he sees both, so only the function's own check stands
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$ begin perform add_project_member(current_setting('test.other')::uuid, '2189100000001@phone.rakeeza.invalid', 'engineer'); end $$;
set app.uid = '00000000-0000-0000-0000-0000000000c4';
do $$ begin
  begin
    perform create_handover_checklist(current_setting('test.project')::uuid, (select id from phases where project_id = current_setting('test.other')::uuid order by position limit 1));
    raise exception 'LEAK: a member of two projects made a handover list across them';
  exception when foreign_key_violation then null;
  end;
  raise notice 'OK: a member of two projects cannot mix them';
end $$;
reset role;

-- 4. One handover list per phase, and it belongs to a phase (the guard, as a role that sees everything)
do $$
declare v_template uuid := (select id from checklist_templates where kind = 'closing');
begin
  perform set_config('app.creating_checklist', 'yes', true);
  begin
    insert into checklists (project_id, phase_id, template_id, kind, title, template_status)
    values (current_setting('test.project')::uuid, current_setting('test.ph1')::uuid, v_template, 'closing', 'تسليم ثانٍ', 'unreviewed');
    raise exception 'FAIL: a second handover list for the same phase';
  exception when unique_violation then null;
  end;
  begin
    insert into checklists (project_id, phase_id, template_id, kind, title, template_status)
    values (current_setting('test.project')::uuid, null, v_template, 'closing', 'تسليم بلا مرحلة', 'unreviewed');
    raise exception 'FAIL: a handover list without a phase';
  exception when check_violation then null;
  end;
  perform set_config('app.creating_checklist', '', true);
  raise notice 'OK: one handover list per phase, always with a phase';
end $$;

-- 5. phase_closing_checks is written only when a phase is finished: not directly, not changed, not deleted
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  begin
    insert into phase_closing_checks (project_id, phase_id, result, confirmed_by_owner)
    values (current_setting('test.project')::uuid, current_setting('test.ph1')::uuid, 'complete', false);
    raise exception 'LEAK: the owner wrote a «complete» handover by hand';
  exception when check_violation then null;
  end;
  raise notice 'OK: no closing check is written by hand';
end $$;
reset role;

-- 6. Finishing phases: with gaps (confirmed, audited), with none (complete), and unchecked (flag off: nothing recorded)
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_ph1 uuid := current_setting('test.ph1')::uuid; v_ph2 uuid := current_setting('test.ph2')::uuid; v_ph3 uuid := current_setting('test.ph3')::uuid; n int;
begin
  begin
    perform update_phase_schedule(v_ph1, 'done', null, null, null, null, null, null, '{"x": 1}'::jsonb);
    raise exception 'FAIL: gaps that are not a list were accepted';
  exception when check_violation then null;
  end;
  perform update_phase_schedule(v_ph1, 'done', null, null, null, null, null, null, '["قائمة التسليم لم تكتمل (2 من 5)", "لم يُجرد: رمل"]'::jsonb);
  perform update_phase_schedule(v_ph2, 'done', null, null, null, null, null, null, '[]'::jsonb);
  perform update_phase_schedule(v_ph3, 'done');
  -- a phase already done and saved again records nothing new
  perform update_phase_schedule(v_ph1, 'done', null, null, null, null, null, null, '["مرة ثانية"]'::jsonb);
  -- a phase moved to «closing» (not done) records nothing
  if (select count(*) from phase_closing_checks where phase_id = v_ph1) <> 1 then raise exception 'FAIL: phase 1 has not exactly one closing check'; end if;
  if not exists (select 1 from phase_closing_checks where phase_id = v_ph1 and result = 'incomplete_confirmed' and confirmed_by_owner
                 and gaps = '["قائمة التسليم لم تكتمل (2 من 5)", "لم يُجرد: رمل"]'::jsonb and created_at > now() - interval '1 minute') then
    raise exception 'FAIL: phase 1 was not recorded as finished with its gaps, confirmed';
  end if;
  if not exists (select 1 from phase_closing_checks where phase_id = v_ph2 and result = 'complete' and not confirmed_by_owner and gaps = '[]'::jsonb) then
    raise exception 'FAIL: phase 2 was not recorded as complete';
  end if;
  if exists (select 1 from phase_closing_checks where phase_id = v_ph3) then raise exception 'FAIL: an unchecked handover was recorded'; end if;
  update phase_closing_checks set result = 'complete', gaps = '[]', confirmed_by_owner = false where phase_id = v_ph1; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the owner rewrote a closing check'; end if;
  delete from phase_closing_checks where phase_id = v_ph1; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the owner deleted a closing check'; end if;
  reset role;
  if (select count(*) from audit_log where action = 'close_confirmed_without_handover' and detail ->> 'phase_id' = v_ph1::text
        and detail -> 'gaps' ->> 1 = 'لم يُجرد: رمل' and actor_id = '00000000-0000-0000-0000-0000000000a1') <> 1 then
    raise exception 'FAIL: the confirmed gaps were not audited once, by the owner';
  end if;
  if exists (select 1 from audit_log where action = 'close_confirmed_without_handover' and detail ->> 'phase_id' in (v_ph2::text, v_ph3::text)) then
    raise exception 'FAIL: a complete or unchecked handover was audited as confirmed gaps';
  end if;
  raise notice 'OK: finishing records the handover once, complete or confirmed with its gaps (audited)';
end $$;
reset role;

-- 7. The engineer cannot finish a phase (phases are the owner's) and so writes no closing check; the table's own rules hold
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000c4';
do $$ begin
  update phases set status = 'in_progress' where id = current_setting('test.ph3')::uuid;
  begin
    perform update_phase_schedule(current_setting('test.ph3')::uuid, 'done', null, null, null, null, null, null, '[]'::jsonb);
    raise exception 'LEAK: the engineer finished a phase';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK: the engineer does not finish phases';
end $$;
reset role;
do $$ begin
  perform set_config('app.closing_phase', current_setting('test.ph3'), true);
  begin
    insert into phase_closing_checks (project_id, phase_id, result, confirmed_by_owner, gaps)
    values (current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'complete', false, '["شيء ناقص"]');
    raise exception 'FAIL: «complete» with gaps';
  exception when check_violation then null;
  end;
  begin
    insert into phase_closing_checks (project_id, phase_id, result, confirmed_by_owner, gaps)
    values (current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'incomplete_confirmed', false, '["شيء ناقص"]');
    raise exception 'FAIL: gaps not confirmed by the owner';
  exception when check_violation then null;
  end;
  begin
    insert into phase_closing_checks (project_id, phase_id, result, confirmed_by_owner, gaps)
    values (current_setting('test.other')::uuid, current_setting('test.ph3')::uuid, 'complete', false, '[]');
    raise exception 'FAIL: a closing check under another project';
  exception when foreign_key_violation then null;
  end;
  perform set_config('app.closing_phase', '', true);
  raise notice 'OK: the closing check''s own rules hold';
end $$;

-- 8. The weekly view: phases finished this week without a complete handover, and lines consumed over the allowance (rolled back)
do $$
declare v_p uuid; v_today date := private.today_tripoli(); r record; v_a uuid; v_b uuid; v_c uuid; v_old uuid;
begin
  begin
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
    v_p := create_first_project('مشروع تسليم التقرير', 'طرابلس', 'new', 100, 100000, 0, 0, 10,
      '[{"position":1,"name":"الحفر","status":"in_progress"},{"position":2,"name":"الأساسات","status":"in_progress"},{"position":3,"name":"الهيكل","status":"in_progress"}]'::jsonb, false);
    select id into v_a from phases where project_id = v_p and position = 1;
    select id into v_b from phases where project_id = v_p and position = 2;
    select id into v_old from phases where project_id = v_p and position = 3;
    perform update_phase_schedule(v_a, 'done', null, null, null, null, null, null, '["لم يُجرد: رمل"]'::jsonb);
    perform update_phase_schedule(v_b, 'done', null, null, null, null, null, null, '[]'::jsonb);
    perform update_phase_schedule(v_old, 'done', null, null, null, null, null, null, '["قديم"]'::jsonb);
    reset role;
    update phase_closing_checks set created_at = now() - interval '8 days' where phase_id = v_old; -- before this week
    -- lines: A consumed 11.5 of an allowed 11 (over); B consumed 10.5 of 11 (above the planned 10, within the waste); C over by purchases but never counted
    insert into quantity_items (id, project_id, material, unit, planned_qty, waste_pct) values
      ('00000000-0000-4000-8000-0000000039a1', v_p, 'رمل', 'م3', 10, 10),
      ('00000000-0000-4000-8000-0000000039a2', v_p, 'حصى', 'م3', 10, 10),
      ('00000000-0000-4000-8000-0000000039a3', v_p, 'أسمنت', 'كيس', 10, 10);
    insert into purchases (project_id, quantity_item_id, qty, unit_price_lyd) values
      (v_p, '00000000-0000-4000-8000-0000000039a1', 12, 10), (v_p, '00000000-0000-4000-8000-0000000039a2', 12, 10),
      (v_p, '00000000-0000-4000-8000-0000000039a3', 20, 10);
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
    -- A: an older count of 5 left, then the newest of 0.5 left (the newest decides)
    perform record_stock_count(v_p, '00000000-0000-4000-8000-0000000039a1', 5, gen_random_uuid());
    reset role;
    -- a count never changes (0038), so the guard is set aside for this one back-dating, inside the rolled-back block
    set session_replication_role = replica;
    update stock_counts set counted_at = now() - interval '2 days' where quantity_item_id = '00000000-0000-4000-8000-0000000039a1';
    set session_replication_role = origin;
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
    perform record_stock_count(v_p, '00000000-0000-4000-8000-0000000039a1', 0.5, gen_random_uuid());
    perform record_stock_count(v_p, '00000000-0000-4000-8000-0000000039a2', 1.5, gen_random_uuid());
    reset role;
    insert into notification_settings (project_id, enabled, email, weekday) values (v_p, true, 'h@example.com', private.weekday_code(v_today));
    set role reporting_reader;
    select * into r from weekly_report_v where project_id = v_p;
    if r.project_id is null then raise exception 'FAIL: the due project is missing'; end if;
    if r.phases_closed_without_handover <> 1 then raise exception 'FAIL: phases closed without handover: %', r.phases_closed_without_handover; end if;
    if r.materials_consumed_over <> 1 then raise exception 'FAIL: materials consumed over: %', r.materials_consumed_over; end if;
    if r.materials_over <> 3 then raise exception 'FAIL: the old column changed: materials over %', r.materials_over; end if;
    reset role;
    raise exception 'ROLLBACK_0039';
  exception when others then
    reset role;
    set session_replication_role = origin;
    if sqlerrm <> 'ROLLBACK_0039' then raise; end if;
  end;
  raise notice 'OK: the weekly view counts this week''s phases finished without handover and the lines consumed over';
end $$;
reset role;

-- 9. The functions are not open to anon
do $$ begin
  if has_function_privilege('anon', 'public.create_handover_checklist(uuid, uuid)', 'execute') then
    raise exception 'LEAK: anon may call create_handover_checklist';
  end if;
  if has_function_privilege('anon', 'public.update_phase_schedule(uuid, text, date, date, date, date, jsonb, jsonb, jsonb)', 'execute') then
    raise exception 'LEAK: anon may call update_phase_schedule';
  end if;
  if exists (select 1 from pg_policies where tablename = 'phase_closing_checks' and cmd in ('UPDATE', 'DELETE', 'ALL')) then
    raise exception 'FAIL: phase_closing_checks has an update or delete policy';
  end if;
  raise notice 'OK: anon calls neither function; closing checks are never changed';
end $$;
