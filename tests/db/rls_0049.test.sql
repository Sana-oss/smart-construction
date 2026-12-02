-- Tests for 0049: the pour record of the engineering review §5.2. Uses Owner One (...a1) and Owner Two (...a2) from rls_0006.test.sql.
reset role;

-- 1. The owner records the new fields, and updates the results and inspection later
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid; v_id uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1;
  insert into concrete_pours (project_id, poured_on, location, qty_m3, supplier, element_type, design_grade)
    values (v_project, private.today_tripoli() - 3, 'أعمدة الدور الأرضي', 12, 'مورد الاختبار', 'column', 'كما في المخططات')
    returning id into v_id;
  update concrete_pours set test_results = 'نتيجة المختبر كما وصلت', inspected_by = 'م. المعاين', inspected_on = private.today_tripoli() - 4
    where id = v_id;
  if not exists (select 1 from concrete_pours where id = v_id and element_type = 'column' and inspected_by = 'م. المعاين'
                 and test_results is not null) then
    raise exception 'FAIL: the §5.2 fields were not stored';
  end if;
  perform set_config('test.p49_project', v_project::text, false);
  perform set_config('test.p49_pour', v_id::text, false);
  raise notice 'OK: the pour record keeps the review''s fields';
end $$;

-- 2. The rules: a known element type, no blank grade, and no inspection date in the future
do $$ begin
  begin
    update concrete_pours set element_type = 'wall' where id = current_setting('test.p49_pour')::uuid;
    raise exception 'FAIL: an unknown element type was accepted';
  exception when check_violation then null; end;
  begin
    update concrete_pours set design_grade = ' ' where id = current_setting('test.p49_pour')::uuid;
    raise exception 'FAIL: a blank design grade was accepted';
  exception when check_violation then null; end;
  begin
    update concrete_pours set inspected_on = private.today_tripoli() + 1 where id = current_setting('test.p49_pour')::uuid;
    raise exception 'FAIL: an inspection date in the future was accepted';
  exception when check_violation then null; end;
  -- The 0030 rules are unchanged: a pour date in the future is still refused.
  begin
    update concrete_pours set poured_on = private.today_tripoli() + 1 where id = current_setting('test.p49_pour')::uuid;
    raise exception 'FAIL: the guard lost its pour-date rule';
  exception when check_violation then null; end;
  raise notice 'OK: the new fields are checked';
end $$;

-- 3. A stranger reads and changes nothing
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare n bigint;
begin
  if exists (select 1 from concrete_pours where id = current_setting('test.p49_pour')::uuid) then
    raise exception 'LEAK: a stranger read the pour';
  end if;
  update concrete_pours set test_results = 'تزوير' where id = current_setting('test.p49_pour')::uuid;
  get diagnostics n = row_count;
  if n > 0 then raise exception 'LEAK: a stranger changed the test results'; end if;
  raise notice 'OK: a stranger cannot read or change the pour record';
end $$;
reset role;
