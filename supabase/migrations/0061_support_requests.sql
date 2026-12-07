-- 0061: «الدعم والتواصل», a message from the user to the team (FR-NTF-08; owner's decisions of 7 Dec 2026, change register).
--
-- The user writes a problem, a suggestion or a question inside the app. It is kept here and mailed to the team's support address
-- (SUPPORT_EMAIL, server environment only) through the weekly report's Gmail (D17). The team answers outside the app (phone or mail).
--
-- 1. public.support_requests (notifications module): one row per message, with the project the user had open (data rules: every table
--    has project_id) and the sender. The mail result is not stored: the row is the record, the mail only a notice.
-- 2. RLS: a user reads ONLY their own messages (not the other members', not the owner's); inserts only as themselves, in a project they
--    are a member of. Nobody updates or deletes through the API: the team reads them in the dashboard. anon gets nothing.
-- 3. The sender and the time are stamped by the database.

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('problem', 'suggestion', 'question')),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  created_at timestamptz not null default now()
);
create index support_requests_sender_idx on public.support_requests (sender_id, created_at desc);

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.support_requests enable row level security;
create policy read_own_support_requests on public.support_requests for select to authenticated
  using (sender_id = auth.uid());
create policy insert_own_support_requests on public.support_requests for insert to authenticated
  with check (sender_id = auth.uid() and private.is_member(project_id));
revoke all on public.support_requests from anon;
revoke update, delete, truncate on public.support_requests from authenticated;

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.support_requests_stamp()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.sender_id := auth.uid();
  new.created_at := now();
  return new;
end;
$$;
revoke all on function private.support_requests_stamp() from public;

create trigger support_requests_stamp before insert on public.support_requests
  for each row execute function private.support_requests_stamp();
