-- 0048: the project's design references (engineering review §5.4 «إعدادات كل مشروع»; owner's decisions of 1 Dec 2026, change register).
--
-- The review recommends that each project record: the code or specification used in the design, its version, the designing engineer,
-- the engineering office, the drawings reference and the date of the drawings' last revision. All typed by the owner from the
-- drawings; nothing is suggested. The code is free text: the review warns that no international code may be presented as Libya's
-- official code without checking.
--
-- 1. public.project_design_refs: one row per project (projects module). Its own table, not columns on projects, because members who
--    may not see money cannot read projects (0035) and these references are for every member (the engineer above all).
-- 2. RLS: every member reads; only the owner inserts and updates (owner's decision); nobody deletes through the API (the row goes
--    with its project). anon gets nothing.
-- 3. Who and when are stamped by the database; the project of a row never changes.

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.project_design_refs (
  project_id uuid primary key references public.projects(id) on delete cascade,
  design_code text check (design_code is null or char_length(btrim(design_code)) between 1 and 120),
  code_version text check (code_version is null or char_length(btrim(code_version)) between 1 and 40),
  design_engineer text check (design_engineer is null or char_length(btrim(design_engineer)) between 1 and 80),
  design_office text check (design_office is null or char_length(btrim(design_office)) between 1 and 120),
  drawings_ref text check (drawings_ref is null or char_length(btrim(drawings_ref)) between 1 and 120),
  drawings_revised_on date,
  updated_at timestamptz not null default now(),
  updated_by uuid not null default auth.uid()
);

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.project_design_refs enable row level security;
create policy read_project_design_refs on public.project_design_refs for select to authenticated
  using (private.is_member(project_id));
create policy insert_project_design_refs on public.project_design_refs for insert to authenticated
  with check (private.is_project_owner(project_id));
create policy update_project_design_refs on public.project_design_refs for update to authenticated
  using (private.is_project_owner(project_id)) with check (private.is_project_owner(project_id));
revoke all on public.project_design_refs from anon;
revoke delete, truncate on public.project_design_refs from authenticated;

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.project_design_refs_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.project_id <> old.project_id then
    raise exception 'the project of design references never changes' using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
revoke all on function private.project_design_refs_guard() from public;

create trigger project_design_refs_guard before insert or update on public.project_design_refs
  for each row execute function private.project_design_refs_guard();
