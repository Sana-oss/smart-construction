-- Tests for 0050: a pack's estimated budget and contract (3.22 slice 2). Its own people and project: ...50a4 owner, ...50a1 engineer
-- WITHOUT money access, ...50a2 engineer WITH money access (reads, may not write money), ...50a3 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000050a1', '2189500500001@phone.rakeeza.invalid', '{"full_name":"م. بلا مال","nationality":"libyan","national_id":"119950000001"}'),
  ('00000000-0000-0000-0000-0000000050a2', '2189500500002@phone.rakeeza.invalid', '{"full_name":"م. يرى المال","nationality":"libyan","national_id":"119950000002"}'),
  ('00000000-0000-0000-0000-0000000050a3', '2189500500003@phone.rakeeza.invalid', '{"full_name":"غريب الحزم","nationality":"libyan","national_id":"119950000003"}'),
  ('00000000-0000-0000-0000-0000000050a4', '2189500500004@phone.rakeeza.invalid', '{"full_name":"مالك الميزانية","nationality":"libyan","national_id":"119950000004"}');

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000050a4';
do $$
declare v_project uuid;
begin
  v_project := create_first_project('مشروع ميزانية الحزم', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"التحضير والحفر والأساسات","status":"done"},
      {"position":2,"name":"الهيكل الخرساني","status":"in_progress"}]'::jsonb, false);
  perform set_config('test.pp_project', v_project::text, false);
  perform set_config('test.pp_phase', (select id from phases where project_id = v_project and position = 2)::text, false);
  perform add_project_member(v_project, '2189500500001@phone.rakeeza.invalid', 'engineer', false);
  perform add_project_member(v_project, '2189500500002@phone.rakeeza.invalid', 'engineer', true);
end $$;

-- 1. The owner records an estimate and a contract (a plain uuid); who and when are stamped
do $$ begin
  insert into trade_pack_plans (project_id, phase_id, trade, budget_lyd, contract_id, updated_by)
    values (current_setting('test.pp_project')::uuid, current_setting('test.pp_phase')::uuid, 'plumbing', 15000, gen_random_uuid(),
            '00000000-0000-0000-0000-0000000050a1');
  if not exists (select 1 from trade_pack_plans where trade = 'plumbing' and budget_lyd = 15000
                 and updated_by = '00000000-0000-0000-0000-0000000050a4') then
    raise exception 'FAIL: the plan was not stored, or its author was taken from the client';
  end if;
  update trade_pack_plans set budget_lyd = 16000.5 where trade = 'plumbing' and project_id = current_setting('test.pp_project')::uuid;
  if not found then raise exception 'FAIL: the owner could not update the estimate'; end if;
  begin
    insert into trade_pack_plans (project_id, phase_id, trade) values (current_setting('test.pp_project')::uuid, current_setting('test.pp_phase')::uuid, 'plumbing');
    raise exception 'FAIL: two plans for one pack in one phase';
  exception when unique_violation then null; end;
  begin
    update trade_pack_plans set budget_lyd = -1 where trade = 'plumbing';
    raise exception 'FAIL: a negative estimate was accepted';
  exception when check_violation then null; end;
  begin
    insert into trade_pack_plans (project_id, phase_id, trade) values (current_setting('test.pp_project')::uuid, current_setting('test.pp_phase')::uuid, 'gypsum');
    raise exception 'FAIL: an unknown pack was accepted';
  exception when foreign_key_violation then null; end;
  begin
    delete from trade_pack_plans;
    raise exception 'LEAK: a plan was deleted through the API';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: the owner writes the estimate and the contract';
end $$;

-- 2. An engineer without money access reads nothing; with money access reads but does not write
set app.uid = '00000000-0000-0000-0000-0000000050a1';
do $$ begin
  if exists (select 1 from trade_pack_plans) then raise exception 'LEAK: a member without money access reads the estimate'; end if;
  raise notice 'OK: the estimate is money: hidden without money access';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000050a2';
do $$ begin
  if not exists (select 1 from trade_pack_plans where trade = 'plumbing') then
    raise exception 'FAIL: a member with money access does not read the estimate';
  end if;
  update trade_pack_plans set budget_lyd = 1;
  if found then raise exception 'LEAK: a member changed the estimate'; end if;
  begin
    insert into trade_pack_plans (project_id, phase_id, trade) values (current_setting('test.pp_project')::uuid, current_setting('test.pp_phase')::uuid, 'electrical');
    raise exception 'LEAK: a member added an estimate';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: reading money is not writing it';
end $$;

-- 3. A stranger and anon get nothing
set app.uid = '00000000-0000-0000-0000-0000000050a3';
do $$ begin
  if exists (select 1 from trade_pack_plans) then raise exception 'LEAK: a stranger reads pack estimates'; end if;
  update trade_pack_plans set budget_lyd = 1;
  if found then raise exception 'LEAK: a stranger changed an estimate'; end if;
  raise notice 'OK: a stranger reads and writes nothing';
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform 1 from trade_pack_plans;
    raise exception 'LEAK: anon reads pack estimates';
  exception when insufficient_privilege then null; end;
  raise notice 'OK: anon reads nothing';
end $$;
reset role;
