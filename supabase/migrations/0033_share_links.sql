-- 0033: the read-only share link for the engineer (3.11, FR-ID-04, UC-28; owner's decisions of 21 Nov 2026, change register).
--
-- The engineer has no account. The owner makes a link; whoever has it reads, never writes, what the owner chose to share, until
-- it expires or is revoked. NOTHING here uses the service-role key and NO table is opened to anon.
--
-- 1. shared_reports (0001: project_id, token_hash, expires_at, revoked, created_by; owner-only RLS) gets a label (so the owner can tell
--    the links apart), the scope (which sections the link shows) and revoked_at. Constraints: the token hash is a sha-256 hex; the scope
--    is one to four of phases, checklists, issues, concrete; the link lasts at most 31 days (the app offers 7, 14 or 30); revoked and
--    revoked_at agree.
-- 2. Guard (security invoker): the creator is the caller; a link is created active; only the label and the revocation can change (never
--    the project, the token hash, the scope, the expiry, the creator), a revocation is never undone (its time is the server's and cannot
--    be cleared), and nothing else touches that time.
-- 3. Audit: private.shared_reports_audit writes who made, revoked or deleted a link, WITHOUT the token hash (the generic audit trigger
--    would copy the whole row).
-- 4. How the visitor is recognized. The app sends the link's token in the request header x-share-token (PostgREST exposes the headers as
--    the setting request.headers). private.share_link() hashes that token (sha-256, in SQL: the token never sits in the database) and
--    finds the link if it is not revoked and not expired: the ONE place that decides. Four small functions (share_project, share_has,
--    share_scope, share_expiry) answer from it. They are SECURITY DEFINER in schema private (never in public: not an API endpoint, as
--    is_member and can_write, 0004). PostgreSQL checks the EXECUTE right of a function used by a view on the CALLER (not on the
--    view's owner), so anon is granted EXECUTE on exactly those four; share_link and the hashing helper stay internal.
-- 5. The views are the ONLY thing the visitor reads (anon: select on the views, nothing else). Each one lists chosen columns (never money,
--    contracts, the owner, identity numbers, storage paths or user ids) and is gated by its section of the link's scope. Without a valid
--    token every view is empty. security_barrier stops a visitor's own conditions from running before the gate. Safe-stop and readiness
--    checklists are left out (they hold costs and funding), as is every photo.
-- 6. No new public function, so nothing to revoke from anon there; the views are revoked from every role and granted to anon alone
--    (with EXECUTE on the four share functions, see 4).

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.shared_reports
  add column label text check (label is null or char_length(btrim(label)) between 1 and 60),
  add column scope text[] not null default '{}',
  add column revoked_at timestamptz,
  add constraint shared_reports_token_hash_format check (token_hash ~ '^[0-9a-f]{64}$'),
  add constraint shared_reports_scope_valid check (
    cardinality(scope) between 1 and 4 and scope <@ array['phases', 'checklists', 'issues', 'concrete']::text[]
  ),
  add constraint shared_reports_expiry_valid check (expires_at > created_at and expires_at <= created_at + interval '31 days'),
  add constraint shared_reports_revoked_agree check ((revoked and revoked_at is not null) or (not revoked and revoked_at is null));

alter table public.shared_reports alter column scope drop default;

create index shared_reports_project_idx on public.shared_reports (project_id, created_at);

-- 2. -------------------------------------------------------------------------------------------------------------
create function private.shared_reports_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.created_by is distinct from auth.uid() then
      raise exception 'a share link is made by the one who is signed in' using errcode = 'check_violation';
    end if;
    if new.revoked or new.revoked_at is not null then
      raise exception 'a share link is made active' using errcode = 'check_violation';
    end if;
  else
    if new.project_id is distinct from old.project_id
       or new.token_hash is distinct from old.token_hash
       or new.scope is distinct from old.scope
       or new.expires_at is distinct from old.expires_at
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'only the label and the revocation of a share link can change' using errcode = 'check_violation';
    end if;
    -- Revoking stamps the time; nothing else may touch it. So a revoked link cannot come back: clearing revoked_at is refused here, and
    -- revoked = false with the time kept is refused by shared_reports_revoked_agree.
    if new.revoked and not old.revoked then
      new.revoked_at := now();
    elsif new.revoked_at is distinct from old.revoked_at then
      raise exception 'the revocation time is the server''s' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.shared_reports_guard() from public;
create trigger shared_reports_guard before insert or update on public.shared_reports
  for each row execute function private.shared_reports_guard();

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.shared_reports_audit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- The project is being deleted (cascade): its audit rows go with it.
  if tg_op <> 'INSERT' and not exists (select 1 from public.projects p where p.id = old.project_id) then
    return null;
  end if;
  if tg_op = 'INSERT' then
    perform private.log_audit(new.project_id, 'shared_reports', 'created', jsonb_build_object(
      'row_id', new.id, 'label', new.label, 'scope', to_jsonb(new.scope), 'expires_at', new.expires_at
    ));
  elsif tg_op = 'UPDATE' then
    if new.revoked and not old.revoked then
      perform private.log_audit(new.project_id, 'shared_reports', 'revoked', jsonb_build_object('row_id', new.id, 'label', new.label));
    end if;
  else
    perform private.log_audit(old.project_id, 'shared_reports', 'deleted', jsonb_build_object(
      'row_id', old.id, 'label', old.label, 'scope', to_jsonb(old.scope)
    ));
  end if;
  return null;
end;
$$;

revoke all on function private.shared_reports_audit() from public;
create trigger shared_reports_audit after insert or update or delete on public.shared_reports
  for each row execute function private.shared_reports_audit();

-- 4. -------------------------------------------------------------------------------------------------------------
-- The hash of the token in the request header, or null (no header, not JSON, or too long to be a token).
create function private.share_token_hash()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_token text;
begin
  begin
    v_token := (nullif(current_setting('request.headers', true), '')::json) ->> 'x-share-token';
  exception when others then
    return null;
  end;
  -- No point hashing something absurdly long: the app's tokens are 43 characters.
  if v_token is null or char_length(v_token) > 128 then
    return null;
  end if;
  return encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
end;
$$;

-- The link the visitor presents, or null: no token, an unknown one, a revoked one, an expired one. The only place that decides.
create function private.share_link()
returns public.shared_reports
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from public.shared_reports r
   where r.token_hash = private.share_token_hash() and not r.revoked and r.expires_at > now();
$$;

-- What the views ask. Each answers only about the presented link (null / false without a valid one).
create function private.share_project()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$ select (private.share_link()).project_id; $$;

create function private.share_has(p_scope text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select coalesce(p_scope = any((private.share_link()).scope), false); $$;

create function private.share_scope()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$ select (private.share_link()).scope; $$;

create function private.share_expiry()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$ select (private.share_link()).expires_at; $$;

revoke all on function private.share_token_hash() from public;
revoke all on function private.share_link() from public;
revoke all on function private.share_project() from public;
revoke all on function private.share_has(text) from public;
revoke all on function private.share_scope() from public;
revoke all on function private.share_expiry() from public;

-- 5. -------------------------------------------------------------------------------------------------------------
-- The project's name, city and type, and what the link shows and until when. Never the budget, the owner or the dates of the project.
create view public.share_info_v with (security_barrier = true) as
  select p.name, p.city, p.project_type, private.share_scope() as scope, private.share_expiry() as expires_at
    from public.projects p
   where p.id = private.share_project();

create view public.share_phases_v with (security_barrier = true) as
  select ph.id, ph.position, ph.name, ph.status, ph.planned_start, ph.planned_end, ph.actual_start, ph.actual_end
    from public.phases ph
   where ph.project_id = private.share_project() and private.share_has('phases');

create view public.share_tasks_v with (security_barrier = true) as
  select t.phase_id, t.title, t.status, t.due_date
    from public.tasks t
   where t.project_id = private.share_project() and private.share_has('phases');

-- Technical checklists only: the readiness list and the stop plan hold funding and costs.
create view public.share_checklists_v with (security_barrier = true) as
  select c.id, c.phase_id, ph.name as phase_name, c.kind, c.title, c.status, c.template_status, c.created_at, c.completed_at
    from public.checklists c
    left join public.phases ph on ph.id = c.phase_id
   where c.project_id = private.share_project() and private.share_has('checklists')
     and c.kind in ('hold_point', 'concrete', 'closing', 'trade');

create view public.share_checklist_items_v with (security_barrier = true) as
  select i.id, i.checklist_id, i.position, i.text, i.result, i.note, i.responsible, i.recheck_on, i.checked_at, i.requires_photo
    from public.checklist_items i
    join public.checklists c on c.id = i.checklist_id
   where c.project_id = private.share_project() and private.share_has('checklists')
     and c.kind in ('hold_point', 'concrete', 'closing', 'trade');

create view public.share_issues_v with (security_barrier = true) as
  select s.id, s.phase_id, s.kind, s.severity, s.status, s.title, s.location, s.responsible, s.description, s.due_on,
         s.started_at, s.closed_at, s.created_at
    from public.issues s
   where s.project_id = private.share_project() and private.share_has('issues');

create view public.share_pours_v with (security_barrier = true) as
  select o.id, o.phase_id, o.poured_on, o.location, o.qty_m3, o.supplier, o.cube_samples, o.mix_ref, o.delivery_ref,
         o.curing_until, o.formwork_on, o.curing_done_at, o.formwork_done_at, o.note, o.created_at
    from public.concrete_pours o
   where o.project_id = private.share_project() and private.share_has('concrete');

-- 6. -------------------------------------------------------------------------------------------------------------
revoke all on public.share_info_v, public.share_phases_v, public.share_tasks_v, public.share_checklists_v,
              public.share_checklist_items_v, public.share_issues_v, public.share_pours_v from public;
do $$ begin
  -- Supabase grants every new object to its API roles by default: take that away, then give anon the views and nothing else.
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.share_info_v, public.share_phases_v, public.share_tasks_v, public.share_checklists_v,
                  public.share_checklist_items_v, public.share_issues_v, public.share_pours_v from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.share_info_v, public.share_phases_v, public.share_tasks_v, public.share_checklists_v,
                  public.share_checklist_items_v, public.share_issues_v, public.share_pours_v from anon;
    grant select on public.share_info_v, public.share_phases_v, public.share_tasks_v, public.share_checklists_v,
                    public.share_checklist_items_v, public.share_issues_v, public.share_pours_v to anon;
    -- A function a view calls is checked on the caller: these four only answer about the token the caller presents.
    grant execute on function private.share_project(), private.share_has(text), private.share_scope(), private.share_expiry() to anon;
  end if;
end $$;
