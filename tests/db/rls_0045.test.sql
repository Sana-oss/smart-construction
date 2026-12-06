-- Tests for 0045: trade packs (3.22; FR-TRD-01, FR-TRD-02, FR-TRD-03). Its own people, so it depends on no other test's project
-- (Owner One's project already has the most members allowed): ...45a4 owner of a new five-phase project, ...45a1 its engineer,
-- ...45a2 its contractor, ...45a3 a stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000045a1', '2189450000001@phone.rakeeza.invalid', '{"full_name":"م. الحزم","nationality":"libyan","national_id":"119945000001"}'),
  ('00000000-0000-0000-0000-0000000045a2', '2189450000002@phone.rakeeza.invalid', '{"full_name":"مقاول الحزم","nationality":"libyan","national_id":"119945000002"}'),
  ('00000000-0000-0000-0000-0000000045a3', '2189450000003@phone.rakeeza.invalid', '{"full_name":"غريب الحزم","nationality":"libyan","national_id":"119945000003"}'),
  ('00000000-0000-0000-0000-0000000045a4', '2189450000004@phone.rakeeza.invalid', '{"full_name":"مالك الحزم","nationality":"libyan","national_id":"119945000004"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000045a4';
do $$
declare v_project uuid;
begin
  v_project := create_first_project('مشروع الحزم', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"التحضير والحفر والأساسات","status":"done"},
      {"position":2,"name":"الهيكل الخرساني","status":"done"},
      {"position":3,"name":"المباني والتأسيسات","status":"in_progress"},
      {"position":4,"name":"العزل وأعمال التشطيب","status":"not_started"},
      {"position":5,"name":"الفحص النهائي والتسليم","status":"not_started"}]'::jsonb, false);
  perform set_config('test.project', v_project::text, false);
  perform set_config('test.ph3', (select id from phases where project_id = v_project and position = 3)::text, false);
  perform set_config('test.ph4', (select id from phases where project_id = v_project and position = 4)::text, false);
end $$;
reset role;

-- 1. The five packs: unreviewed, each with its inspection template; nothing approved (0056 adds two gypsum packs and items;
--    rls_0056 tests those)
do $$ begin
  if (select string_agg(trade, ',' order by position) from trade_templates where trade in ('plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring')) <> 'plumbing,electrical,waterproofing,plaster,flooring' then
    raise exception 'FAIL: expected the five packs of the review, in order';
  end if;
  if exists (select 1 from trade_templates t where t.trade in ('plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring') and (t.status <> 'unreviewed' or t.reviewed_by is not null
             or not exists (select 1 from checklist_templates c where c.id = t.checklist_template_id and c.kind = 'trade' and c.status = 'unreviewed')
             or jsonb_array_length(t.content -> 'mistakes') < 4)) then
    raise exception 'FAIL: a pack is approved, has no unreviewed trade template, or fewer than four common mistakes';
  end if;
  if (select count(*) from checklist_templates c join trade_templates t on t.checklist_template_id = c.id
      where c.kind = 'trade' and t.trade in ('plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring')) <> 5 then raise exception 'FAIL: expected five trade templates'; end if;
  raise notice 'OK: the five packs are in, unreviewed';
end $$;

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000045a4';
do $$ begin
  perform add_project_member(current_setting('test.project')::uuid, '2189450000001@phone.rakeeza.invalid', 'engineer');
  perform add_project_member(current_setting('test.project')::uuid, '2189450000002@phone.rakeeza.invalid', 'contractor');
end $$;

-- 2. Users read the packs and write none
do $$ begin
  -- the five packs of 0045 (0056 adds the two gypsum packs)
  if (select count(*) from trade_templates where trade in ('plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring')) <> 5 then raise exception 'FAIL: the owner does not read the packs'; end if;
  begin
    update trade_templates set status = 'approved', reviewed_by = 'x', reviewed_on = current_date;
    raise exception 'LEAK: a user approved a pack';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: packs are read-only for users';
end $$;
reset role;

set role anon;
do $$ begin
  begin
    perform 1 from trade_templates;
    raise exception 'LEAK: anon reads the packs';
  exception when insufficient_privilege then null; end;
  begin
    perform apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'plumbing', '[]'::jsonb);
    raise exception 'LEAK: anon applied a pack';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads and applies nothing';
end $$;
reset role;

-- 3. The engineer applies plumbing to phase 3: a trade list with its items, once
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000045a1';
do $$
declare v_id uuid; v_again uuid;
begin
  v_id := apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'plumbing', '[]'::jsonb);
  v_again := apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'plumbing', '[]'::jsonb);
  if v_id <> v_again then raise exception 'FAIL: a second call made a second plumbing list'; end if;
  if not exists (select 1 from checklists where id = v_id and kind = 'trade' and phase_id = current_setting('test.ph3')::uuid
                 and template_status = 'unreviewed' and title = 'فحص السباكة والصرف الصحي قبل التغطية' and status = 'open') then
    raise exception 'FAIL: the plumbing list is not stored as expected';
  end if;
  -- 7 items of 0045 + 7 added by 0056 (D15)
  if (select count(*) from checklist_items where checklist_id = v_id) <> 14
     or (select count(*) from checklist_items where checklist_id = v_id and requires_photo) <> 1 then
    raise exception 'FAIL: the plumbing items were not copied';
  end if;
  begin
    perform apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'gypsum', '[]'::jsonb);
    raise exception 'FAIL: an unknown pack was applied';
  exception when foreign_key_violation then null; end;
  raise notice 'OK: the engineer applied plumbing once';
end $$;

-- 4. Plaster with gaps: only the owner confirms, and it is logged; the engineer is refused
do $$ begin
  begin
    perform apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph4')::uuid, 'plaster', '["فحص السباكة لم يكتمل (0 من 7)"]'::jsonb);
    raise exception 'FAIL: the engineer started plaster over gaps';
  exception when insufficient_privilege then null; end;
  if exists (select 1 from checklists c join trade_templates t on t.checklist_template_id = c.template_id
             where c.project_id = current_setting('test.project')::uuid and t.trade = 'plaster') then
    raise exception 'FAIL: the refused plaster list was kept';
  end if;
  raise notice 'OK: the engineer cannot confirm the plaster gaps';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000045a4';
do $$
declare v_id uuid;
begin
  v_id := apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph4')::uuid, 'plaster',
                           '["فحص السباكة لم يكتمل (0 من 7)", "لم تُنشأ قائمة فحص الكهرباء"]'::jsonb);
  perform set_config('test.plaster', v_id::text, false);
  begin
    perform apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph4')::uuid, 'flooring', '[1]'::jsonb);
    raise exception 'FAIL: gaps that are not texts were accepted';
  exception when check_violation then null; end;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from audit_log where action = 'trade_started_with_gaps' and actor_id = '00000000-0000-0000-0000-0000000045a4'
                 and detail ->> 'trade' = 'plaster' and detail ->> 'checklist_id' = current_setting('test.plaster')
                 and jsonb_array_length(detail -> 'gaps') = 2) then
    raise exception 'FAIL: the owner''s confirmation was not logged with its gaps';
  end if;
  if exists (select 1 from audit_log where action = 'trade_started_with_gaps' and detail ->> 'trade' = 'plumbing') then
    raise exception 'FAIL: a pack without gaps was logged';
  end if;
  raise notice 'OK: plaster over gaps is logged for the owner';
end $$;

-- 5. A trade list is made only by the function and belongs to a phase; the contractor and a stranger apply nothing
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000045a2';
do $$ begin
  if not exists (select 1 from checklists where kind = 'trade') then raise exception 'FAIL: the contractor does not read the trade lists'; end if;
  begin
    perform apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'electrical', '[]'::jsonb);
    raise exception 'LEAK: the contractor applied a pack';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the contractor reads but does not apply';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000045a3';
do $$ begin
  if exists (select 1 from checklists where kind = 'trade') then raise exception 'LEAK: a stranger reads trade lists'; end if;
  begin
    perform apply_trade_pack(current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'electrical', '[]'::jsonb);
    raise exception 'LEAK: a stranger applied a pack';
  -- a stranger cannot even read the phase, so the function refuses before the insert policy does
  exception when insufficient_privilege or foreign_key_violation then null; end;
  raise notice 'OK: a stranger can neither read nor apply';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000045a4';
do $$ begin
  begin
    insert into checklists (project_id, phase_id, kind, title, template_status)
      values (current_setting('test.project')::uuid, current_setting('test.ph3')::uuid, 'trade', 'قائمة يدوية', 'unreviewed');
    raise exception 'FAIL: a trade list was inserted directly';
  exception when check_violation then null; end;
  raise notice 'OK: a trade list comes only from its pack';
end $$;
reset role;
