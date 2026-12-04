-- Tests for 0053: cement in قنطار, and a price's source: a web bulletin (link) or the market itself (place) (FR-MAT-12, FR-MAT-14).
-- Made-up prices and places (test fixtures, not market data). Its own people: ...53a1 a reviewer, ...53a2 a signed-in user who is not.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000053a1', '2189530530001@phone.rakeeza.invalid', '{"full_name":"مراجِعة السوق","nationality":"libyan","national_id":"119953000001"}'),
  ('00000000-0000-0000-0000-0000000053a2', '2189530530002@phone.rakeeza.invalid', '{"full_name":"مستخدم السوق","nationality":"libyan","national_id":"119953000002"}');
insert into market_reviewers (user_id) values ('00000000-0000-0000-0000-0000000053a1');

-- 0. Cement is sold by the قنطار; the other units are as 0052 set them
do $$ begin
  if (select count(*) from market_materials where name in ('إسمنت عادي', 'إسمنت مقاوم') and unit = 'قنطار') <> 2 then
    raise exception 'FAIL: cement is not in قنطار';
  end if;
  if not exists (select 1 from market_materials where name = 'حديد تسليح' and unit = 'طن') then
    raise exception 'FAIL: steel lost its unit';
  end if;
  raise notice 'OK: cement in قنطار';
end $$;

-- 1. A reviewer suggests a market price with its place, and a web price with its link; each source is checked
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000053a1';
do $$
declare v_material uuid; v_market uuid; v_web uuid; r record;
begin
  insert into market_materials (name, unit) values ('مادة اختبار 0053', 'قنطار') returning id into v_material;
  insert into market_price_suggestions (material_id, price_lyd, city, observed_on, source_kind, source_place)
    values (v_material, 80, 'طرابلس', date '2026-11-20', 'market', 'محل اختبار') returning id into v_market;
  insert into market_price_suggestions (material_id, price_lyd, observed_on, source_url)
    values (v_material, 82, date '2026-11-21', 'https://example.com/0053') returning id into v_web;
  if (select source_kind from market_price_suggestions where id = v_web) <> 'web' then
    raise exception 'FAIL: a suggestion with a link is not a web source by default';
  end if;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_kind) values (v_material, 1, date '2026-11-20', 'market');
    raise exception 'FAIL: a market price without its place was accepted';
  exception when check_violation then null; end;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_kind, source_url, source_place)
      values (v_material, 1, date '2026-11-20', 'market', 'https://example.com/x', 'محل');
    raise exception 'FAIL: a market price with a link was accepted';
  exception when check_violation then null; end;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_kind) values (v_material, 1, date '2026-11-20', 'web');
    raise exception 'FAIL: a web price without its link was accepted';
  exception when check_violation or not_null_violation then null; end;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_kind, source_place) values (v_material, 1, date '2026-11-20', 'phone', 'x');
    raise exception 'FAIL: an unknown source kind was accepted';
  exception when check_violation then null; end;

  -- The content, including the source, never changes; approval copies the source into the price.
  begin
    update market_price_suggestions set source_place = 'مكان آخر' where id = v_market;
    raise exception 'LEAK: a suggestion''s place was changed';
  exception when insufficient_privilege then null; end;
  update market_price_suggestions set status = 'approved' where id = v_market;
  select * into r from market_material_prices where suggestion_id = v_market;
  if r.source_kind <> 'market' or r.source_place <> 'محل اختبار' or r.source_url is not null or r.price_lyd <> 80 or r.city <> 'طرابلس' then
    raise exception 'FAIL: the approved market price lost its source';
  end if;
  update market_price_suggestions set status = 'approved' where id = v_web;
  if (select source_kind || ' ' || source_url from market_material_prices where suggestion_id = v_web) <> 'web https://example.com/0053' then
    raise exception 'FAIL: the approved web price lost its link';
  end if;
  perform set_config('test.m53', v_material::text, false);
  raise notice 'OK: a price''s source is a link or a place, checked, kept and copied on approval';
end $$;
reset role;

-- 2. A user who is not a reviewer still writes nothing, and reads the market price with its place
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000053a2';
do $$
declare v_material uuid := current_setting('test.m53')::uuid;
begin
  if not exists (select 1 from market_material_prices where material_id = v_material and source_place = 'محل اختبار') then
    raise exception 'FAIL: a user does not read the market price with its place';
  end if;
  begin
    insert into market_price_suggestions (material_id, price_lyd, observed_on, source_kind, source_place) values (v_material, 1, date '2026-11-20', 'market', 'محل');
    raise exception 'LEAK: a non-reviewer suggests a market price';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: non-reviewers read the place and write nothing';
end $$;
reset role;

-- Clean up (the fixtures are not market data)
delete from market_material_prices where material_id = current_setting('test.m53')::uuid;
delete from market_price_suggestions where material_id = current_setting('test.m53')::uuid;
delete from market_materials where id = current_setting('test.m53')::uuid;
delete from market_reviewers where user_id = '00000000-0000-0000-0000-0000000053a1';
set app.uid = '';
