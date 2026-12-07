-- 0060: where the plot is, as a pin on an OpenStreetMap map (FR-PRJ-07; owner's decisions of 7 Dec 2026, change register).
--
-- The owner marks the plot on a map (or takes the phone's position while standing on it) so the engineer and the contractor can
-- find the site. The city list of the wizard stays as it is; this is an extra, optional record.
--
-- 1. public.project_site: one row per project (projects module). Its own table, not columns on projects, because members who may
--    not see money cannot read projects (0035) and the site is for every member (owner's decision: owner and members).
-- 2. RLS: every member reads; only the owner inserts, updates and deletes (deleting = removing the pin). anon gets nothing.
--    The coordinates reveal where the owner's house is: no view, share link (0033/0040) or weekly report (0037) reads this table.
-- 3. Who and when are stamped by the database; the project of a row never changes. The ranges here are only the world's; the
--    domain (projects/domain/site-location.ts) also refuses a point outside Libya.

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.project_site (
  project_id uuid primary key references public.projects(id) on delete cascade,
  latitude numeric(8, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  updated_at timestamptz not null default now(),
  updated_by uuid not null default auth.uid()
);

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.project_site enable row level security;
create policy read_project_site on public.project_site for select to authenticated
  using (private.is_member(project_id));
create policy insert_project_site on public.project_site for insert to authenticated
  with check (private.is_project_owner(project_id));
create policy update_project_site on public.project_site for update to authenticated
  using (private.is_project_owner(project_id)) with check (private.is_project_owner(project_id));
create policy delete_project_site on public.project_site for delete to authenticated
  using (private.is_project_owner(project_id));
revoke all on public.project_site from anon;
revoke truncate on public.project_site from authenticated;

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.project_site_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.project_id <> old.project_id then
    raise exception 'the project of a site never changes' using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
revoke all on function private.project_site_guard() from public;

create trigger project_site_guard before insert or update on public.project_site
  for each row execute function private.project_site_guard();
