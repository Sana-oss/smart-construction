-- Tests for the share report (migration 0040; FR-ID-04, UC-28; design S05.1/S06.1). Uses Owner One's first project (...a1, from
-- rls_0006.test.sql). The visitor is anon with the token in request.headers, as in rls_0033.
reset role;
create schema t0040;
create function t0040.hash(t text) returns text language sql immutable as $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
grant usage on schema t0040 to anon, authenticated;

-- 0. Data: this month and two months ago (expenses, a defect, a pour), a quantity line bought and counted
do $$
declare v_project uuid; v_today date := private.today_tripoli(); v_old date := private.today_tripoli() - 70; v_item uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1;
  perform set_config('test.project', v_project::text, false);
  perform set_config('test.month_from', date_trunc('month', v_today)::date::text, false);
  perform set_config('test.month_to', (date_trunc('month', v_today) + interval '1 month - 1 day')::date::text, false);
  insert into expenses (project_id, title, amount_lyd, expense_type, paid_on, client_op_id) values
    (v_project, 'مصروف هذا الشهر 0040', 1500.250, 'materials', v_today, gen_random_uuid()),
    (v_project, 'مصروف قديم 0040', 4000, 'labor', v_old, gen_random_uuid());
  insert into quantity_items (project_id, material, unit, planned_qty, waste_pct) values (v_project, 'بلوك 0040', 'قطعة', 1000, 5) returning id into v_item;
  perform set_config('test.item', v_item::text, false);
  insert into purchases (project_id, quantity_item_id, qty, unit_price_lyd, supplier) values (v_project, v_item, 600, 2.75, 'مورد سري 0040');
  perform set_config('app.uid', '00000000-0000-0000-0000-0000000000a1', false);
  insert into stock_counts (project_id, quantity_item_id, remaining_qty) values (v_project, v_item, 90);
  alter table stock_counts disable trigger user;
  update stock_counts set counted_at = now() - interval '3 days' where quantity_item_id = v_item; -- the older count
  alter table stock_counts enable trigger user;
  insert into stock_counts (project_id, quantity_item_id, remaining_qty) values (v_project, v_item, 40); -- the newest
  perform create_checklist(v_project, (select id from phases where project_id = v_project order by position limit 1), 'قائمة هذا الشهر 0040', (select id from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل الصب'));
  perform create_checklist(v_project, (select id from phases where project_id = v_project order by position limit 1), 'قائمة قديمة 0040', (select id from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل الصب'));
  alter table checklists disable trigger user;
  update checklists set created_at = v_old::timestamp at time zone 'Africa/Tripoli' where title = 'قائمة قديمة 0040';
  alter table checklists enable trigger user;
  perform set_config('test.old_list', (select id from checklists where title = 'قائمة قديمة 0040')::text, false);
  insert into issues (project_id, title, severity) values (v_project, 'عيب هذا الشهر 0040', 'minor'), (v_project, 'عيب قديم 0040', 'minor');
  insert into concrete_pours (project_id, poured_on, location, qty_m3, supplier) values (v_project, v_today, 'صبة هذا الشهر 0040', 12, 'مصنع'), (v_project, v_old, 'صبة قديمة 0040', 20, 'مصنع');
  -- back-date the old defect (its guard sets the dates; set aside for this setup only)
  alter table issues disable trigger user;
  update issues set created_at = v_old::timestamp at time zone 'Africa/Tripoli' where title = 'عيب قديم 0040';
  alter table issues enable trigger user;
  raise notice 'OK: data made';
end $$;
reset app.uid;

-- 1. The owner makes links; the table refuses a broken period or an unknown section
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_p uuid := current_setting('test.project')::uuid; v_uid constant uuid := '00000000-0000-0000-0000-0000000000a1';
        v_from date := current_setting('test.month_from')::date; v_to date := current_setting('test.month_to')::date;
begin
  insert into shared_reports (project_id, token_hash, expires_at, created_by, scope, period_from, period_to) values
    (v_p, t0040.hash('t40-month-0123456789-0123456789-0123456'), now() + interval '7 days', v_uid, array['checklists','issues','concrete','materials','money'], v_from, v_to),
    (v_p, t0040.hash('t40-phases-0123456789-0123456789-012345'), now() + interval '7 days', v_uid, array['phases'], null, null),
    (v_p, t0040.hash('t40-all-0123456789-0123456789-012345678'), now() + interval '7 days', v_uid, array['issues','money'], null, null),
    (v_p, t0040.hash('t40-old-0123456789-0123456789-012345678'), now() + interval '7 days', v_uid, array['issues','concrete','checklists'],
     date_trunc('month', private.today_tripoli() - 70)::date, (date_trunc('month', private.today_tripoli() - 70) + interval '1 month - 1 day')::date);
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope, period_from) values (v_p, t0040.hash('x1'), now() + interval '1 day', v_uid, array['phases'], v_from);
    raise exception 'FAIL: a period with one end';
  exception when check_violation then null; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope, period_from, period_to) values (v_p, t0040.hash('x2'), now() + interval '1 day', v_uid, array['phases'], v_to, v_from);
    raise exception 'FAIL: a period that ends before it starts';
  exception when check_violation then null; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope, period_from, period_to) values (v_p, t0040.hash('x3'), now() + interval '1 day', v_uid, array['phases'], v_from, v_from + 40);
    raise exception 'FAIL: a period longer than a month';
  exception when check_violation then null; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_p, t0040.hash('x4'), now() + interval '1 day', v_uid, array['phases','photos']);
    raise exception 'LEAK: photos as a section';
  exception when check_violation then null; end;
  begin
    insert into shared_reports (project_id, token_hash, expires_at, created_by, scope) values (v_p, t0040.hash('x5'), now() + interval '1 day', v_uid, array['contracts']);
    raise exception 'LEAK: contracts as a section';
  exception when check_violation then null; end;
  -- the period never changes after the link is made
  begin
    update shared_reports set period_from = null, period_to = null where token_hash = t0040.hash('t40-month-0123456789-0123456789-0123456');
    raise exception 'FAIL: the period of a link was changed';
  exception when check_violation then null; end;
  begin
    update shared_reports set period_from = period_from + 1 where token_hash = t0040.hash('t40-month-0123456789-0123456789-0123456');
    raise exception 'FAIL: the start of a period was changed';
  exception when check_violation then null; end;
  begin
    update shared_reports set period_to = period_to - 1 where token_hash = t0040.hash('t40-month-0123456789-0123456789-0123456');
    raise exception 'FAIL: the end of a period was changed';
  exception when check_violation then null; end;
  raise notice 'OK: links made; broken periods, unknown sections and period changes refused';
end $$;
reset role;
do $$ begin
  if not exists (select 1 from audit_log where table_name = 'shared_reports' and action = 'created'
                  and detail ->> 'period_from' = current_setting('test.month_from') and detail ->> 'period_to' = current_setting('test.month_to')
                  and detail -> 'scope' ? 'money') then
    raise exception 'FAIL: the period and the money section are not audited';
  end if;
  raise notice 'OK: the audit records the period and the sections';
end $$;

-- 2. The visitor with the month link: totals and quantities only, and only this month's activity
reset app.uid;
set role anon;
select set_config('request.headers', '{"x-share-token":"t40-month-0123456789-0123456789-0123456"}', false);
do $$
declare m record; q record; v_from date := current_setting('test.month_from')::date;
begin
  if not exists (select 1 from share_info_v where period_from = v_from and period_to = current_setting('test.month_to')::date) then raise exception 'FAIL: the period is not shown'; end if;
  select * into m from share_money_v;
  if m.budget_lyd is null or m.spent_lyd < 5500.250 or m.spent_in_period_lyd < 1500.250 or m.spent_in_period_lyd >= m.spent_lyd then
    raise exception 'FAIL: money totals % / % / %', m.budget_lyd, m.spent_lyd, m.spent_in_period_lyd;
  end if;
  select * into q from share_materials_v where material = 'بلوك 0040';
  if q.purchased_qty <> 600 or q.counted_remaining_qty <> 40 or q.planned_qty <> 1000 or q.counted_at is null then raise exception 'FAIL: the quantity line'; end if;
  if not exists (select 1 from share_issues_v where title = 'عيب هذا الشهر 0040') then raise exception 'FAIL: this month''s defect missing'; end if;
  if exists (select 1 from share_issues_v where title = 'عيب قديم 0040') then raise exception 'FAIL: a defect from outside the period is shown'; end if;
  if not exists (select 1 from share_pours_v where location = 'صبة هذا الشهر 0040') then raise exception 'FAIL: this month''s pour missing'; end if;
  if exists (select 1 from share_pours_v where location = 'صبة قديمة 0040') then raise exception 'FAIL: a pour from outside the period is shown'; end if;
  if exists (select 1 from share_phases_v) then raise exception 'LEAK: phases shown for a link without them'; end if;
  if not exists (select 1 from share_checklists_v where title = 'قائمة هذا الشهر 0040') then raise exception 'FAIL: this month''s checklist missing'; end if;
  if exists (select 1 from share_checklists_v where title = 'قائمة قديمة 0040') then raise exception 'FAIL: a checklist from outside the period is shown'; end if;
  if (select count(*) from share_checklist_items_v i join share_checklists_v c on c.id = i.checklist_id where c.title = 'قائمة هذا الشهر 0040') <> 11 then raise exception 'FAIL: the checklist is not shown whole'; end if;
  if exists (select 1 from share_checklist_items_v where checklist_id = current_setting('test.old_list')::uuid) then raise exception 'FAIL: items of a checklist outside the period'; end if;
  raise notice 'OK: the month link shows totals, quantities and this month''s activity only';
end $$;

-- never a price, a supplier, an expense or a payee: the views do not even have those columns
reset role;
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name in ('share_money_v', 'share_materials_v')
              and column_name ~ 'price|supplier|payee|title|contract|unit_price') then
    raise exception 'LEAK: a price, supplier, payee or expense title column in a share view';
  end if;
  -- 0041 added spent_before_lyd at the end (tested in rls_0041).
  if (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = 'share_money_v')
     <> 'budget_lyd,spent_lyd,spent_in_period_lyd,spent_before_lyd' then
    raise exception 'FAIL: share_money_v has other columns';
  end if;
  raise notice 'OK: the money and materials views carry no price, supplier or expense';
end $$;

-- 3. A link without money or materials shows neither; a link without a period shows all activity and no period spending
set role anon;
select set_config('request.headers', '{"x-share-token":"t40-phases-0123456789-0123456789-012345"}', false);
do $$ begin
  if exists (select 1 from share_money_v) or exists (select 1 from share_materials_v) then raise exception 'LEAK: money or materials for a phases-only link'; end if;
  raise notice 'OK: no money or materials without their section';
end $$;
select set_config('request.headers', '{"x-share-token":"t40-all-0123456789-0123456789-012345678"}', false);
do $$ begin
  if (select spent_in_period_lyd from share_money_v) is not null then raise exception 'FAIL: spending in a period for a link without one'; end if;
  if not exists (select 1 from share_issues_v where title = 'عيب قديم 0040') then raise exception 'FAIL: a link without a period hides old defects'; end if;
  if exists (select 1 from share_materials_v) then raise exception 'LEAK: materials without the section'; end if;
  raise notice 'OK: a link without a period shows everything, as under 0033';
end $$;

-- The link for an older month: that month's activity, and nothing after its end
select set_config('request.headers', '{"x-share-token":"t40-old-0123456789-0123456789-012345678"}', false);
do $$ begin
  if not exists (select 1 from share_issues_v where title = 'عيب قديم 0040') or not exists (select 1 from share_pours_v where location = 'صبة قديمة 0040')
     or not exists (select 1 from share_checklists_v where title = 'قائمة قديمة 0040') then
    raise exception 'FAIL: the old month''s activity is missing';
  end if;
  if exists (select 1 from share_issues_v where title = 'عيب هذا الشهر 0040') or exists (select 1 from share_pours_v where location = 'صبة هذا الشهر 0040')
     or exists (select 1 from share_checklists_v where title = 'قائمة هذا الشهر 0040') then
    raise exception 'FAIL: activity after the period''s end is shown';
  end if;
  raise notice 'OK: a period ends at its last day';
end $$;

-- 4. Without a token, nothing; the app's signed-in role does not read the new views; anon reads no table
select set_config('request.headers', '{}', false);
do $$ begin
  if exists (select 1 from share_money_v) or exists (select 1 from share_materials_v) or exists (select 1 from share_info_v) then raise exception 'LEAK: views without a token'; end if;
  begin perform 1 from shared_reports; raise exception 'LEAK: anon reads shared_reports'; exception when insufficient_privilege then null; end;
  begin perform 1 from expenses; raise exception 'LEAK: anon reads expenses'; exception when insufficient_privilege then null; end;
  raise notice 'OK: nothing without a token, and no table for anon';
end $$;
reset role;
do $$ begin
  if has_table_privilege('authenticated', 'public.share_money_v', 'select') or has_table_privilege('authenticated', 'public.share_materials_v', 'select') then
    raise exception 'LEAK: the signed-in role reads a share view';
  end if;
  if not has_function_privilege('anon', 'private.share_in_period(date)', 'execute') or has_function_privilege('authenticated', 'private.share_period_from()', 'execute') then
    raise exception 'FAIL: the period functions are not granted exactly to anon';
  end if;
  raise notice 'OK: grants';
end $$;
select set_config('request.headers', '', false);
