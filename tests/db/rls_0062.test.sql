-- Tests for 0062: at most 5 support messages per user per hour (FR-NTF-08). Its own people and project: ...62a4 owner, ...62a1 engineer
-- member.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000062a1', '2189620000001@phone.rakeeza.invalid', '{"full_name":"م. الحد","nationality":"libyan","national_id":"119962000001"}'),
  ('00000000-0000-0000-0000-0000000062a4', '2189620000004@phone.rakeeza.invalid', '{"full_name":"مالك الحد","nationality":"libyan","national_id":"119962000004"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000062a4';
do $$
declare v_project uuid;
begin
  v_project := create_first_project('مشروع الحد', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"التحضير والحفر والأساسات","status":"in_progress"},
      {"position":2,"name":"الهيكل الخرساني","status":"not_started"}]'::jsonb, false);
  perform set_config('test.project', v_project::text, false);
  perform add_project_member(v_project, '2189620000001@phone.rakeeza.invalid', 'engineer');
end $$;

-- 1. Five messages within the hour are accepted; the sixth is refused with RK429
do $$ begin
  for i in 1..5 loop
    insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'question', 'رسالة رقم ' || i || ' للتجربة');
  end loop;
  begin
    insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'question', 'الرسالة السادسة للتجربة');
    raise exception 'FAIL: a sixth message within the hour was accepted';
  exception when sqlstate 'RK429' then null; end;
  if (select count(*) from support_requests) <> 5 then raise exception 'FAIL: not exactly five messages kept'; end if;
  raise notice 'OK: at most five messages per hour';
end $$;

-- 2. The limit is per user: the member still sends
set app.uid = '00000000-0000-0000-0000-0000000062a1';
do $$ begin
  insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'problem', 'رسالة المهندس للتجربة');
  raise notice 'OK: the limit counts each user apart';
end $$;
reset role;

-- 3. Messages older than an hour do not count (the owner's five are moved back two hours, as the table owner)
update support_requests set created_at = now() - interval '2 hours'
  where sender_id = '00000000-0000-0000-0000-0000000062a4';
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000062a4';
do $$ begin
  insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'question', 'بعد ساعتين للتجربة');
  raise notice 'OK: only the last hour counts';
end $$;
reset role;
