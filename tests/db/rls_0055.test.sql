-- Tests for the weekly report's new lines (migration 0055; FR-NTF-01; 3.21). Its own owner (...55a1), so the limit of five active projects per owner (0034) never bites.
-- Everything is made inside one block and rolled back, so the other tests see nothing of it.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000055a1', '2189100005501@phone.rakeeza.invalid', '{"full_name":"مالك التقرير","nationality":"libyan","national_id":"119955000001"}');

-- 1. The new columns, filled from one due project
do $$
declare v_p uuid; v_today date := private.today_tripoli(); r record; v_mat uuid; v_old_mat uuid; v_s uuid;
begin
  begin
    set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000055a1';
    -- budget 1000, spent before the app 150
    v_p := create_first_project('مشروع تقرير 0055', 'طرابلس', 'new', 100, 1000, 0, 150, 10,
      '[{"position":1,"name":"الأساسات","status":"in_progress"}]'::jsonb, false);
    reset role;
    -- expenses: 200 this week, 25.5 a month ago (both count in the budget; only the first in the week)
    insert into expenses (project_id, amount_lyd, paid_on) values (v_p, 200, v_today), (v_p, 25.5, v_today - 30);
    -- pours: one this week, one eight days ago
    insert into concrete_pours (project_id, poured_on, location, qty_m3, supplier) values
      (v_p, v_today - 1, 'سقف', 10, 'مورد اختبار'), (v_p, v_today - 8, 'قواعد', 5, 'مورد اختبار');
    -- market materials: one with a price approved now (this week), one whose price was approved twelve days ago
    insert into market_materials (name, unit) values ('مادة تقرير 0055', 'قنطار') returning id into v_mat;
    insert into market_materials (name, unit) values ('مادة قديمة 0055', 'كيس') returning id into v_old_mat;
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url)
      values (v_mat, 80, v_today, 'https://example.com/0055a') returning id into v_s;
    update market_price_suggestions set status = 'approved' where id = v_s;
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url)
      values (v_old_mat, 30, v_today - 12, 'https://example.com/0055b') returning id into v_s;
    update market_price_suggestions set status = 'approved' where id = v_s;
    -- back-dated by the test's owner role (no API role may change a price, 0052), inside the rolled-back block
    update market_material_prices set approved_at = now() - interval '12 days' where suggestion_id = v_s;
    -- quantity lines: two picked from the new-priced material, one from the old one, one free-text
    insert into quantity_items (project_id, material, unit, planned_qty, waste_pct, market_material_id) values
      (v_p, 'حديد 12', 'قنطار', 10, 5, v_mat), (v_p, 'حديد 12 للسقف', 'قنطار', 4, 5, v_mat),
      (v_p, 'إسمنت', 'كيس', 100, 5, v_old_mat), (v_p, 'رمل', 'م3', 10, 5, null);
    -- the market dollar: yesterday 12.5, five days ago 12.1, ten days ago 11.25 (the latest at least seven days before yesterday)
    insert into market_rates (currency, rate_type, observed_on, lyd_per_unit, source) values
      ('USD', 'parallel', v_today - 1, 12.5, 'اختبار'), ('USD', 'parallel', v_today - 5, 12.1, 'اختبار'),
      ('USD', 'parallel', v_today - 10, 11.25, 'اختبار'), ('USD', 'official', v_today, 5.5, 'اختبار');
    insert into notification_settings (project_id, enabled, email, weekday) values (v_p, true, 'r55@example.com', private.weekday_code(v_today));

    set role reporting_reader;
    select * into r from weekly_report_v where project_id = v_p;
    if r.project_id is null then raise exception 'FAIL: the due project is missing'; end if;
    if r.budget_total_lyd <> 1000 or r.spent_total_lyd <> 375.5 or r.budget_remaining_lyd <> 624.5 then
      raise exception 'FAIL: budget % spent % remaining %', r.budget_total_lyd, r.spent_total_lyd, r.budget_remaining_lyd;
    end if;
    if r.spent_pct <> 37 then raise exception 'FAIL: spent share % (37.55 rounds down to 37)', r.spent_pct; end if;
    if r.expenses_count <> 1 or r.expenses_total_lyd <> 200 then raise exception 'FAIL: the old week columns changed'; end if;
    if r.pours_count <> 1 then raise exception 'FAIL: pours this week %', r.pours_count; end if;
    if r.market_prices_new <> 2 then raise exception 'FAIL: lines with a new market price %', r.market_prices_new; end if;
    if r.usd_rate_on <> v_today - 1 or r.usd_rate_lyd <> 12.5 or r.usd_rate_change_lyd <> 1.25 then
      raise exception 'FAIL: dollar % on % change %', r.usd_rate_lyd, r.usd_rate_on, r.usd_rate_change_lyd;
    end if;
    reset role;

    -- over budget: the remaining goes below zero and the share above 100
    insert into expenses (project_id, amount_lyd, paid_on) values (v_p, 700, v_today);
    set role reporting_reader;
    select * into r from weekly_report_v where project_id = v_p;
    if r.budget_remaining_lyd <> -75.5 or r.spent_pct <> 107 then
      raise exception 'FAIL: over budget remaining % share %', r.budget_remaining_lyd, r.spent_pct;
    end if;
    reset role;

    -- a budget of zero has no share; no dollar a week before gives no change
    update projects set total_budget_lyd = 0 where id = v_p;
    delete from market_rates where observed_on = v_today - 10 and source = 'اختبار';
    set role reporting_reader;
    select * into r from weekly_report_v where project_id = v_p;
    if r.spent_pct is not null then raise exception 'FAIL: a budget of zero got a share %', r.spent_pct; end if;
    if r.usd_rate_lyd <> 12.5 or r.usd_rate_change_lyd is not null then raise exception 'FAIL: a change with no reading a week before'; end if;
    reset role;

    -- the feature flag 'forecast' off: the market lines are empty, the rest stays
    update feature_flags set enabled = false where module = 'forecast';
    set role reporting_reader;
    select * into r from weekly_report_v where project_id = v_p;
    if r.market_prices_new is not null or r.usd_rate_on is not null or r.usd_rate_lyd is not null or r.usd_rate_change_lyd is not null then
      raise exception 'FAIL: the forecast lines show with the flag off';
    end if;
    if r.pours_count <> 1 or r.spent_total_lyd <> 1075.5 then raise exception 'FAIL: the flag hid more than the forecast lines'; end if;
    reset role;

    raise exception 'ROLLBACK_0055';
  exception when others then
    reset role;
    if sqlerrm <> 'ROLLBACK_0055' then raise; end if;
  end;
  raise notice 'OK: the weekly view gives the budget, this week''s pours, new market prices and the dollar; the forecast flag hides the last';
end $$;
reset role;

-- 2. Still only reporting_reader reads the view; its columns are the old ones and the new ones, in this order
do $$ begin
  if has_table_privilege('authenticated', 'public.weekly_report_v', 'select') or has_table_privilege('anon', 'public.weekly_report_v', 'select') then
    raise exception 'LEAK: an app role reads the weekly view';
  end if;
  if (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = 'weekly_report_v')
     <> 'project_id,project_name,email,weekday,week_from,week_to,expenses_count,expenses_total_lyd,phases_closing,phases_late,open_issues,materials_over,quotes_expiring,needs_reminder,phases_closed_without_handover,materials_consumed_over,'
        || 'budget_total_lyd,spent_total_lyd,budget_remaining_lyd,spent_pct,pours_count,market_prices_new,usd_rate_on,usd_rate_lyd,usd_rate_change_lyd' then
    raise exception 'FAIL: the weekly view has other columns';
  end if;
  raise notice 'OK: only reporting_reader reads the weekly view; its columns';
end $$;
