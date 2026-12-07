-- Tests for 0060: where the plot is (FR-PRJ-07). Its own people and project: ...60a4 owner, ...60a1 engineer member (may not see
-- money), ...60a3 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000060a1', '2189600000001@phone.rakeeza.invalid', '{"full_name":"م. الموقع","nationality":"libyan","national_id":"119960000001"}'),
  ('00000000-0000-0000-0000-0000000060a3', '2189600000003@phone.rakeeza.invalid', '{"full_name":"غريب الموقع","nationality":"libyan","national_id":"119960000003"}'),
  ('00000000-0000-0000-0000-0000000060a4', '2189600000004@phone.rakeeza.invalid', '{"full_name":"مالك الموقع","nationality":"libyan","national_id":"119960000004"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000060a4';
do $$
declare v_project uuid;
begin
  v_project := create_first_project('مشروع الموقع', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"التحضير والحفر والأساسات","status":"in_progress"},
      {"position":2,"name":"الهيكل الخرساني","status":"not_started"}]'::jsonb, false);
  perform set_config('test.project', v_project::text, false);
  perform add_project_member(v_project, '2189600000001@phone.rakeeza.invalid', 'engineer');
end $$;

-- 1. The owner saves the pin; who and when are stamped by the database; ranges are checked
do $$ begin
  insert into project_site (project_id, latitude, longitude, updated_by, updated_at)
    values (current_setting('test.project')::uuid, 32.887200, 13.191300, '00000000-0000-0000-0000-0000000060a1', '2000-01-01');
  if not exists (select 1 from project_site where project_id = current_setting('test.project')::uuid
                 and updated_by = '00000000-0000-0000-0000-0000000060a4' and updated_at > '2026-01-01') then
    raise exception 'FAIL: who and when were not stamped by the database';
  end if;
  update project_site set latitude = 32.9 where project_id = current_setting('test.project')::uuid;
  if not found then raise exception 'FAIL: the owner could not update'; end if;
  begin
    update project_site set latitude = 91 where project_id = current_setting('test.project')::uuid;
    raise exception 'FAIL: a latitude above 90 was accepted';
  exception when check_violation or numeric_value_out_of_range then null; end;
  raise notice 'OK: the owner writes the site';
end $$;

-- 2. The engineer member reads it (without money access) and writes nothing
set app.uid = '00000000-0000-0000-0000-0000000060a1';
do $$ begin
  if not exists (select 1 from project_site where latitude = 32.9) then
    raise exception 'FAIL: the engineer member does not read the site';
  end if;
  update project_site set longitude = 14;
  if found then raise exception 'LEAK: the engineer moved the site'; end if;
  delete from project_site;
  if found then raise exception 'LEAK: the engineer removed the site'; end if;
  begin
    insert into project_site (project_id, latitude, longitude) values (current_setting('test.project')::uuid, 30, 15);
    raise exception 'LEAK: the engineer inserted a site';
  exception when insufficient_privilege or unique_violation then null; end;
  raise notice 'OK: members read, only the owner writes';
end $$;

-- 3. A stranger and anon read nothing
set app.uid = '00000000-0000-0000-0000-0000000060a3';
do $$ begin
  if exists (select 1 from project_site) then raise exception 'LEAK: a stranger reads a site'; end if;
  update project_site set latitude = 20;
  if found then raise exception 'LEAK: a stranger moved a site'; end if;
  delete from project_site;
  if found then raise exception 'LEAK: a stranger removed a site'; end if;
  raise notice 'OK: a stranger reads and writes nothing';
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform 1 from project_site;
    raise exception 'LEAK: anon reads sites';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads nothing';
end $$;
reset role;

-- 4. The owner removes the pin
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000060a4';
do $$ begin
  delete from project_site where project_id = current_setting('test.project')::uuid;
  if not found then raise exception 'FAIL: the owner could not remove the site'; end if;
  raise notice 'OK: the owner removes the site';
end $$;
reset role;
