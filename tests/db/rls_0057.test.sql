-- Tests for 0057: gypsum powder in the market list (FR-MAT-11). A global reference row: signed-in users read it, nobody changes it,
-- anon reads nothing. ...57a1 a signed-in user who is not a market reviewer.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000057a1', '2189570000001@phone.rakeeza.invalid', '{"full_name":"قارئ الجبس","nationality":"libyan","national_id":"119957000001"}');

do $$ begin
  if (select count(*) from market_materials where created_by is null) <> 49
     or not exists (select 1 from market_materials where name = 'جبس العز 40 كيلو' and unit = 'كيس' and created_by is null) then
    raise exception 'FAIL: gypsum powder is not in the market list by the bag';
  end if;
  raise notice 'OK: 49 products, gypsum by the bag';
end $$;

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000057a1';
do $$ begin
  if not exists (select 1 from market_materials where name = 'جبس العز 40 كيلو') then raise exception 'FAIL: a user does not read it'; end if;
  begin
    update market_materials set unit = 'طن' where name = 'جبس العز 40 كيلو';
    if exists (select 1 from market_materials where name = 'جبس العز 40 كيلو' and unit = 'طن') then raise exception 'LEAK: a user changed it'; end if;
  exception when insufficient_privilege then null; end;
  begin
    delete from market_materials where name = 'جبس العز 40 كيلو';
    if not exists (select 1 from market_materials where name = 'جبس العز 40 كيلو') then raise exception 'LEAK: a user deleted it'; end if;
  exception when insufficient_privilege then null; end;
  raise notice 'OK: users read it and change nothing';
end $$;
reset role;

set role anon;
do $$ begin
  begin
    perform 1 from market_materials;
    raise exception 'LEAK: anon reads the market list';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads nothing';
end $$;
reset role;
