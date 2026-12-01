-- Tests for 0048: the project's design references (engineering review §5.4). Its own people and project: ...48a4 owner,
-- ...48a1 engineer member (may not see money), ...48a3 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000048a1', '2189480000001@phone.rakeeza.invalid', '{"full_name":"م. التصميم","nationality":"libyan","national_id":"119948000001"}'),
  ('00000000-0000-0000-0000-0000000048a3', '2189480000003@phone.rakeeza.invalid', '{"full_name":"غريب التصميم","nationality":"libyan","national_id":"119948000003"}'),
  ('00000000-0000-0000-0000-0000000048a4', '2189480000004@phone.rakeeza.invalid', '{"full_name":"مالك التصميم","nationality":"libyan","national_id":"119948000004"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000048a4';
do $$
declare v_project uuid;
begin
  v_project := create_first_project('مشروع التصميم', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"التحضير والحفر والأساسات","status":"in_progress"},
      {"position":2,"name":"الهيكل الخرساني","status":"not_started"}]'::jsonb, false);
  perform set_config('test.project', v_project::text, false);
  perform add_project_member(v_project, '2189480000001@phone.rakeeza.invalid', 'engineer');
end $$;

-- 1. The owner saves the references; who and when are stamped by the database
do $$ begin
  insert into project_design_refs (project_id, design_code, code_version, design_engineer, drawings_revised_on, updated_by, updated_at)
    values (current_setting('test.project')::uuid, 'كود تجريبي', '2020', 'م. مصمم', '2026-11-20', '00000000-0000-0000-0000-0000000048a1', '2000-01-01');
  if not exists (select 1 from project_design_refs where project_id = current_setting('test.project')::uuid
                 and updated_by = '00000000-0000-0000-0000-0000000048a4' and updated_at > '2026-01-01') then
    raise exception 'FAIL: who and when were not stamped by the database';
  end if;
  update project_design_refs set design_office = 'مكتب تجريبي' where project_id = current_setting('test.project')::uuid;
  if not found then raise exception 'FAIL: the owner could not update'; end if;
  begin
    update project_design_refs set design_code = ' ' where project_id = current_setting('test.project')::uuid;
    raise exception 'FAIL: a blank code was accepted';
  exception when check_violation then null; end;
  begin
    delete from project_design_refs;
    raise exception 'LEAK: the owner deleted the references through the API';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the owner writes the references';
end $$;

-- 2. The engineer member reads them (without money access) and writes nothing
set app.uid = '00000000-0000-0000-0000-0000000048a1';
do $$ begin
  if not exists (select 1 from project_design_refs where design_office = 'مكتب تجريبي') then
    raise exception 'FAIL: the engineer member does not read the references';
  end if;
  update project_design_refs set design_code = 'كود آخر';
  if found then raise exception 'LEAK: the engineer changed the references'; end if;
  begin
    insert into project_design_refs (project_id, design_code) values (current_setting('test.project')::uuid, 'ثاني');
    raise exception 'LEAK: the engineer inserted references';
  exception when insufficient_privilege or unique_violation then null; end;
  raise notice 'OK: members read, only the owner writes';
end $$;

-- 3. A stranger and anon read nothing
set app.uid = '00000000-0000-0000-0000-0000000048a3';
do $$ begin
  if exists (select 1 from project_design_refs) then raise exception 'LEAK: a stranger reads design references'; end if;
  update project_design_refs set design_code = 'غريب';
  if found then raise exception 'LEAK: a stranger changed design references'; end if;
  raise notice 'OK: a stranger reads and writes nothing';
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform 1 from project_design_refs;
    raise exception 'LEAK: anon reads design references';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads nothing';
end $$;
reset role;
