-- Tests for 0059: daily alerts for tasks and payments (FR-NTF-06, FR-NTF-07; D18). Its own owner (...59a1) and a stranger (...59a2).
-- Everything is made inside one block and rolled back, so the other tests see nothing of it.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000059a1', '2189100005901@phone.rakeeza.invalid', '{"full_name":"مالك التنبيهات","nationality":"libyan","national_id":"119959000001"}'),
  ('00000000-0000-0000-0000-0000000059a2', '2189100005902@phone.rakeeza.invalid', '{"full_name":"غريب التنبيهات","nationality":"libyan","national_id":"119959000002"}');

do $$
declare v_p uuid; v_today date := private.today_tripoli(); r record; v_n int;
begin
  begin
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000059a1';
    v_p := create_first_project('مشروع تنبيهات 0059', 'طرابلس', 'new', 100, 1000, 0, 0, 10,
      '[{"position":1,"name":"الأساسات","status":"in_progress"}]'::jsonb, false);
    reset role;

    -- 1. Alerts on need the email; both start off
    insert into notification_settings (project_id) values (v_p);
    if (select task_alerts or payment_alerts from notification_settings where project_id = v_p) then
      raise exception 'FAIL: alerts are on by default';
    end if;
    begin
      update notification_settings set task_alerts = true where project_id = v_p;
      raise exception 'LEAK: task alerts on with no email';
    exception when check_violation then null; end;

    -- tasks: overdue, due in 3 days, due in 4 days (out), done (out), no date (out)
    insert into tasks (project_id, title, status, due_date) values
      (v_p, 'مهمة متأخرة', 'todo', v_today - 2), (v_p, 'مهمة قريبة', 'doing', v_today + 3),
      (v_p, 'مهمة بعيدة', 'todo', v_today + 4), (v_p, 'مهمة منجزة', 'done', v_today), (v_p, 'مهمة بلا تاريخ', 'todo', null);
    -- obligations: overdue unpaid, due today unpaid, due in 3 days paid (out), due in 5 days (out)
    insert into obligations (project_id, title, creditor, amount_lyd, due_on, paid) values
      (v_p, 'دفعة إسمنت', 'دائن متأخر', 1500.250, v_today - 1, false), (v_p, 'دفعة حديد', 'دائن اليوم', 200, v_today, false),
      (v_p, 'دفعة رمل', 'دائن مدفوع', 999, v_today + 3, true), (v_p, 'دفعة بلاط', 'دائن بعيد', 50, v_today + 5, false);

    -- 2. Only the task alerts on: tasks listed, no payment columns
    update notification_settings set email = 'a59@example.com', task_alerts = true where project_id = v_p;
    set role reporting_reader;
    select * into r from daily_alerts_v where project_id = v_p;
    if r.project_id is null then raise exception 'FAIL: the project with due tasks is missing'; end if;
    if r.tasks_count <> 2 or jsonb_array_length(r.tasks) <> 2 then raise exception 'FAIL: tasks % listed %', r.tasks_count, r.tasks; end if;
    if r.tasks -> 0 ->> 'title' <> 'مهمة متأخرة' or (r.tasks -> 0 ->> 'overdue')::boolean is not true
       or (r.tasks -> 1 ->> 'overdue')::boolean is not false then
      raise exception 'FAIL: tasks order or overdue mark %', r.tasks;
    end if;
    if r.payments is not null or r.payments_count is not null or r.payments_total_lyd is not null then
      raise exception 'FAIL: payment columns with payment alerts off';
    end if;
    reset role;

    -- 3. Both on: the unpaid obligations in the window, amounts as text, the total
    update notification_settings set payment_alerts = true where project_id = v_p;
    set role reporting_reader;
    select * into r from daily_alerts_v where project_id = v_p;
    if r.payments_count <> 2 or r.payments_total_lyd <> 1700.250 then
      raise exception 'FAIL: payments % total %', r.payments_count, r.payments_total_lyd;
    end if;
    if jsonb_typeof(r.payments -> 0 -> 'amount') <> 'string' or r.payments -> 0 ->> 'amount' <> '1500.250'
       or r.payments -> 0 ->> 'creditor' <> 'دائن متأخر' then
      raise exception 'FAIL: the first payment %', r.payments -> 0;
    end if;
    reset role;

    -- 4. Nothing to say: no row
    update tasks set status = 'done' where project_id = v_p;
    update obligations set paid = true where project_id = v_p;
    set role reporting_reader;
    if exists (select 1 from daily_alerts_v where project_id = v_p) then raise exception 'FAIL: a row with nothing to say'; end if;
    reset role;
    update obligations set paid = false where project_id = v_p and creditor = 'دائن اليوم';

    -- 5. Logged as sent today: no second mail today; a failed one stays due
    set role reporting_reader;
    perform reporting.log_daily_alerts(v_p, 'failed', 'ECONNECTION');
    if not exists (select 1 from daily_alerts_v where project_id = v_p) then raise exception 'FAIL: a failed send hid the alert'; end if;
    perform reporting.log_daily_alerts(v_p, 'sent', null);
    if exists (select 1 from daily_alerts_v where project_id = v_p) then raise exception 'FAIL: alerted twice in one day'; end if;
    -- the weekly report's log is untouched
    reset role;
    if exists (select 1 from notification_log where project_id = v_p) then raise exception 'FAIL: the alerts wrote the weekly log'; end if;

    -- 6. The owner reads the alert log; a stranger reads neither it nor the settings; nobody writes the log through the API
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000059a1';
    select count(*) into v_n from alert_log where project_id = v_p;
    if v_n <> 2 then raise exception 'FAIL: the owner reads % log rows', v_n; end if;
    begin
      insert into alert_log (project_id, status) values (v_p, 'sent');
      raise exception 'LEAK: the owner wrote the alert log';
    exception when insufficient_privilege then null; end;
    set app.uid = '00000000-0000-0000-0000-0000000059a2';
    if exists (select 1 from alert_log where project_id = v_p) then raise exception 'LEAK: a stranger reads the alert log'; end if;
    if exists (select 1 from notification_settings where project_id = v_p) then raise exception 'LEAK: a stranger reads the alert settings'; end if;
    update notification_settings set task_alerts = false where project_id = v_p;
    reset role;
    if not (select task_alerts from notification_settings where project_id = v_p) then raise exception 'LEAK: a stranger turned the alerts off'; end if;

    -- 7. The log function refuses a project with no alerts on
    update notification_settings set task_alerts = false, payment_alerts = false where project_id = v_p;
    set role reporting_reader;
    begin
      perform reporting.log_daily_alerts(v_p, 'sent', null);
      raise exception 'FAIL: logged alerts for a project with none on';
    exception when no_data_found then null; end;
    reset role;

    raise exception 'ROLLBACK_0059';
  exception when others then
    reset role;
    if sqlerrm <> 'ROLLBACK_0059' then raise; end if;
  end;
  raise notice 'OK: the daily alerts list due tasks and unpaid obligations, once a day, for the owner alone';
end $$;
reset role;

-- 8. Only reporting_reader reads the view; no app role may call the log function
do $$ begin
  if has_table_privilege('authenticated', 'public.daily_alerts_v', 'select') or has_table_privilege('anon', 'public.daily_alerts_v', 'select') then
    raise exception 'LEAK: an app role reads the alerts view';
  end if;
  if has_function_privilege('authenticated', 'reporting.log_daily_alerts(uuid, text, text)', 'execute')
     or has_function_privilege('anon', 'reporting.log_daily_alerts(uuid, text, text)', 'execute') then
    raise exception 'LEAK: an app role may write the alert log';
  end if;
  if has_table_privilege('anon', 'public.alert_log', 'select') or has_table_privilege('authenticated', 'public.alert_log', 'insert') then
    raise exception 'LEAK: the alert log grants';
  end if;
  raise notice 'OK: only reporting_reader reads the alerts view and writes the alert log';
end $$;
