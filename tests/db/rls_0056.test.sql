-- Tests for 0056: research content for floors, electrical, plumbing and the two gypsum packs (3.22; FR-TRD-01, FR-TRD-02; D15).
-- Everything stays unreviewed and read-only for users; the two gypsum packs apply like the others. Its own people: ...56a1 owner,
-- ...56a2 a stranger.
reset role;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000056a1', '2189560000001@phone.rakeeza.invalid', '{"full_name":"مالك الجبس","nationality":"libyan","national_id":"119956000001"}'),
  ('00000000-0000-0000-0000-0000000056a2', '2189560000002@phone.rakeeza.invalid', '{"full_name":"غريب الجبس","nationality":"libyan","national_id":"119956000002"}');

-- 1. Seven packs in order; the two gypsum packs unreviewed, each with its own unreviewed list and four mistakes
do $$ begin
  if (select string_agg(trade, ',' order by position) from trade_templates)
     <> 'plumbing,electrical,waterproofing,plaster,flooring,gypsum_plaster,gypsum_board' then
    raise exception 'FAIL: expected the seven packs in order';
  end if;
  if exists (select 1 from trade_templates t where t.trade in ('gypsum_plaster', 'gypsum_board')
             and (t.status <> 'unreviewed' or t.reviewed_by is not null or jsonb_array_length(t.content -> 'mistakes') <> 4
                  or not exists (select 1 from checklist_templates c where c.id = t.checklist_template_id and c.kind = 'trade'
                                 and c.status = 'unreviewed' and c.reviewed_by is null))) then
    raise exception 'FAIL: a gypsum pack is approved, lacks its unreviewed list, or not four mistakes';
  end if;
  if (select checklist_template_id from trade_templates where trade = 'gypsum_plaster')
     = (select checklist_template_id from trade_templates where trade = 'gypsum_board') then
    raise exception 'FAIL: the two gypsum packs share one list';
  end if;
  raise notice 'OK: seven packs, the gypsum ones unreviewed';
end $$;

-- 2. The new items are in the templates, unreviewed, and their source says so (D15)
do $$ begin
  if (select jsonb_array_length(c.items) from checklist_templates c join trade_templates t on t.checklist_template_id = c.id
      where t.trade = 'plumbing') <> 14
     or (select jsonb_array_length(c.items) from checklist_templates c join trade_templates t on t.checklist_template_id = c.id
         where t.trade = 'electrical') < 8
     or (select jsonb_array_length(c.items) from checklist_templates c join trade_templates t on t.checklist_template_id = c.id
         where t.trade = 'flooring') < 6 then
    raise exception 'FAIL: the research items were not added to plumbing, electrical and floors';
  end if;
  if exists (select 1 from checklist_templates c join trade_templates t on t.checklist_template_id = c.id
             where t.trade in ('plumbing', 'electrical', 'flooring', 'gypsum_plaster', 'gypsum_board')
             and (c.status <> 'unreviewed' or c.source not like '%غير مراجَعة من مهندس%')) then
    raise exception 'FAIL: a changed list is approved or its source does not say unreviewed';
  end if;
  if not exists (select 1 from trade_templates where trade = 'flooring' and content -> 'mistakes' ? 'زيادة سماكة الكولة (اللاصق) عمّا يحدده المنتج، فتهبط البلاطة عند الجفاف') then
    raise exception 'FAIL: the adhesive mistake is missing from the floors pack';
  end if;
  if (select count(*) from checklist_templates c join trade_templates t on t.checklist_template_id = c.id,
             jsonb_array_elements(c.items) i where t.trade like 'gypsum%' and (i ->> 'requires_photo')::boolean) <> 2 then
    raise exception 'FAIL: each gypsum list should ask for one photo';
  end if;
  raise notice 'OK: the research items are in, marked unreviewed';
end $$;

-- 3. The owner reads but cannot change or approve them; applies gypsum board to a phase
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000056a1';
do $$
declare v_project uuid; v_list uuid;
begin
  v_project := create_first_project('مشروع الجبس', 'طرابلس', 'new', 200, 300000, 100000, 0, 10,
    '[{"position":1,"name":"العظم","status":"done"},
      {"position":2,"name":"التشطيب","status":"in_progress"}]'::jsonb, false);
  perform set_config('test.project56', v_project::text, false);
  perform set_config('test.ph56', (select id from phases where project_id = v_project and position = 2)::text, false);
  if (select count(*) from trade_templates where trade like 'gypsum%') <> 2 then raise exception 'FAIL: the owner does not read the gypsum packs'; end if;
  begin
    update checklist_templates set status = 'approved', reviewed_by = 'x', reviewed_on = current_date where kind = 'trade';
    raise exception 'LEAK: a user approved a trade list';
  exception when insufficient_privilege then null; end;
  begin
    update trade_templates set content = '{"mistakes": []}' where trade = 'gypsum_board';
    raise exception 'LEAK: a user changed a gypsum pack';
  exception when insufficient_privilege then null; end;
  v_list := apply_trade_pack(v_project, current_setting('test.ph56')::uuid, 'gypsum_board', '[]'::jsonb);
  if (select count(*) from checklist_items where checklist_id = v_list) <> 7
     or not exists (select 1 from checklists where id = v_list and kind = 'trade' and template_status = 'unreviewed') then
    raise exception 'FAIL: gypsum board did not apply as an unreviewed list of seven items';
  end if;
  raise notice 'OK: the owner applies gypsum board and changes no template';
end $$;

-- 4. A stranger reads none of the owner's gypsum list and applies nothing
set app.uid = '00000000-0000-0000-0000-0000000056a2';
do $$ begin
  if exists (select 1 from checklists where project_id = current_setting('test.project56')::uuid) then
    raise exception 'LEAK: a stranger reads the gypsum list';
  end if;
  begin
    perform apply_trade_pack(current_setting('test.project56')::uuid, current_setting('test.ph56')::uuid, 'gypsum_plaster', '[]'::jsonb);
    raise exception 'LEAK: a stranger applied a gypsum pack';
  exception when insufficient_privilege or foreign_key_violation then null; end;
  raise notice 'OK: a stranger can neither read nor apply';
end $$;
reset role;
