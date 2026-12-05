-- Tests for the weekly report (migration 0037; FR-NTF-01..05, UC-27). Uses Owner One (...a1) and Owner Two (...a2) from rls_0006.test.sql.
-- Its own people: ...71, a member of Owner One's project. The projects with report data are made inside blocks that roll back, so the other
-- tests keep one project per owner and no report settings.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000071', '2189600000001@phone.rakeeza.invalid', '{"full_name":"م. وليد","nationality":"libyan","national_id":"119950000091"}');

-- 1. Settings: the owner's alone; the database checks them
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  perform add_project_member(v_project, '2189600000001@phone.rakeeza.invalid', 'engineer', true);
  insert into notification_settings (project_id, enabled, email, weekday) values (v_project, false, null, 'fri');
  begin update notification_settings set enabled = true where project_id = v_project; raise exception 'LEAK: on without an email';
  exception when check_violation then null; end;
  begin update notification_settings set email = 'Owner@Example.com' where project_id = v_project; raise exception 'LEAK: an email not in lower case';
  exception when check_violation then null; end;
  begin update notification_settings set email = 'not an email' where project_id = v_project; raise exception 'LEAK: a wrong email';
  exception when check_violation then null; end;
  begin update notification_settings set weekday = 'friday' where project_id = v_project; raise exception 'LEAK: a wrong day';
  exception when check_violation then null; end;
  begin update notification_settings set channel = 'telegram' where project_id = v_project; raise exception 'LEAK: a channel that is not built';
  exception when check_violation then null; end;
  update notification_settings set enabled = true, email = 'owner@example.com', weekday = 'thu' where project_id = v_project;
  raise notice 'OK: the owner keeps the settings, and wrong ones are refused';
end $$;

-- a member (even with money) and a stranger see and change nothing of them
set app.uid = '00000000-0000-0000-0000-000000000071';
do $$
declare n int;
begin
  if exists (select 1 from notification_settings) or exists (select 1 from notification_log) then raise exception 'LEAK: a member reads the report settings or log'; end if;
  update notification_settings set email = 'member@example.com'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a member changed the report settings'; end if;
  raise notice 'OK: a member reads and writes no report settings';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_other uuid; n int;
begin
  reset role; select id into v_other from projects where owner_id = '00000000-0000-0000-0000-0000000000a1';
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
  if exists (select 1 from notification_settings where project_id = v_other) then raise exception 'LEAK: a stranger reads the settings'; end if;
  begin insert into notification_settings (project_id, enabled, email) values (v_other, true, 'thief@example.com'); raise exception 'LEAK: a stranger made settings';
  exception when insufficient_privilege or unique_violation then null; end;
  update notification_settings set email = 'thief@example.com' where project_id = v_other; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a stranger changed the settings'; end if;
  raise notice 'OK: a stranger reads and writes no settings';
end $$;
reset role;
reset app.uid;

-- 2. The view: the numbers of each due project, and only of due projects (inside a block that rolls back)
do $$
declare v_p uuid; v_q uuid; v_late uuid; v_today date := private.today_tripoli(); r record; n int;
begin
  begin
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
    v_p := create_first_project('مشروع التقرير', 'طرابلس', 'new', 100, 100000, 0, 0, 10,
      '[{"position":1,"name":"الحفر","status":"done"},{"position":2,"name":"الأساسات","status":"in_progress"},{"position":3,"name":"الهيكل","status":"not_started"}]'::jsonb, false);
    v_q := create_first_project('مشروع بلا مصروفات', 'سبها', 'new', 100, 50000, 0, 0, 10, '[{"position":1,"name":"الحفر","status":"in_progress"}]'::jsonb, false);
    -- P: three expenses this week (the 7th day back is out), one closing phase, one late phase, two open defects and a closed one, one quote expiring soon
    reset role;
    insert into expenses (project_id, amount_lyd, client_op_id, paid_on) values
      (v_p, 1000.5, gen_random_uuid(), v_today), (v_p, 250, gen_random_uuid(), v_today - 6), (v_p, 5000, gen_random_uuid(), v_today - 7);
    update phases set status = 'closing' where project_id = v_p and position = 1;
    update phases set planned_start = v_today - 30, planned_end = v_today - 1 where project_id = v_p and position = 2;
    update phases set planned_start = v_today - 60, planned_end = v_today - 40 where project_id = v_p and position = 3 returning id into v_late;
    update phases set status = 'done' where id = v_late; -- done long ago: not late
    insert into issues (project_id, title, severity, status) values (v_p, 'عيب مفتوح', 'minor', 'open'), (v_p, 'عيب قيد المعالجة', 'minor', 'in_progress');
    insert into issues (project_id, title, severity, status, closed_at) values (v_p, 'عيب مغلق', 'minor', 'closed', now());
    insert into price_records (project_id, material, unit, supplier, price_lyd, recorded_on, is_quote, quote_expires_on) values
      (v_p, 'حديد', 'طن', 'مورد', 4000, v_today, true, v_today + 3), (v_p, 'إسمنت', 'كيس', 'مورد', 40, v_today, true, v_today + 20);
    -- materials: one item over its allowance (planned 10 + 10% = 11, bought 11.5) and one within it (bought 10.5)
    insert into quantity_items (id, project_id, material, unit, planned_qty, waste_pct) values
      ('00000000-0000-4000-8000-0000000003a1', v_p, 'حديد 12', 'طن', 10, 10), ('00000000-0000-4000-8000-0000000003a2', v_p, 'حديد 16', 'طن', 10, 10);
    insert into purchases (project_id, quantity_item_id, qty, unit_price_lyd) values
      (v_p, '00000000-0000-4000-8000-0000000003a1', 11.5, 4000), (v_p, '00000000-0000-4000-8000-0000000003a2', 10.5, 4000);
    -- Q: a phase that ends TODAY is not late yet
    update phases set planned_start = v_today - 10, planned_end = v_today where project_id = v_q;
    insert into notification_settings (project_id, enabled, email, weekday) values
      (v_p, true, 'p@example.com', private.weekday_code(v_today)), (v_q, true, 'q@example.com', private.weekday_code(v_today));

    set role reporting_reader;
    select * into r from weekly_report_v where project_id = v_p;
    if r.project_id is null then raise exception 'FAIL: a due project is missing'; end if;
    if r.project_name <> 'مشروع التقرير' or r.email <> 'p@example.com' or r.week_from <> v_today - 6 or r.week_to <> v_today then raise exception 'FAIL: the header of the row'; end if;
    if r.expenses_count <> 2 or r.expenses_total_lyd <> 1250.500 then raise exception 'FAIL: the expenses of the week: % / %', r.expenses_count, r.expenses_total_lyd; end if;
    if r.phases_closing <> 1 or r.phases_late <> 1 then raise exception 'FAIL: phases closing % late %', r.phases_closing, r.phases_late; end if;
    if r.open_issues <> 2 or r.quotes_expiring <> 1 or r.needs_reminder then raise exception 'FAIL: defects % quotes % reminder %', r.open_issues, r.quotes_expiring, r.needs_reminder; end if;
    if r.materials_over <> 1 then raise exception 'FAIL: materials over: %', r.materials_over; end if;
    -- the other project: its own numbers only (FR-NTF-04), and the reminder to record expenses
    select * into r from weekly_report_v where project_id = v_q;
    if r.expenses_count <> 0 or r.expenses_total_lyd <> 0 or r.open_issues <> 0 or r.phases_closing <> 0 or r.phases_late <> 0 or r.materials_over <> 0
       or r.quotes_expiring <> 0 or not r.needs_reminder or r.email <> 'q@example.com' then
      raise exception 'FAIL: the empty project carries other numbers';
    end if;
    raise notice 'OK: the view gives each due project its own numbers (the week is today and six days back)';

    -- a send YESTERDAY does not keep a project out today
    reset role;
    insert into notification_log (project_id, status, sent_at) values (v_q, 'sent', now() - interval '1 day');
    set role reporting_reader;
    if not exists (select 1 from weekly_report_v where project_id = v_q) then raise exception 'FAIL: a send yesterday kept the project out today'; end if;
    -- not due: another day, switched off, archived, or already sent today; a failed send stays due
    reset role;
    update notification_settings set weekday = case private.weekday_code(v_today) when 'fri' then 'sat' else 'fri' end where project_id = v_q;
    set role reporting_reader;
    if exists (select 1 from weekly_report_v where project_id = v_q) then raise exception 'FAIL: a project not due today is in the view'; end if;
    reset role;
    update notification_settings set weekday = private.weekday_code(v_today), enabled = false where project_id = v_q;
    set role reporting_reader;
    if exists (select 1 from weekly_report_v where project_id = v_q) then raise exception 'FAIL: a project with the report off is in the view'; end if;
    reset role;
    update notification_settings set enabled = true where project_id = v_q;
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
    update projects set status = 'archived' where id = v_q;
    set role reporting_reader;
    if exists (select 1 from weekly_report_v where project_id = v_q) then raise exception 'FAIL: an archived project is in the view'; end if;

    -- 3. Logging: failed stays due, sent leaves the view until another day
    perform reporting.log_weekly_report(v_p, 'failed', repeat('x', 400));
    if not exists (select 1 from weekly_report_v where project_id = v_p) then raise exception 'FAIL: a failed send left the view (no retry)'; end if;
    perform reporting.log_weekly_report(v_p, 'sent', 'ignored');
    if exists (select 1 from weekly_report_v where project_id = v_p) then raise exception 'FAIL: a project sent today is still in the view'; end if;
    begin perform reporting.log_weekly_report(v_p, 'maybe'); raise exception 'LEAK: a status that is not sent or failed';
    exception when check_violation then null; end;
    begin perform reporting.log_weekly_report(v_q, 'sent'); raise exception 'LEAK: a log for a project whose report cannot go (archived)';
    exception when no_data_found then null; end;
    begin perform reporting.log_weekly_report(gen_random_uuid(), 'sent'); raise exception 'LEAK: a log for an unknown project';
    exception when no_data_found then null; end;
    reset role;
    select count(*) into n from notification_log where project_id = v_p;
    if n <> 2 then raise exception 'FAIL: expected two log rows, got %', n; end if;
    if (select char_length(error) from notification_log where project_id = v_p and status = 'failed') <> 300 then raise exception 'FAIL: the error was not cut to 300'; end if;
    if (select error from notification_log where project_id = v_p and status = 'sent') is not null then raise exception 'FAIL: a sent row carries an error'; end if;
    -- the log's own rules hold even for a direct write (only the function writes it in practice)
    begin insert into notification_log (project_id, status, error) values (v_p, 'failed', repeat('x', 301)); raise exception 'LEAK: an error over 300';
    exception when check_violation then null; end;
    begin insert into notification_log (project_id, status, error) values (v_p, 'sent', 'x'); raise exception 'LEAK: an error on a sent row';
    exception when check_violation then null; end;
    -- a member of P (even an old editor, who writes everywhere) reads no log and changes no settings, and cannot write the log
    insert into project_members (project_id, user_id, role) values (v_p, '00000000-0000-0000-0000-000000000071', 'editor');
    set role authenticated; set app.uid = '00000000-0000-0000-0000-000000000071';
    if exists (select 1 from notification_log where project_id = v_p) then raise exception 'LEAK: a member reads the report log'; end if;
    update notification_settings set email = 'editor@example.com' where project_id = v_p; get diagnostics n = row_count;
    if n <> 0 then raise exception 'LEAK: an old editor changed the report settings'; end if;
    begin insert into notification_log (project_id, status) values (v_p, 'sent'); raise exception 'LEAK: a member wrote the log';
    exception when insufficient_privilege then null; end;
    reset role;
    -- the owner reads the log of his project; another owner does not
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a2';
    if (select count(*) from notification_log where project_id = v_p) <> 2 then raise exception 'FAIL: the owner does not read his log'; end if;
    set app.uid = '00000000-0000-0000-0000-0000000000a1';
    if exists (select 1 from notification_log where project_id = v_p) then raise exception 'LEAK: another owner reads the log'; end if;
    reset role;
    raise notice 'OK: sent and failed are logged by the one function, a failed one is tried again, a sent one is not repeated';
    raise exception 'ROLLBACK_ON_PURPOSE';
  exception when others then
    if sqlerrm <> 'ROLLBACK_ON_PURPOSE' then raise; end if;
  end;
end $$;
reset role;
reset app.uid;

-- 4. What n8n's role may and may not do; what the app's roles may not do
set role reporting_reader;
do $$ begin
  begin perform 1 from projects limit 1; raise exception 'LEAK: reporting_reader reads projects'; exception when insufficient_privilege then null; end;
  begin perform 1 from expenses limit 1; raise exception 'LEAK: reporting_reader reads expenses'; exception when insufficient_privilege then null; end;
  begin perform 1 from notification_settings limit 1; raise exception 'LEAK: reporting_reader reads the settings'; exception when insufficient_privilege then null; end;
  begin insert into notification_log (project_id, status) values (gen_random_uuid(), 'sent'); raise exception 'LEAK: reporting_reader writes the log directly';
  exception when insufficient_privilege then null; end;
  begin perform private.is_member(gen_random_uuid()); raise exception 'LEAK: reporting_reader calls a private helper'; exception when insufficient_privilege then null; end;
  begin perform private.log_audit(gen_random_uuid(), 'x', 'y'); raise exception 'LEAK: reporting_reader writes the audit log'; exception when insufficient_privilege then null; end;
  begin perform private.today_tripoli(); exception when others then null; end; -- (allowed: the view needs it)
  raise notice 'OK: n8n''s role reads the view, logs through one function, and nothing else';
end $$;
reset role;
do $$ begin
  if has_function_privilege('authenticated', 'reporting.log_weekly_report(uuid, text, text)', 'execute')
     or has_function_privilege('anon', 'reporting.log_weekly_report(uuid, text, text)', 'execute') then raise exception 'LEAK: an app role can log a report'; end if;
  if has_table_privilege('authenticated', 'public.weekly_report_v', 'select') or has_table_privilege('anon', 'public.weekly_report_v', 'select') then
    raise exception 'LEAK: an app role reads the weekly view';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name in ('weekly_report_enabled', 'report_email')) then
    raise exception 'FAIL: the old report columns are still on projects';
  end if;
  -- 0039 added two columns at the end (phases_closed_without_handover, materials_consumed_over; tested in rls_0039); 0055 added nine
  -- more after them (tested in rls_0055), so only the columns up to 0039 are compared here.
  if (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = 'weekly_report_v' and ordinal_position <= 16)
     <> 'project_id,project_name,email,weekday,week_from,week_to,expenses_count,expenses_total_lyd,phases_closing,phases_late,open_issues,materials_over,quotes_expiring,needs_reminder,phases_closed_without_handover,materials_consumed_over' then
    raise exception 'FAIL: the weekly view has other columns';
  end if;
  if private.weekday_code('2026-11-20') <> 'fri' or private.weekday_code('2026-11-21') <> 'sat' or private.weekday_code('2026-11-22') <> 'sun' then raise exception 'FAIL: weekday codes'; end if;
  if has_function_privilege('authenticated', 'private.weekday_code(date)', 'execute') or has_function_privilege('anon', 'private.weekday_code(date)', 'execute') then
    raise exception 'LEAK: weekday_code callable by an app role';
  end if;
  raise notice 'OK: privileges, the old columns gone, the view''s columns, the day codes';
end $$;
