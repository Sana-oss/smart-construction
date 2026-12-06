-- Tests for 0058: a signed-in user reads the sourced draft entries (D16); anon reads none; no one writes them; a draft without a
-- source stays hidden. Its own people: ...58a1 a signed-in user with no project.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000058a1', '2189580000001@phone.rakeeza.invalid', '{"full_name":"قارئ المسودات","nationality":"libyan","national_id":"119958000001"}');
insert into kb_entries (phase_position, kind, title, content, status) values (3, 'what_to_check', 'مسودة بلا مصدر 0058', 'نص', 'draft');

-- 1. A signed-in user reads the 50 sourced drafts, not the one without a source, and cannot change any
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000058a1';
do $$ begin
  if (select count(*) from kb_entries where status = 'draft' and source is not null) < 50 then
    raise exception 'FAIL: the sourced drafts are not readable';
  end if;
  if exists (select 1 from kb_entries where title = 'مسودة بلا مصدر 0058') then
    raise exception 'LEAK: a draft without a source is readable';
  end if;
  begin
    update kb_entries set status = 'approved', reviewed_by = 'x', reviewed_on = current_date where status = 'draft';
    raise exception 'LEAK: a user approved a draft';
  exception when insufficient_privilege then null; end;
  begin
    insert into kb_entries (kind, title, content, source, status) values ('what_to_check', 'من المستخدم', 'نص', 'مصدر', 'draft');
    raise exception 'LEAK: a user inserted a draft';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: a signed-in user reads the sourced drafts and changes none';
end $$;
reset role;

-- 2. anon reads no entry at all
set role anon;
do $$ begin
  begin
    if exists (select 1 from kb_entries) then raise exception 'LEAK: anon reads a knowledge entry'; end if;
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads nothing';
end $$;
reset role;
