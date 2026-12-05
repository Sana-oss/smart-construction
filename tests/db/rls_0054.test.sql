-- Tests for 0054: the weekly price agent adds suggestions to the review queue through market.suggest_price, as market_writer, and
-- can do nothing else (FR-MAT-13). Made-up material and prices (test fixtures, not market data). Its own people: ...54a1 a reviewer,
-- ...54a2 a signed-in user who is not.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000054a1', '2189540540001@phone.rakeeza.invalid', '{"full_name":"مراجِعة الوكيل","nationality":"libyan","national_id":"119954000001"}'),
  ('00000000-0000-0000-0000-0000000054a2', '2189540540002@phone.rakeeza.invalid', '{"full_name":"مستخدم الوكيل","nationality":"libyan","national_id":"119954000002"}');
insert into market_reviewers (user_id) values ('00000000-0000-0000-0000-0000000054a1');
insert into market_materials (name, unit, created_by) values ('مادة اختبار الوكيل 0054', 'قطعة', null);

-- The job connects with no signed-in user (see rls_0051).
set app.uid = '';

-- 1. The agent reads the list and adds a suggestion; the same one again adds nothing; an unknown name adds nothing
set role market_writer;
do $$ begin
  if not exists (select 1 from market.agent_materials() where name = 'مادة اختبار الوكيل 0054') then
    raise exception 'FAIL: the agent does not read the market list';
  end if;
  if not market.suggest_price('مادة اختبار الوكيل 0054', 12.5, date '2026-11-26', 'طرابلس', 'https://example.test/bulletin', 'سطر النشرة') then
    raise exception 'FAIL: the agent''s suggestion was not added';
  end if;
  if market.suggest_price('مادة اختبار الوكيل 0054', 12.5, date '2026-11-26', 'طرابلس', 'https://example.test/bulletin', 'سطر النشرة') then
    raise exception 'FAIL: the same suggestion was added twice';
  end if;
  if not market.suggest_price('مادة اختبار الوكيل 0054', 13, date '2026-11-26', 'طرابلس', 'https://example.test/bulletin', null) then
    raise exception 'FAIL: another price of the same day was not added';
  end if;
  if market.suggest_price('مادة لا توجد 0054', 1, date '2026-11-26', 'طرابلس', 'https://example.test/bulletin', null) then
    raise exception 'FAIL: a material that is not in the list was suggested';
  end if;
  raise notice 'OK: the agent adds a suggestion once, and only for the market list';
end $$;

-- 2. Its input is checked by the queue's own rules
do $$ begin
  begin
    perform market.suggest_price('مادة اختبار الوكيل 0054', 1, current_date + 2, null, 'https://example.test/bulletin', null);
    raise exception 'FAIL: a price dated in the future was accepted';
  exception when check_violation then null; end;
  begin
    perform market.suggest_price('مادة اختبار الوكيل 0054', 0, date '2026-11-20', null, 'https://example.test/bulletin', null);
    raise exception 'FAIL: a price of zero was accepted';
  exception when check_violation then null; end;
  begin
    perform market.suggest_price('مادة اختبار الوكيل 0054', 1, date '2026-11-20', null, 'not a link', null);
    raise exception 'FAIL: a suggestion without a web link was accepted';
  exception when check_violation then null; end;
  raise notice 'OK: no future day, zero price or missing link';
end $$;

-- 3. The agent can do nothing else: not read or write the queue or prices directly, not touch project data
do $$ begin
  begin
    perform 1 from public.market_price_suggestions limit 1;
    raise exception 'LEAK: market_writer reads the review queue';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.market_price_suggestions (material_id, price_lyd, observed_on, source_url)
      values (gen_random_uuid(), 1, date '2026-11-20', 'https://example.test/x');
    raise exception 'LEAK: market_writer inserts into the queue directly';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.market_material_prices limit 1;
    raise exception 'LEAK: market_writer reads the approved prices';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.projects limit 1;
    raise exception 'LEAK: market_writer reads projects';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: market_writer only suggests through its function';
end $$;
reset role;

-- 4. The agent's suggestions wait for review, with no author, from the web, with their city, link and note
do $$ begin
  if (select count(*) from market_price_suggestions s join market_materials m on m.id = s.material_id
      where m.name = 'مادة اختبار الوكيل 0054') <> 2 then
    raise exception 'FAIL: the agent should have two suggestions';
  end if;
  if exists (select 1 from market_price_suggestions s join market_materials m on m.id = s.material_id
             where m.name = 'مادة اختبار الوكيل 0054'
               and (s.status <> 'pending' or s.suggested_by is not null or s.source_kind <> 'web' or s.city <> 'طرابلس'
                    or s.source_url <> 'https://example.test/bulletin')) then
    raise exception 'FAIL: an agent''s suggestion is not a pending web suggestion with no author';
  end if;
  if not exists (select 1 from market_price_suggestions s join market_materials m on m.id = s.material_id
                 where m.name = 'مادة اختبار الوكيل 0054' and s.price_lyd = 12.5 and s.note = 'سطر النشرة') then
    raise exception 'FAIL: the note was not kept';
  end if;
  if exists (select 1 from market_material_prices p join market_materials m on m.id = p.material_id
             where m.name = 'مادة اختبار الوكيل 0054') then
    raise exception 'FAIL: the agent made a price without a review';
  end if;
  raise notice 'OK: the agent''s suggestions wait for review';
end $$;

-- 5. A reviewer approves one: only then is it a price
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000054a1';
update market_price_suggestions set status = 'approved'
  where price_lyd = 12.5 and material_id = (select id from market_materials where name = 'مادة اختبار الوكيل 0054');
do $$ begin
  if not exists (select 1 from market_material_prices p join market_materials m on m.id = p.material_id
                 where m.name = 'مادة اختبار الوكيل 0054' and p.price_lyd = 12.5) then
    raise exception 'FAIL: approving the agent''s suggestion made no price';
  end if;
  raise notice 'OK: a reviewer turns the agent''s suggestion into a price';
end $$;
reset role;

-- 6. Signed-in users and anon cannot call the agent's functions
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000054a2';
do $$ begin
  begin
    perform market.suggest_price('مادة اختبار الوكيل 0054', 1, date '2026-11-20', null, 'https://example.test/x', null);
    raise exception 'LEAK: a user calls the agent''s function';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from market.agent_materials();
    raise exception 'LEAK: a user calls the agent''s list';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: users cannot act as the agent';
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform market.suggest_price('مادة اختبار الوكيل 0054', 1, date '2026-11-20', null, 'https://example.test/x', null);
    raise exception 'LEAK: anon calls the agent''s function';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon cannot act as the agent';
end $$;
reset role;

-- Clean up (the fixtures are not market data)
delete from market_material_prices where material_id = (select id from market_materials where name = 'مادة اختبار الوكيل 0054');
delete from market_price_suggestions where material_id = (select id from market_materials where name = 'مادة اختبار الوكيل 0054');
delete from market_materials where name = 'مادة اختبار الوكيل 0054';
delete from market_reviewers where user_id = '00000000-0000-0000-0000-0000000054a1';
set app.uid = '';
