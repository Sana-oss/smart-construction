-- Tests for 0052: market materials, the review queue, approved market prices, and a quantity line's link (FR-MAT-11, 12, 14).
-- Made-up prices and links (test fixtures, not market data). Its own people: ...52a1 a reviewer, ...52a2 a signed-in user who is
-- not one. Uses Owner One (...a1) and Owner Two (...a2) from rls_0006.test.sql for the quantity line.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000052a1', '2189520520001@phone.rakeeza.invalid', '{"full_name":"مراجِعة الأسعار","nationality":"libyan","national_id":"119952000001"}'),
  ('00000000-0000-0000-0000-0000000052a2', '2189520520002@phone.rakeeza.invalid', '{"full_name":"قارئ الأسعار","nationality":"libyan","national_id":"119952000002"}');
-- Reviewers are added by hand in the SQL editor (the owner's answer of 4 Dec 2026), as here.
insert into market_reviewers (user_id) values ('00000000-0000-0000-0000-0000000052a1');

-- 0. The owner's first list is there
do $$ begin
  if (select count(*) from market_materials where created_by is null) <> 8 then
    raise exception 'FAIL: the eight first market materials are missing';
  end if;
  if not exists (select 1 from market_materials where name = 'حديد تسليح' and unit = 'طن') then
    raise exception 'FAIL: the steel entry is not as the owner approved it';
  end if;
  raise notice 'OK: the first market materials';
end $$;

-- 1. A reviewer adds a material and suggests prices; a suggestion always starts pending, signed by its writer
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000052a1';
do $$
declare v_material uuid; v_a uuid; v_b uuid; v_c uuid; r record;
begin
  insert into market_materials (name, unit) values ('مادة اختبار 0052', 'كيس') returning id into v_material;
  if (select created_by from market_materials where id = v_material) <> '00000000-0000-0000-0000-0000000052a1' then
    raise exception 'FAIL: a new material is not signed by its reviewer';
  end if;
  begin
    insert into market_materials (name, unit) values ('  مادة   اختبار 0052 ', 'طن');
    raise exception 'FAIL: the same material name was added twice';
  exception when unique_violation then null; end;
  insert into market_price_suggestions (material_id, price_lyd, city, observed_on, source_url)
    values (v_material, 100, 'طرابلس', date '2026-11-20', 'https://example.com/a') returning id into v_a;
  insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url, note)
    values (v_material, 90, date '2026-11-21', 'https://example.com/b', 'test fixture') returning id into v_b;
  insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url)
    values (v_material, 80, date '2026-11-22', 'https://example.com/c') returning id into v_c;
  select * into r from market_price_suggestions where id = v_a;
  if r.status <> 'pending' or r.suggested_by <> '00000000-0000-0000-0000-0000000052a1' or r.reviewed_at is not null then
    raise exception 'FAIL: a new suggestion is not pending and signed by its writer';
  end if;
  perform set_config('test.m52', v_material::text, false);
  perform set_config('test.s52a', v_a::text, false);
  perform set_config('test.s52b', v_b::text, false);
  perform set_config('test.s52c', v_c::text, false);
  raise notice 'OK: a reviewer adds materials and pending suggestions';
end $$;

-- 2. A suggestion's input is checked
do $$
declare v_material uuid := current_setting('test.m52')::uuid;
begin
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url) values (v_material, 10, current_date + 2, 'https://example.com/x');
    raise exception 'FAIL: a bulletin in the future was accepted';
  exception when check_violation then null; end;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url) values (v_material, 0, date '2026-11-20', 'https://example.com/x');
    raise exception 'FAIL: a price of zero was accepted';
  exception when check_violation then null; end;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url) values (v_material, 10, date '2026-11-20', 'javascript:alert(1)');
    raise exception 'FAIL: a source that is not a web link was accepted';
  exception when check_violation then null; end;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url, status) values (v_material, 10, date '2026-11-20', 'https://example.com/x', 'approved');
    raise exception 'LEAK: a suggestion was born approved';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: no future bulletin, zero price, non-web source, or suggestion born approved';
end $$;

-- 3. Reviews: approve with a corrected price, approve as suggested, reject; each once, and only then a price exists
do $$
declare v_a uuid := current_setting('test.s52a')::uuid; v_b uuid := current_setting('test.s52b')::uuid; v_c uuid := current_setting('test.s52c')::uuid;
        r record;
begin
  if exists (select 1 from market_material_prices where suggestion_id in (v_a, v_b, v_c)) then
    raise exception 'FAIL: a price exists before its approval';
  end if;
  update market_price_suggestions set status = 'approved', approved_price_lyd = 95.5 where id = v_a;
  update market_price_suggestions set status = 'approved' where id = v_b;
  update market_price_suggestions set status = 'rejected' where id = v_c;
  select * into r from market_material_prices where suggestion_id = v_a;
  if r.price_lyd <> 95.5 or r.city <> 'طرابلس' or r.source_url <> 'https://example.com/a' or r.observed_on <> date '2026-11-20'
     or r.approved_by <> '00000000-0000-0000-0000-0000000052a1' then
    raise exception 'FAIL: the approved price is not the corrected one with its city, link, date and reviewer';
  end if;
  if (select price_lyd from market_material_prices where suggestion_id = v_b) <> 90 then
    raise exception 'FAIL: approving as suggested did not keep the suggested price';
  end if;
  if exists (select 1 from market_material_prices where suggestion_id = v_c) then
    raise exception 'FAIL: a rejected suggestion became a price';
  end if;
  select * into r from market_price_suggestions where id = v_c;
  if r.reviewed_by <> '00000000-0000-0000-0000-0000000052a1' or r.reviewed_at is null then
    raise exception 'FAIL: a rejection is not signed with who and when';
  end if;
  begin
    update market_price_suggestions set status = 'approved' where id = v_c;
    raise exception 'FAIL: a reviewed suggestion was reviewed again';
  exception when check_violation then null; end;
  begin
    update market_price_suggestions set price_lyd = 1 where id = v_a;
    raise exception 'LEAK: a suggestion''s price was changed';
  exception when insufficient_privilege then null; end;
  begin
    delete from market_price_suggestions where id = v_a;
    raise exception 'LEAK: a reviewer deletes a suggestion';
  exception when insufficient_privilege then null; end;
  begin
    insert into market_material_prices (suggestion_id, material_id, price_lyd, observed_on, source_url, approved_at)
      values (v_c, current_setting('test.m52')::uuid, 1, date '2026-11-20', 'https://example.com/x', now());
    raise exception 'LEAK: a reviewer writes a price without approving a suggestion';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: reviews happen once, signed; only approval makes a price';
end $$;
reset role;

-- 4. A signed-in user who is not a reviewer reads materials and approved prices, and writes nothing
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000052a2';
do $$
declare v_material uuid := current_setting('test.m52')::uuid; n integer;
begin
  if (select count(*) from market_material_prices where material_id = v_material) <> 2 then
    raise exception 'FAIL: a user does not read the approved prices';
  end if;
  if not exists (select 1 from market_materials where id = v_material) then
    raise exception 'FAIL: a user does not read the market materials';
  end if;
  if exists (select 1 from market_price_suggestions) then
    raise exception 'LEAK: a non-reviewer reads the review queue';
  end if;
  if exists (select 1 from market_reviewers) then
    raise exception 'LEAK: a non-reviewer reads who the reviewers are';
  end if;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url) values (v_material, 10, date '2026-11-20', 'https://example.com/x');
    raise exception 'LEAK: a non-reviewer suggests a price';
  exception when insufficient_privilege then null; end;
  update market_price_suggestions set status = 'approved' where id = current_setting('test.s52c')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a non-reviewer reviews a suggestion'; end if;
  begin
    insert into market_materials (name, unit) values ('مادة غريبة 0052', 'طن');
    raise exception 'LEAK: a non-reviewer adds a market material';
  exception when insufficient_privilege then null; end;
  begin
    insert into market_reviewers (user_id) values ('00000000-0000-0000-0000-0000000052a2');
    raise exception 'LEAK: a user makes themself a reviewer';
  exception when insufficient_privilege then null; end;
  begin
    update market_material_prices set price_lyd = 1;
    raise exception 'LEAK: a user changes a market price';
  exception when insufficient_privilege then null; end;
  begin
    delete from market_material_prices;
    raise exception 'LEAK: a user deletes market prices';
  exception when insufficient_privilege then null; end;
  begin
    update market_materials set unit = 'كغ';
    raise exception 'LEAK: a user changes a market material';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: users read materials and approved prices, and write none';
end $$;
reset role;

-- 5. anon gets nothing
set role anon;
set app.uid = '';
do $$ begin
  begin
    perform 1 from market_materials limit 1;
    raise exception 'LEAK: anon reads market materials';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from market_material_prices limit 1;
    raise exception 'LEAK: anon reads market prices';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from market_price_suggestions limit 1;
    raise exception 'LEAK: anon reads the review queue';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from market_reviewers limit 1;
    raise exception 'LEAK: anon reads the reviewers';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon gets nothing';
end $$;
reset role;

-- 6. A quantity line links to a market material; a stranger cannot link another owner's line
do $$
begin
  perform set_config('test.p52', (select id from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1)::text, false);
end $$;
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_item uuid; v_material uuid := current_setting('test.m52')::uuid;
begin
  insert into quantity_items (project_id, material, unit, planned_qty, market_material_id)
    values (current_setting('test.p52')::uuid, 'مادة اختبار 0052', 'كيس', 3, v_material) returning id into v_item;
  update quantity_items set market_material_id = null where id = v_item;
  update quantity_items set market_material_id = v_material where id = v_item;
  if (select market_material_id from quantity_items where id = v_item) <> v_material then
    raise exception 'FAIL: the owner cannot link a line to a market material';
  end if;
  begin
    update quantity_items set market_material_id = '33333333-3333-4333-8333-333333333333' where id = v_item;
    raise exception 'FAIL: a line was linked to a material that does not exist';
  exception when foreign_key_violation then null; end;
  perform set_config('test.i52', v_item::text, false);
  raise notice 'OK: the owner links a line to a market material';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare n integer;
begin
  update quantity_items set market_material_id = null where id = current_setting('test.i52')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a stranger changes another owner''s line'; end if;
  raise notice 'OK: a stranger cannot link another owner''s line';
end $$;
reset role;

-- Clean up (the fixtures are not market data). The owner deletes her own line, as the app does.
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
delete from quantity_items where id = current_setting('test.i52')::uuid;
reset role;
delete from market_material_prices where material_id = current_setting('test.m52')::uuid;
delete from market_price_suggestions where material_id = current_setting('test.m52')::uuid;
delete from market_materials where id = current_setting('test.m52')::uuid;
delete from market_reviewers where user_id = '00000000-0000-0000-0000-0000000052a1';
set app.uid = '';
