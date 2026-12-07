-- Tests for 0061: messages to the team (FR-NTF-08). Its own people and project: ...61a4 owner, ...61a1 engineer member,
-- ...61a3 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000061a1', '2189610000001@phone.rakeeza.invalid', '{"full_name":"م. الدعم","nationality":"libyan","national_id":"119961000001"}'),
  ('00000000-0000-0000-0000-0000000061a3', '2189610000003@phone.rakeeza.invalid', '{"full_name":"غريب الدعم","nationality":"libyan","national_id":"119961000003"}'),
  ('00000000-0000-0000-0000-0000000061a4', '2189610000004@phone.rakeeza.invalid', '{"full_name":"مالك الدعم","nationality":"libyan","national_id":"119961000004"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000061a4';
do $$
declare v_project uuid;
begin
  v_project := create_first_project('مشروع الدعم', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"التحضير والحفر والأساسات","status":"in_progress"},
      {"position":2,"name":"الهيكل الخرساني","status":"not_started"}]'::jsonb, false);
  perform set_config('test.project', v_project::text, false);
  perform add_project_member(v_project, '2189610000001@phone.rakeeza.invalid', 'engineer');
end $$;

-- 1. The owner sends a message; sender and time are stamped by the database; the checks hold; no update or delete
do $$ begin
  insert into support_requests (project_id, sender_id, kind, message, created_at)
    values (current_setting('test.project')::uuid, '00000000-0000-0000-0000-0000000061a1', 'problem', 'رسالة المالك للتجربة', '2000-01-01');
  if not exists (select 1 from support_requests where sender_id = '00000000-0000-0000-0000-0000000061a4' and created_at > '2026-01-01') then
    raise exception 'FAIL: sender and time were not stamped by the database';
  end if;
  begin
    insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'other', 'نوع غير معروف للتجربة');
    raise exception 'FAIL: an unknown kind was accepted';
  exception when check_violation then null; end;
  begin
    insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'question', ' قصير ');
    raise exception 'FAIL: a too short message was accepted';
  exception when check_violation then null; end;
  begin
    update support_requests set message = 'تغيير الرسالة بعد إرسالها';
    raise exception 'LEAK: the sender changed a sent message';
  exception when insufficient_privilege then null; end;
  begin
    delete from support_requests;
    raise exception 'LEAK: the sender deleted a message';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the owner sends a message';
end $$;

-- 2. The engineer member sends their own and does not read the owner's
set app.uid = '00000000-0000-0000-0000-0000000061a1';
do $$ begin
  if exists (select 1 from support_requests where message = 'رسالة المالك للتجربة') then
    raise exception 'LEAK: a member reads the owner''s message';
  end if;
  insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'suggestion', 'اقتراح المهندس للتجربة');
  if (select count(*) from support_requests) <> 1 then raise exception 'FAIL: the member does not read exactly their own message'; end if;
  raise notice 'OK: each user reads only their own messages';
end $$;

-- 3. A stranger reads nothing and cannot send in a project they are not in; anon gets nothing
set app.uid = '00000000-0000-0000-0000-0000000061a3';
do $$ begin
  if exists (select 1 from support_requests) then raise exception 'LEAK: a stranger reads messages'; end if;
  begin
    insert into support_requests (project_id, kind, message) values (current_setting('test.project')::uuid, 'question', 'رسالة من غريب للتجربة');
    raise exception 'LEAK: a stranger sent a message in another project';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: a stranger reads and sends nothing';
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform 1 from support_requests;
    raise exception 'LEAK: anon reads messages';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads nothing';
end $$;
reset role;
