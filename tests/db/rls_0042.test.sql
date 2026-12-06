-- Tests for 0042: the knowledge base (3.6 slice 1; FR-KNW-01, FR-KNW-02, FR-KNW-05). Uses Owner One (...a1) and Owner Two (...a2)
-- from rls_0006.test.sql. Its own people: ...42a1 engineer of Owner One's first project, ...42a2 stranger.
-- The entries are placeholders, not engineering content.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000042a1', '2189420000001@phone.rakeeza.invalid', '{"full_name":"م. المعرفة","nationality":"libyan","national_id":"119942000001"}'),
  ('00000000-0000-0000-0000-0000000042a2', '2189420000002@phone.rakeeza.invalid', '{"full_name":"غريب المعرفة","nationality":"libyan","national_id":"119942000002"}');

do $$
declare v_project uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1;
  perform set_config('test.project', v_project::text, false);
end $$;

-- Setup (as the database owner, like an admin adding and approving entries: UC-30): one draft, one approved, of phase 2.
insert into kb_entries (phase_position, kind, title, content, status) values (2, 'what_to_check', 'مسودة تجريبية', 'نص مسودة', 'draft');
insert into kb_entries (phase_position, kind, title, content, source, status, reviewed_by, reviewed_on)
  values (2, 'what_to_check', 'مدخل معتمد تجريبي', 'نص معتمد', 'مصدر تجريبي', 'approved', 'م. مراجع', '2026-11-28');

-- 1. Constraints: an approved entry must name its source; the part is one of three; title and content are not blank
do $$ begin
  begin
    insert into kb_entries (phase_position, kind, title, content, status, reviewed_by, reviewed_on)
      values (2, 'what_to_check', 'بلا مصدر', 'نص', 'approved', 'م. مراجع', '2026-11-28');
    raise exception 'FAIL: an approved entry without a source was accepted';
  exception when check_violation then null; end;
  begin
    insert into kb_entries (kind, title, content) values ('other', 'نوع غريب', 'نص');
    raise exception 'FAIL: an unknown part was accepted';
  exception when check_violation then null; end;
  begin
    insert into kb_entries (kind, title, content) values ('what_to_check', ' ', 'نص');
    raise exception 'FAIL: a blank title was accepted';
  exception when check_violation then null; end;
  begin
    insert into kb_entries (kind, title, content, phase_position) values ('what_to_check', 'موضع صفر', 'نص', 0);
    raise exception 'FAIL: phase position 0 was accepted';
  exception when check_violation then null; end;
  raise notice 'OK: kb_entries constraints';
end $$;

-- Owner One adds the engineer d1 (a member who is not the owner)
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
select add_project_member(current_setting('test.project')::uuid, '2189420000001@phone.rakeeza.invalid', 'engineer');

-- 2. A signed-in user (even a stranger) reads approved entries only; no one writes through the API
set app.uid = '00000000-0000-0000-0000-0000000042a2';
do $$ begin
  if exists (select 1 from kb_entries where title = 'مسودة تجريبية') then raise exception 'LEAK: a draft without a source is readable'; end if; -- 0058 (D16): sourced drafts are readable
  if not exists (select 1 from kb_entries where title = 'مدخل معتمد تجريبي') then raise exception 'FAIL: the approved entry is not readable'; end if;
  begin
    insert into kb_entries (kind, title, content) values ('what_to_check', 'من المستخدم', 'نص');
    raise exception 'FAIL: a user inserted a knowledge entry';
  exception when insufficient_privilege then null; end;
  begin
    update kb_entries set content = 'مُغيَّر' where title = 'مدخل معتمد تجريبي';
    raise exception 'FAIL: a user updated a knowledge entry';
  exception when insufficient_privilege then null; end;
  begin
    delete from kb_entries;
    raise exception 'FAIL: a user deleted knowledge entries';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: users read approved entries only and write none';
end $$;
reset role;

set role anon;
select set_config('app.uid', '', false);
do $$ begin
  begin
    perform 1 from kb_entries;
    raise exception 'LEAK: anon reads the knowledge base';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads no knowledge entry';
end $$;
reset role;

-- 3. assistant_logs: a member logs their own question; who and when are the database's; nobody changes or deletes a row
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000042a1';
do $$
declare v_project uuid := current_setting('test.project')::uuid; r record;
begin
  insert into assistant_logs (project_id, user_id, task, question, answer, outcome, created_at)
    values (v_project, '00000000-0000-0000-0000-0000000000a1', 'assistant', 'سؤال تجريبي', 'إجابة تجريبية', 'answered', '2020-01-01')
    returning * into r;
  if r.user_id <> '00000000-0000-0000-0000-0000000042a1' then raise exception 'FAIL: a log was signed for someone else'; end if;
  if r.created_at < now() - interval '1 minute' then raise exception 'FAIL: a log was back-dated'; end if;
  perform set_config('test.log', r.id::text, false);
  raise notice 'OK: the member logs their own question, stamped by the database';
end $$;
do $$ begin
  if not exists (select 1 from assistant_logs where id = current_setting('test.log')::uuid) then raise exception 'FAIL: the member cannot read their own log'; end if;
  begin
    delete from assistant_logs where id = current_setting('test.log')::uuid;
    raise exception 'FAIL: a log was deleted';
  exception when insufficient_privilege then null; end;
  begin
    update assistant_logs set answer = 'مُغيَّر' where id = current_setting('test.log')::uuid;
    raise exception 'FAIL: a log was updated';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: a log is never changed or deleted through the API';
end $$;

-- 4. Even the project owner does not read another member's questions
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  if exists (select 1 from assistant_logs where id = current_setting('test.log')::uuid) then raise exception 'LEAK: the owner reads a member''s question'; end if;
  raise notice 'OK: each user reads only their own questions';
end $$;

-- 5. Stranger test: no read, and no write into a project they are not a member of
set app.uid = '00000000-0000-0000-0000-0000000042a2';
do $$ begin
  if exists (select 1 from assistant_logs) then raise exception 'LEAK: a stranger reads assistant logs'; end if;
  begin
    insert into assistant_logs (project_id, task, question, outcome) values (current_setting('test.project')::uuid, 'assistant', 'سؤال غريب', 'answered');
    raise exception 'LEAK: a stranger wrote a log into another project';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: a stranger can neither read nor write assistant logs';
end $$;
reset role;

set role anon;
do $$ begin
  begin
    perform 1 from assistant_logs;
    raise exception 'LEAK: anon reads assistant logs';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads no assistant log';
end $$;
reset role;

-- Leave the fixture as other tests expect it: remove only what this test added (0044 seeds draft entries that must stay)
delete from assistant_logs;
delete from kb_entries where title in ('مسودة تجريبية', 'مدخل معتمد تجريبي');
