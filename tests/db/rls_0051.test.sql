-- Tests for 0051: the global market_rates table and its only writer, market_writer through market.record_rate (FR-FIN-14).
-- Made-up rates (test fixtures, not market data). Its own user: ...51a1, a signed-in user with no project.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000051a1', '2189510510001@phone.rakeeza.invalid', '{"full_name":"قارئ السوق","nationality":"libyan","national_id":"119951000001"}');

-- The weekly job connects with no signed-in user (auth.uid() is null). All test files share one session and the earlier ones leave
-- app.uid set, which would let the users' flags policy of 0001 (any signed-in user) show market_writer every flag (CI, 4 Dec 2026).
set app.uid = '';

-- 1. The writer records a rate; the same day again updates it (a retried run adds nothing)
set role market_writer;
do $$ begin
  perform market.record_rate('USD', 'parallel', date '2026-11-26', 7.1234, 'test fixture', 7.0, 7.2, 3);
  perform market.record_rate('USD', 'parallel', date '2026-11-26', 7.5, 'test fixture, again');
  perform market.record_rate('USD', 'official', date '2026-11-26', 5.25, 'test fixture');
  raise notice 'OK: market_writer records rates';
end $$;
reset role;
do $$ begin
  if (select count(*) from market_rates where currency = 'USD' and rate_type = 'parallel' and observed_on = '2026-11-26') <> 1 then
    raise exception 'FAIL: the same day was stored twice';
  end if;
  if not exists (select 1 from market_rates where rate_type = 'parallel' and observed_on = '2026-11-26' and lyd_per_unit = 7.5
                 and low is null and source = 'test fixture, again') then
    raise exception 'FAIL: the second call did not replace the first';
  end if;
  raise notice 'OK: recording the same day twice keeps one row, the latest';
end $$;

-- 2. The writer's input is checked
set role market_writer;
do $$ begin
  begin
    perform market.record_rate('USD', 'parallel', current_date + 2, 7, 'test fixture');
    raise exception 'FAIL: a rate in the future was accepted';
  exception when check_violation then null; end;
  begin
    perform market.record_rate('GBP', 'parallel', date '2026-11-20', 7, 'test fixture');
    raise exception 'FAIL: an unknown currency was accepted';
  exception when check_violation then null; end;
  begin
    perform market.record_rate('USD', 'black', date '2026-11-20', 7, 'test fixture');
    raise exception 'FAIL: an unknown kind of rate was accepted';
  exception when check_violation then null; end;
  begin
    perform market.record_rate('USD', 'parallel', date '2026-11-20', 0, 'test fixture');
    raise exception 'FAIL: a rate of zero was accepted';
  exception when check_violation then null; end;
  begin
    perform market.record_rate('USD', 'parallel', date '2026-11-20', 7, 'test fixture', 7.3, 7.1);
    raise exception 'FAIL: low above high was accepted';
  exception when check_violation then null; end;
  begin
    perform market.record_rate('USD', 'parallel', date '2026-11-20', 7, '   ');
    raise exception 'FAIL: a rate with no source was accepted';
  exception when check_violation then null; end;
  raise notice 'OK: no future day, unknown currency or kind, zero rate, low above high, or empty source';
end $$;

-- 3. The writer can do nothing else: not read or write the table directly, not touch project data
do $$ begin
  begin
    insert into public.market_rates (currency, rate_type, observed_on, lyd_per_unit, source) values ('USD', 'parallel', '2026-11-19', 7, 'x');
    raise exception 'LEAK: market_writer inserts into the table directly';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.projects limit 1;
    raise exception 'LEAK: market_writer reads projects';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.expenses limit 1;
    raise exception 'LEAK: market_writer reads expenses';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.feature_flags) <> 1 or not exists (select 1 from public.feature_flags where module = 'forecast') then
    raise exception 'FAIL: market_writer should read the forecast flag and no other';
  end if;
  begin
    update public.feature_flags set enabled = false where module = 'forecast';
    raise exception 'LEAK: market_writer switches a flag';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: market_writer only records rates and reads its own flag';
end $$;
reset role;

-- 4. A signed-in user reads the rates and writes nothing, through the table or the writer's function
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000051a1';
do $$ begin
  if (select count(*) from market_rates where observed_on = '2026-11-26') <> 2 then
    raise exception 'FAIL: a signed-in user does not read the market rates';
  end if;
  begin
    insert into market_rates (currency, rate_type, observed_on, lyd_per_unit, source) values ('USD', 'parallel', '2026-11-19', 1, 'x');
    raise exception 'LEAK: a user inserts a market rate';
  exception when insufficient_privilege then null; end;
  begin
    update market_rates set lyd_per_unit = 1;
    raise exception 'LEAK: a user changes a market rate';
  exception when insufficient_privilege then null; end;
  begin
    delete from market_rates;
    raise exception 'LEAK: a user deletes market rates';
  exception when insufficient_privilege then null; end;
  begin
    perform market.record_rate('USD', 'parallel', date '2026-11-19', 1, 'x');
    raise exception 'LEAK: a user calls the writer''s function';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: users read market rates and write none';
end $$;
reset role;

-- 5. anon reads nothing and cannot reach the writer
set role anon;
do $$ begin
  begin
    perform 1 from market_rates limit 1;
    raise exception 'LEAK: anon reads market rates';
  exception when insufficient_privilege then null; end;
  begin
    perform market.record_rate('USD', 'parallel', date '2026-11-19', 1, 'x');
    raise exception 'LEAK: anon calls the writer''s function';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon gets nothing';
end $$;
reset role;

-- 6. The feature flag exists, on
do $$ begin
  if not exists (select 1 from feature_flags where module = 'forecast' and enabled) then
    raise exception 'FAIL: the forecast flag is missing or off';
  end if;
  raise notice 'OK: the forecast flag is on';
end $$;

-- Clean up (the fixtures are not market data)
delete from market_rates where source like 'test fixture%';
