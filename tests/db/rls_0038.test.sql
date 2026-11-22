-- Tests for the stock count «جرد المتبقي» (migration 0038; FR-MAT-07; 3.23 slice 1). Uses Owner One (...a1) and Owner Two (...a2)
-- from rls_0006.test.sql. Its own people: c1 engineer and c2 contractor of Owner One's first project, c3 stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', '2189200000001@phone.rakeeza.invalid', '{"full_name":"م. سالم","nationality":"libyan","national_id":"119938000001"}'),
  ('00000000-0000-0000-0000-0000000000c2', '2189200000002@phone.rakeeza.invalid', '{"full_name":"مقاول الجرد","nationality":"libyan","national_id":"119938000002"}'),
  ('00000000-0000-0000-0000-0000000000c3', '2189200000003@phone.rakeeza.invalid', '{"full_name":"غريب الجرد","nationality":"libyan","national_id":"119938000003"}');

-- Setup: Owner One's first project, its members, one line «رمل جرد»; one line in Owner Two's project.
do $$
declare v_project uuid; v_other uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1;
  select id into v_other from projects where owner_id = '00000000-0000-0000-0000-0000000000a2' order by created_at, id limit 1;
  perform set_config('test.project', v_project::text, false);
  perform set_config('test.other', v_other::text, false);
end $$;

set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid;
begin
  perform add_project_member(v_project, '2189200000001@phone.rakeeza.invalid', 'engineer');
  perform add_project_member(v_project, '2189200000002@phone.rakeeza.invalid', 'contractor');
  insert into quantity_items (project_id, material, unit, planned_qty, waste_pct) values (v_project, 'رمل جرد', 'م3', 10, 10) returning id into v_item;
  perform set_config('test.item', v_item::text, false);
  raise notice 'OK: setup';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a2';
do $$
declare v_item uuid;
begin
  insert into quantity_items (project_id, material, unit, planned_qty) values (current_setting('test.other')::uuid, 'رمل جرد', 'م3', 5) returning id into v_item;
  perform set_config('test.other_item', v_item::text, false);
end $$;
reset role;

-- 1. The owner counts through the function: one row signed by him, now, and ONE stock.counted event; a retry stores nothing new
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid := current_setting('test.item')::uuid;
        r record; r2 record; v_op uuid := '0f0f0f0f-0000-4000-8000-000000000001';
begin
  select * into r from record_stock_count(v_project, v_item, 2.5, v_op);
  if not r.created then raise exception 'FAIL: the first count was not created'; end if;
  select * into r2 from record_stock_count(v_project, v_item, 2.5, v_op);
  if r2.created or r2.stock_count_id <> r.stock_count_id then raise exception 'FAIL: a retry made a second count'; end if;
  if (select count(*) from stock_counts where quantity_item_id = v_item) <> 1 then raise exception 'FAIL: not exactly one count'; end if;
  if not exists (select 1 from stock_counts where id = r.stock_count_id and counted_by = '00000000-0000-0000-0000-0000000000a1'
                 and counted_at > now() - interval '1 minute' and remaining_qty = 2.5) then
    raise exception 'FAIL: the count is not signed by the owner, now, with 2.5';
  end if;
  reset role;
  if (select count(*) from outbox_events where event_type = 'stock.counted' and project_id = v_project) <> 1
     or (select count(*) from outbox_events where event_type = 'stock.counted' and payload ->> 'stock_count_id' = r.stock_count_id::text
           and jsonb_typeof(payload -> 'remaining_qty') = 'string' and payload ->> 'remaining_qty' = '2.5' and payload ->> 'material' = 'رمل جرد') <> 1 then
    raise exception 'FAIL: not exactly one stock.counted event, with the remaining quantity as text';
  end if;
  raise notice 'OK: the owner counted once, with one event; the retry is idempotent';
end $$;
reset role;

-- 2. A direct insert cannot back-date a count or sign it for someone else; a count never changes
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid := current_setting('test.item')::uuid; v_id uuid; n int;
begin
  insert into stock_counts (project_id, quantity_item_id, remaining_qty, counted_at, counted_by)
    values (v_project, v_item, 1, '2020-01-01', '00000000-0000-0000-0000-0000000000c1') returning id into v_id;
  if not exists (select 1 from stock_counts where id = v_id and counted_by = '00000000-0000-0000-0000-0000000000a1' and counted_at > now() - interval '1 minute') then
    raise exception 'FAIL: a count was back-dated or signed for someone else';
  end if;
  update stock_counts set remaining_qty = 9 where id = v_id; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the owner changed a count (no update policy)'; end if;
  reset role;
  begin
    update stock_counts set remaining_qty = 9 where id = v_id;
    raise exception 'FAIL: the guard let a count change';
  exception when check_violation then null;
  end;
  raise notice 'OK: counts are signed now by the caller and never change';
end $$;
reset role;

-- 3. Wrong references and a negative quantity are refused
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid := current_setting('test.item')::uuid; v_foreign_phase uuid;
begin
  reset role;
  select id into v_foreign_phase from phases where project_id = current_setting('test.other')::uuid limit 1;
  set role authenticated; set app.uid = '00000000-0000-0000-0000-0000000000a1';
  begin
    perform record_stock_count(v_project, current_setting('test.other_item')::uuid, 1, gen_random_uuid());
    raise exception 'LEAK: a line of another project was counted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into stock_counts (project_id, quantity_item_id, remaining_qty) values (v_project, current_setting('test.other_item')::uuid, 1);
    raise exception 'LEAK: a direct count of another project''s line was stored';
  exception when foreign_key_violation then null;
  end;
  begin
    perform record_stock_count(v_project, v_item, 1, gen_random_uuid(), v_foreign_phase);
    raise exception 'LEAK: a count was linked to another project''s phase';
  exception when foreign_key_violation then null;
  end;
  begin
    perform record_stock_count(v_project, v_item, -1, gen_random_uuid());
    raise exception 'FAIL: a negative remaining quantity was stored';
  exception when check_violation then null;
  end;
  begin
    perform record_stock_count(v_project, v_item, 1, null);
    raise exception 'FAIL: a count without client_op_id was stored';
  exception when check_violation then null;
  end;
  raise notice 'OK: wrong references, a negative quantity and a missing client_op_id are refused';
end $$;
reset role;
-- The guard alone (a role that sees every project, so RLS hides nothing): a line or a phase of another project is refused
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_foreign_phase uuid;
begin
  select id into v_foreign_phase from phases where project_id = current_setting('test.other')::uuid limit 1;
  begin
    insert into stock_counts (project_id, quantity_item_id, remaining_qty) values (v_project, current_setting('test.other_item')::uuid, 1);
    raise exception 'FAIL: the guard let a line of another project in';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into stock_counts (project_id, quantity_item_id, phase_id, remaining_qty) values (v_project, current_setting('test.item')::uuid, v_foreign_phase, 1);
    raise exception 'FAIL: the guard let a phase of another project in';
  exception when foreign_key_violation then null;
  end;
  raise notice 'OK: the guard refuses a line or a phase of another project';
end $$;

-- 4. The engineer counts (with a phase of the project); the contractor and a stranger cannot
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000c1';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid := current_setting('test.item')::uuid; v_phase uuid; r record;
begin
  select id into v_phase from phases where project_id = v_project order by position limit 1;
  select * into r from record_stock_count(v_project, v_item, 3, gen_random_uuid(), v_phase);
  if not r.created or not exists (select 1 from stock_counts where id = r.stock_count_id and counted_by = '00000000-0000-0000-0000-0000000000c1' and phase_id = v_phase) then
    raise exception 'FAIL: the engineer could not count';
  end if;
  perform set_config('test.engineer_count', r.stock_count_id::text, false);
  select * into r from record_stock_count(v_project, v_item, 4, gen_random_uuid());
  perform set_config('test.engineer_count2', r.stock_count_id::text, false);
  raise notice 'OK: the engineer counts';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000c2';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid := current_setting('test.item')::uuid;
begin
  if (select count(*) from stock_counts where project_id = v_project) < 2 then raise exception 'FAIL: the contractor cannot read the counts'; end if;
  begin
    perform record_stock_count(v_project, v_item, 1, gen_random_uuid());
    raise exception 'LEAK: the contractor counted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into stock_counts (project_id, quantity_item_id, remaining_qty) values (v_project, v_item, 1);
    raise exception 'LEAK: the contractor inserted a count';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK: the contractor reads the counts but cannot count';
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000c3';
do $$
declare v_project uuid := current_setting('test.project')::uuid; v_item uuid := current_setting('test.item')::uuid; n int;
begin
  if exists (select 1 from stock_counts) then raise exception 'LEAK: a stranger reads counts'; end if;
  begin
    perform record_stock_count(v_project, v_item, 1, gen_random_uuid());
    raise exception 'LEAK: a stranger counted';
  exception when foreign_key_violation then null; -- the line is not found for him
  end;
  begin
    insert into stock_counts (project_id, quantity_item_id, remaining_qty) values (v_project, v_item, 1);
    raise exception 'LEAK: a stranger inserted a count';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
  delete from stock_counts; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: a stranger deleted counts'; end if;
  raise notice 'OK: a stranger neither reads, counts nor deletes';
end $$;
reset role;

-- 5. Deleting: the engineer only his own, the contractor none, the owner any; every deletion is audited
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000c2';
do $$
declare n int;
begin
  delete from stock_counts where project_id = current_setting('test.project')::uuid; get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the contractor deleted a count'; end if;
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000c1';
do $$
declare n int;
begin
  delete from stock_counts where project_id = current_setting('test.project')::uuid and counted_by = '00000000-0000-0000-0000-0000000000a1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'LEAK: the engineer deleted the owner''s count'; end if;
  delete from stock_counts where id = current_setting('test.engineer_count')::uuid; get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: the engineer could not delete his own count'; end if;
end $$;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare n int;
begin
  delete from stock_counts where id = current_setting('test.engineer_count2')::uuid; get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: the owner could not delete the engineer''s count'; end if;
  delete from stock_counts where project_id = current_setting('test.project')::uuid; get diagnostics n = row_count;
  if n <> 2 then raise exception 'FAIL: the owner could not delete his counts (deleted %)', n; end if;
  reset role;
  if (select count(*) from audit_log where table_name = 'stock_counts' and action = 'deleted' and project_id = current_setting('test.project')::uuid) <> 4 then
    raise exception 'FAIL: not every deletion was audited';
  end if;
  if not exists (select 1 from audit_log where table_name = 'stock_counts' and action = 'deleted' and actor_id = '00000000-0000-0000-0000-0000000000c1'
                 and detail ->> 'row_id' = current_setting('test.engineer_count')) then
    raise exception 'FAIL: the engineer''s deletion was not audited as his';
  end if;
  raise notice 'OK: deletions follow the roles and are audited';
end $$;
reset role;

-- 6. The function is not open to anon; the contractor still writes nothing in 'stock' after the change of can_write_area
do $$
begin
  if has_function_privilege('anon', 'public.record_stock_count(uuid, uuid, numeric, uuid, uuid)', 'execute') then
    raise exception 'LEAK: anon may call record_stock_count';
  end if;
  if not has_function_privilege('authenticated', 'public.record_stock_count(uuid, uuid, numeric, uuid, uuid)', 'execute') then
    raise exception 'FAIL: a signed-in user cannot call record_stock_count';
  end if;
  if exists (select 1 from pg_policies where tablename = 'stock_counts' and cmd in ('UPDATE', 'ALL')) then
    raise exception 'FAIL: stock_counts has an update policy';
  end if;
  raise notice 'OK: anon cannot count; no update policy';
end $$;
