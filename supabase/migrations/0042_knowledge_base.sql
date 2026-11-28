-- 0042: the knowledge base, slice 1 of 3.6 (FR-KNW-01, FR-KNW-02, FR-KNW-05; UC-25, UC-30; docs/ai_scope.md; owner's decisions of
-- 28 Nov 2026, change register). Closes gaps 7 and 8 of the requirements specification §5 and open note 3 of the change register §7.
--
-- kb_entries exists since 0001 (GLOBAL reference data, no project_id: the stated exception of CLAUDE.md, like phase_templates)
-- and is empty. Its read policy let every signed-in user read DRAFTS too.
--
-- 1. kb_entries gets what the phase guide needs: the phase it explains (phase_position: the position in phase_templates, the
--    same number a project's phases are created with in 0006/0034; a WEAK reference, as phase_templates is the projects
--    module's table), its part (what to check / common mistakes / questions for the contractor), a title, an order, and its
--    source. An approved entry must name its source (ai_scope §6.2: every technical piece of information is attributed).
--    The content itself is typed by a named engineer later; nothing is seeded here (CLAUDE.md: engineering content is never
--    written from memory).
-- 2. Users read APPROVED entries only (anon reads nothing). No write policy and no write grants: entries are added and
--    approved by an admin with the database owner's rights (UC-30), never through the API.
-- 3. assistant_logs (FR-KNW-05; owner's decision of 28 Nov 2026: keep the text, protected by RLS): each question to the
--    assistant and its answer, the entries it cited, the provider and model that answered, the outcome. Written by the asker
--    only, for a project they are a member of (reading and asking is not writing project data, so is_member, not can_write);
--    each user reads only their own rows. Never updated or deleted through the API (a review record). Who and when are
--    stamped by the database. Used from 3.6 slice 2 (the chat); created now so the model and its RLS test land together.

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.kb_entries
  add column phase_position int check (phase_position is null or phase_position > 0),
  add column kind text not null check (kind in ('what_to_check', 'common_mistakes', 'ask_contractor')),
  add column title text not null check (char_length(btrim(title)) between 2 and 120),
  add column position int not null default 1 check (position > 0),
  add column source text check (source is null or char_length(btrim(source)) between 2 and 200),
  add column created_at timestamptz not null default now(),
  add constraint kb_entries_content_length check (char_length(btrim(content)) between 2 and 2000),
  add constraint kb_entries_approved_has_source check (status <> 'approved' or source is not null);

create index kb_entries_phase_idx on public.kb_entries (phase_position, kind, position) where status = 'approved';

-- 2. -------------------------------------------------------------------------------------------------------------
drop policy read_kb on public.kb_entries;
create policy read_kb on public.kb_entries for select to authenticated using (status = 'approved');
revoke insert, update, delete, truncate on public.kb_entries from anon, authenticated;
revoke select on public.kb_entries from anon;

-- 3. -------------------------------------------------------------------------------------------------------------
create table public.assistant_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  task text not null check (task in ('assistant')),
  question text not null check (char_length(btrim(question)) between 1 and 1000),
  answer text check (answer is null or char_length(answer) <= 6000),
  kb_entry_ids uuid[] not null default '{}',          -- weak references to kb_entries (the entries the answer cited)
  provider int check (provider is null or provider between 1 and 9),
  model text check (model is null or char_length(model) <= 200),
  outcome text not null check (outcome in ('answered', 'no_approved_info', 'refused', 'unavailable', 'limited')),
  created_at timestamptz not null default now()
);
create index assistant_logs_user_idx on public.assistant_logs (project_id, user_id, created_at desc);

alter table public.assistant_logs enable row level security;
create policy read_own_assistant_logs on public.assistant_logs for select to authenticated
  using (user_id = auth.uid() and private.is_member(project_id));
create policy insert_own_assistant_logs on public.assistant_logs for insert to authenticated
  with check (user_id = auth.uid() and private.is_member(project_id));
revoke update, delete, truncate on public.assistant_logs from anon, authenticated;
revoke all on public.assistant_logs from anon;

create function private.assistant_logs_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  new.created_at := now();
  return new;
end;
$$;
revoke all on function private.assistant_logs_guard() from public;

create trigger assistant_logs_guard before insert on public.assistant_logs
  for each row execute function private.assistant_logs_guard();
