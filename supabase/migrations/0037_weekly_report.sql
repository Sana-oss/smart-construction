-- 0037: the weekly report by email through n8n (3.21, FR-NTF-01..05, UC-27; owner's decisions of 22 Nov 2026, change register).
--
-- n8n is only a carrier (rules R5, R7): it reads ONE view as the role reporting_reader, sends the mail, and records the outcome through ONE
-- narrow function. Every number is computed here, in the database.
--
-- 1. The settings live in ONE place: notification_settings (the notifications module's table, 0001) gets the email the report goes to (the
--    owner signs in by phone, so there is no email elsewhere), constraints (a real day, an email when on, email only as the channel) and an
--    update time. The two old columns on projects (weekly_report_enabled, report_email, never used by the app) are moved here and dropped.
--    Only the project's OWNER reads or writes the settings and the log (they hold an email address; members do not need them).
-- 2. private.weekday_code(date): the day's code (sat..fri) used by the settings.
-- 3. weekly_report_v, rebuilt: for each active project whose report is on, has an email, is due TODAY (the owner's day, in Africa/Tripoli)
--    and was not yet sent today: the expenses of the last seven days (count and total), the phases waiting to be closed, the phases past their
--    planned end, the open defects, the materials over their allowance, the price quotes about to expire, and whether to remind the owner to
--    record expenses (none this week). A failed send is therefore tried again on n8n's next run the same day; a sent one is not repeated.
--    The view runs as its owner and reads the tables directly (never a security-invoker view, which would run with n8n's rights);
--    reporting_reader alone may read it, and is given EXECUTE on the functions the view calls (checked on the caller).
-- 4. reporting.log_weekly_report(project, status, error): the ONLY thing n8n may write (in its own schema `reporting`). It adds one row to notification_log ('sent' or
--    'failed', with a short error), for a project whose report is on. The exception to "n8n is read-only" (R7) is recorded in the register.

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.notification_settings
  add column email text,
  add column updated_at timestamptz not null default now(),
  add constraint notification_settings_weekday check (weekday in ('sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri')),
  add constraint notification_settings_email check (
    email is null or (char_length(email) <= 254 and email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
  ),
  add constraint notification_settings_email_when_on check (not enabled or email is not null),
  add constraint notification_settings_channel_email check (channel = 'email');

alter table public.notification_log
  add column error text check (error is null or char_length(error) <= 300),
  add constraint notification_log_error_only_failed check (status = 'failed' or error is null);

-- The old columns: a valid email and its switch move over; anything else is dropped with them.
insert into public.notification_settings (project_id, enabled, email)
select p.id, p.weekly_report_enabled, lower(btrim(p.report_email))
  from public.projects p
 where p.report_email is not null and lower(btrim(p.report_email)) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
on conflict (project_id) do update set enabled = excluded.enabled, email = excluded.email;

drop view public.weekly_report_v;
alter table public.projects drop column weekly_report_enabled, drop column report_email;

drop policy read_notification_settings on public.notification_settings;
drop policy write_notification_settings on public.notification_settings;
create policy owner_reads_report_settings on public.notification_settings for select using (private.is_project_owner(project_id));
create policy owner_writes_report_settings on public.notification_settings for all
  using (private.is_project_owner(project_id)) with check (private.is_project_owner(project_id));

drop policy read_notification_log on public.notification_log;
drop policy write_notification_log on public.notification_log;
create policy owner_reads_report_log on public.notification_log for select using (private.is_project_owner(project_id));
-- (no write policy: only reporting.log_weekly_report writes the log)

-- 2. -------------------------------------------------------------------------------------------------------------
create function private.weekday_code(d date) returns text language sql immutable set search_path = '' as $$
  select (array['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])[extract(isodow from d)::int];
$$;
revoke all on function private.weekday_code(date) from public;

-- 3. -------------------------------------------------------------------------------------------------------------
create view public.weekly_report_v as
  select p.id as project_id,
         p.name as project_name,
         s.email,
         s.weekday,
         private.today_tripoli() - 6 as week_from,
         private.today_tripoli() as week_to,
         (select count(*) from public.expenses e
           where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli()) as expenses_count,
         (select coalesce(sum(e.amount_lyd), 0) from public.expenses e
           where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli())::numeric(14, 3) as expenses_total_lyd,
         (select count(*) from public.phases ph where ph.project_id = p.id and ph.status = 'closing') as phases_closing,
         (select count(*) from public.phases ph
           where ph.project_id = p.id and ph.status <> 'done' and ph.planned_end < private.today_tripoli()) as phases_late,
         (select count(*) from public.issues i where i.project_id = p.id and i.status <> 'closed') as open_issues,
         -- The same rule as the views quantity_progress and expiring_quotes (0001/0007), written out: those two are security INVOKER, so
         -- inside this view they ran with reporting_reader's rights and failed on their tables as soon as a project was due (the old view
         -- of 0007 had this fault; its test only ever read an empty view).
         (select count(*) from public.quantity_items q
           where q.project_id = p.id
             and (select coalesce(sum(pu.qty), 0) from public.purchases pu where pu.quantity_item_id = q.id) > q.planned_qty * (1 + q.waste_pct / 100)) as materials_over,
         (select count(*) from public.price_records pr
           where pr.project_id = p.id and pr.is_quote
             and pr.quote_expires_on between private.today_tripoli() and private.today_tripoli() + 7) as quotes_expiring,
         not exists (select 1 from public.expenses e
                      where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli()) as needs_reminder
    from public.projects p
    join public.notification_settings s on s.project_id = p.id
   where p.status = 'active' and s.enabled and s.email is not null
     and s.weekday = private.weekday_code(private.today_tripoli())
     and not exists (select 1 from public.notification_log l
                      where l.project_id = p.id and l.status = 'sent'
                        and (l.sent_at at time zone 'Africa/Tripoli')::date = private.today_tripoli());

revoke all on public.weekly_report_v from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on public.weekly_report_v from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on public.weekly_report_v from authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'reporting_reader') then create role reporting_reader nologin; end if;
end $$;
grant select on public.weekly_report_v to reporting_reader;
grant execute on function private.today_tripoli(), private.weekday_code(date) to reporting_reader;

-- 4. -------------------------------------------------------------------------------------------------------------
-- In a schema of its own, so n8n's role gets USAGE on this schema alone (on private it could reach every helper that PUBLIC may execute).
-- Not an API endpoint: Supabase exposes only the public schema.
create schema reporting;
revoke all on schema reporting from public;
grant usage on schema reporting to reporting_reader;

create function reporting.log_weekly_report(p_project_id uuid, p_status text, p_error text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status is null or p_status not in ('sent', 'failed') then
    raise exception 'the status is sent or failed' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.notification_settings s join public.projects p on p.id = s.project_id
                  where s.project_id = p_project_id and s.enabled and p.status = 'active') then
    raise exception 'no weekly report is on for this project' using errcode = 'P0002';
  end if;
  insert into public.notification_log (project_id, status, error)
  values (p_project_id, p_status, case when p_status = 'failed' then left(coalesce(p_error, ''), 300) end);
end;
$$;

revoke all on function reporting.log_weekly_report(uuid, text, text) from public;
grant execute on function reporting.log_weekly_report(uuid, text, text) to reporting_reader;
