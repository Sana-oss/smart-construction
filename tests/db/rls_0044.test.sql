-- Tests for 0044: the engineering review's content, all unreviewed (owner's decisions of 28 Nov 2026). Uses Owner One (...a1) from
-- rls_0006.test.sql and the stranger ...42a2 from rls_0042.test.sql.
reset role;

-- 1. Nothing is approved: every template unreviewed, every new knowledge entry a draft, each with the review as its source
do $$ begin
  if (select count(*) from phase_templates) <> 5
     or (select name from phase_templates where position = 1) <> 'التحضير والحفر والأساسات'
     or (select name from phase_templates where position = 4) <> 'العزل وأعمال التشطيب'
     or (select name from phase_templates where position = 5) <> 'الفحص النهائي والتسليم' then
    raise exception 'FAIL: the five phases of the review are not in place';
  end if;
  if exists (select 1 from phase_templates where status <> 'unreviewed')
     or exists (select 1 from checklist_templates where status <> 'unreviewed' or reviewed_by is not null) then
    raise exception 'FAIL: something was approved without a named engineer';
  end if;
  if (select count(*) from checklist_templates where kind = 'hold_point') <> 4 then
    raise exception 'FAIL: expected the general pre-pour list and three element lists';
  end if;
  -- 0056 (D15, 6 Dec 2026) adds the two gypsum lists from public sources that no engineer will approve; their source says so instead
  if exists (select 1 from checklist_templates where source not like '%بانتظار اعتماده الكتابي%' and source not like '%غير مراجَعة من مهندس (قرار D15%') then
    raise exception 'FAIL: a template does not say it waits for the engineer''s written approval';
  end if;
  if (select count(*) from kb_entries where status = 'draft' and source is not null) <> 50
     or exists (select 1 from kb_entries where status = 'approved') then
    raise exception 'FAIL: expected 50 draft entries and no approved one';
  end if;
  if exists (select p from generate_series(1, 5) p
             where (select count(*) from kb_entries where phase_position = p) <> 10) then
    raise exception 'FAIL: each phase should have 3 checks, 4 mistakes and 3 questions';
  end if;
  raise notice 'OK: the review is in, unreviewed and in draft';
end $$;

-- 2. The stop plan keeps «takes a cost» on the same four items; the handover's fifth item is still the «after» photos
do $$ begin
  if (select string_agg(e.ordinality::text, ',' order by e.ordinality) from checklist_templates t,
        jsonb_array_elements(t.items) with ordinality e where t.kind = 'safe_stop' and (e.value ->> 'takes_cost')::boolean) <> '2,3,4,5' then
    raise exception 'FAIL: the stop plan items that take a cost moved';
  end if;
  if (select items -> 4 ->> 'text' from checklist_templates where kind = 'closing') <> 'صور بعد التنفيذ من زوايا محددة' then
    raise exception 'FAIL: the handover photos item moved';
  end if;
  raise notice 'OK: the stop plan and handover keep their shape';
end $$;

-- 3. A signed-in user (even a stranger) reads the 50 sourced drafts since 0058 (D16: the assistant uses them, marked unreviewed)
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000042a2';
do $$ begin
  if (select count(*) from kb_entries where status = 'draft') <> 50 then raise exception 'FAIL: the 50 sourced drafts are not readable (0058)'; end if;
  raise notice 'OK: the sourced drafts are readable';
end $$;
reset role;

-- 4. The owner copies an element template: its items and photo rules come along, and the list is unreviewed
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare v_project uuid; v_phase uuid; v_id uuid;
begin
  select id into v_project from projects where owner_id = '00000000-0000-0000-0000-0000000000a1' order by created_at, id limit 1;
  select id into v_phase from phases where project_id = v_project and position = 2;
  v_id := create_checklist(v_project, v_phase, 'صب أعمدة الدور الأرضي 0044',
                           (select id from checklist_templates where kind = 'hold_point' and title = 'فحص ما قبل صب الأعمدة'));
  if (select count(*) from checklist_items where checklist_id = v_id) <> 6
     or (select count(*) from checklist_items where checklist_id = v_id and requires_photo) <> 5
     or (select text from checklist_items where checklist_id = v_id and position = 1) <> 'فحص عدد وأقطار الأسياخ الطولية'
     or (select template_status from checklists where id = v_id) <> 'unreviewed' then
    raise exception 'FAIL: the columns list was not copied as expected';
  end if;
  raise notice 'OK: an element list is copied with its photo rules, unreviewed';
end $$;
reset role;
