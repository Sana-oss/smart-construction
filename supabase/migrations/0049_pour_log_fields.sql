-- 0049: the pour record of the engineering review §5.2 (FR-QLT-04; owner's decisions of 1 Dec 2026, change register).
--
-- The review lists what each pour should record. Already stored since 0002/0030: the date, the element («عنصر الصب»), the source
-- (supplier), the quantity received, the delivery ticket, the mix reference, the cube samples, the notes and the curing and
-- formwork dates. Added here, all optional and typed by the owner:
--   - element_type: footing, column, beam, slab, or other (the review's four types; «other» for stairs, walls…);
--   - design_grade: the grade the DESIGN requires, as written in the drawings (no default: the review says the platform sets no
--     default grade and does not assume all columns or slabs share one);
--   - test_results: the results of the required tests, as the lab or the engineer gave them (text; they usually arrive days later,
--     so the pour page can update them);
--   - inspected_by / inspected_on: the engineer who inspected the reinforcement and the formwork, and the date the inspection
--     was approved.
-- The review's photos before, during and after the pour stay in the phase's photos (owner's decision): the form and the pour page
-- point there.
--
-- private.concrete_pours_guard (0030) is replaced to add one rule: an inspection date is not in the future. Everything else in it
-- is unchanged. No new function in public.

alter table public.concrete_pours
  add column element_type text check (element_type is null or element_type in ('footing', 'column', 'beam', 'slab', 'other')),
  add column design_grade text check (design_grade is null or char_length(btrim(design_grade)) between 1 and 40),
  add column test_results text check (test_results is null or char_length(btrim(test_results)) between 1 and 300),
  add column inspected_by text check (inspected_by is null or char_length(btrim(inspected_by)) between 2 and 80),
  add column inspected_on date;

create or replace function private.concrete_pours_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (new.project_id is distinct from old.project_id or new.created_at is distinct from old.created_at) then
    raise exception 'a pour never moves to another project' using errcode = 'check_violation';
  end if;
  if new.phase_id is not null and not exists (
    select 1 from public.phases ph where ph.id = new.phase_id and ph.project_id = new.project_id
  ) then
    raise exception 'the phase does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  if new.checklist_id is not null and not exists (
    select 1 from public.checklists c where c.id = new.checklist_id and c.project_id = new.project_id
  ) then
    raise exception 'the checklist does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  if (tg_op = 'INSERT' or new.poured_on is distinct from old.poured_on) and new.poured_on > private.today_tripoli() then
    raise exception 'a pour date cannot be in the future' using errcode = 'check_violation';
  end if;
  -- 0049: an inspection was approved on a past day.
  if new.inspected_on is not null and (tg_op = 'INSERT' or new.inspected_on is distinct from old.inspected_on)
     and new.inspected_on > private.today_tripoli() then
    raise exception 'an inspection date cannot be in the future' using errcode = 'check_violation';
  end if;

  -- «تمّ»: the client sends any value to mark it, null to unmark it; the moment is the database's.
  if tg_op = 'INSERT' then
    new.curing_done_at := null;
    new.formwork_done_at := null;
  else
    new.curing_done_at := case
      when new.curing_done_at is null then null
      when old.curing_done_at is not null then old.curing_done_at
      else now()
    end;
    new.formwork_done_at := case
      when new.formwork_done_at is null then null
      when old.formwork_done_at is not null then old.formwork_done_at
      else now()
    end;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.concrete_pours_guard() from public;
