-- Tests for 0046: learning videos (knowledge module, slice 1). Global reference tables: signed-in users read them, anon reads
-- nothing, nobody writes through the API. Uses its own user ...46a1 (no project needed: the tables hold no project data).
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000046a1', '2189460000001@phone.rakeeza.invalid', '{"full_name":"قارئ الفيديو","nationality":"libyan","national_id":"119946000001"}');

-- 1. The proposed videos: all unreviewed, every link found its template and points at an item that exists
do $$ begin
  if (select count(*) from kb_videos) <> 30 then raise exception 'FAIL: expected 30 proposed videos'; end if;
  if exists (select 1 from kb_videos where status <> 'unreviewed' or reviewed_by is not null) then
    raise exception 'FAIL: a proposed video is approved';
  end if;
  if (select count(*) from kb_video_links where phase_position is not null) <> 10 then raise exception 'FAIL: expected two videos for each of the five phases'; end if;
  if (select count(*) from kb_video_links where checklist_template_id is not null) <> 45 then raise exception 'FAIL: an item link lost its template'; end if;
  if exists (select 1 from kb_video_links l join checklist_templates t on t.id = l.checklist_template_id
             where l.item_position > jsonb_array_length(t.items) or t.kind not in ('hold_point', 'trade')) then
    raise exception 'FAIL: a link points past its template''s items or at a list outside slice 1';
  end if;
  raise notice 'OK: 30 unreviewed videos, 10 phase links, 45 item links';
end $$;

-- 2. Constraints: a YouTube id only; one place per link; no duplicate link; approval needs who and when
do $$
declare v_id uuid := (select id from kb_videos order by youtube_id limit 1);
begin
  begin
    insert into kb_videos (youtube_id, title, channel, source, checked_on) values ('https://x.y/a', 'رابط حر', 'قناة', 'مصدر', current_date);
    raise exception 'FAIL: a free address was accepted as a video';
  exception when check_violation then null; end;
  begin
    insert into kb_video_links (video_id, phase_position, checklist_template_id, item_position)
      values (v_id, 1, (select id from checklist_templates limit 1), 1);
    raise exception 'FAIL: a link to a phase and an item at once was accepted';
  exception when check_violation then null; end;
  begin
    insert into kb_video_links (video_id) values (v_id);
    raise exception 'FAIL: a link to nowhere was accepted';
  exception when check_violation then null; end;
  begin
    insert into kb_video_links (video_id, phase_position)
      select video_id, phase_position from kb_video_links where phase_position is not null limit 1;
    raise exception 'FAIL: the same phase link was added twice';
  exception when unique_violation then null; end;
  begin
    update kb_videos set status = 'approved' where id = v_id;
    raise exception 'FAIL: a video was approved without a reviewer';
  exception when check_violation then null; end;
  raise notice 'OK: constraints hold';
end $$;

-- 3. A signed-in user reads both tables and writes neither
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000046a1';
do $$ begin
  if (select count(*) from kb_videos) <> 30 or (select count(*) from kb_video_links) <> 55 then
    raise exception 'FAIL: a signed-in user does not read the videos';
  end if;
  begin
    update kb_videos set status = 'approved', reviewed_by = 'x', reviewed_on = current_date;
    raise exception 'LEAK: a user approved a video';
  exception when insufficient_privilege then null; end;
  begin
    insert into kb_videos (youtube_id, title, channel, source, checked_on) values ('aaaaaaaaaaa', 'فيديو', 'قناة', 'مصدر', current_date);
    raise exception 'LEAK: a user added a video';
  exception when insufficient_privilege then null; end;
  begin
    delete from kb_video_links;
    raise exception 'LEAK: a user deleted video links';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: users read the videos and write nothing';
end $$;
reset role;

-- 4. anon reads nothing
set role anon;
do $$ begin
  begin
    perform 1 from kb_videos;
    raise exception 'LEAK: anon reads the videos';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from kb_video_links;
    raise exception 'LEAK: anon reads the video links';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads no video';
end $$;
reset role;
