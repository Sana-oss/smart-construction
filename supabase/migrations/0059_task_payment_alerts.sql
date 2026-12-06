-- 0059: daily email alerts for tasks and payments (3.21; FR-NTF-06, FR-NTF-07; owner's decision D18 of 6 Dec 2026, change register).
-- The settings rows «إشعارات المهام» and «إشعارات الدفعات» said «قريبًا» (22 Nov). The owner chose: by email (the weekly report's Gmail and
-- Vercel job, D17), a window of 3 days, unfinished tasks due in it or overdue, unpaid obligations due in it or overdue, controlled by the
-- project's OWNER, off by default.
--
-- 1. notification_settings (the notifications module's table) gets two switches, off by default; either one on needs the email.
-- 2. alert_log: one row per daily alert mail ('sent' or 'failed'), kept apart from notification_log so the weekly report's "already sent
--    today" rule (0037, 0055) is not touched. Only the owner reads it; only reporting.log_daily_alerts writes it.
-- 3. daily_alerts_v: for each active project with a switch on and an email, not yet alerted today (Africa/Tripoli), and with something to
--    say: the unfinished tasks due within 3 days or overdue (when task alerts are on) and the unpaid obligations due within 3 days or overdue
--    (when payment alerts are on), at most 20 of each, oldest due first, with their totals. Amounts are text inside the JSON, never numbers
--    (data rules). Runs as its owner, like weekly_report_v; reporting_reader alone reads it (R7).
-- 4. reporting.log_daily_alerts(project, status, error): the job's only write for the alerts, like reporting.log_weekly_report (0037).
--
-- The window (3 days) is the owner's choice, written once here (ALERT_DAYS in the code mirrors it for the mail text only).

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.notification_settings
  add column task_alerts boolean not null default false,
  add column payment_alerts boolean not null default false,
  add constraint notification_settings_email_when_alerts check (not (task_alerts or payment_alerts) or email is not null);

-- 2. -------------------------------------------------------------------------------------------------------------
create table public.alert_log (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sent_at timestamptz not null default now(),
  status text not null check (status in ('sent', 'failed')),
  error text check (error is null or char_length(error) <= 300),
  constraint alert_log_error_only_failed check (status = 'failed' or error is null)
);
create index on public.alert_log (project_id, sent_at desc);

alter table public.alert_log enable row level security;
create policy owner_reads_alert_log on public.alert_log for select using (private.is_project_owner(project_id));
-- (no write policy and no write grant: only reporting.log_daily_alerts writes the log)
revoke all on public.alert_log from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on public.alert_log from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.alert_log from authenticated;
    grant select on public.alert_log to authenticated;
  end if;
end $$;

-- 3. -------------------------------------------------------------------------------------------------------------
create view public.daily_alerts_v as
  with due as (
    select p.id as project_id,
           p.name as project_name,
           s.email,
           private.today_tripoli() as today,
           case when s.task_alerts then (
             select coalesce(jsonb_agg(jsonb_build_object('title', x.title, 'due', x.due_date::text, 'overdue', x.due_date < private.today_tripoli())
                                       order by x.due_date, x.title), '[]'::jsonb)
               from (select t.title, t.due_date from public.tasks t
                      where t.project_id = p.id and t.status <> 'done' and t.due_date is not null
                        and t.due_date <= private.today_tripoli() + 3
                      order by t.due_date, t.title limit 20) x)
           end as tasks,
           case when s.task_alerts then (
             select count(*) from public.tasks t
              where t.project_id = p.id and t.status <> 'done' and t.due_date is not null and t.due_date <= private.today_tripoli() + 3)
           end as tasks_count,
           case when s.payment_alerts then (
             select coalesce(jsonb_agg(jsonb_build_object('creditor', x.creditor, 'amount', x.amount_lyd::text, 'due', x.due_on::text,
                                                          'overdue', x.due_on < private.today_tripoli())
                                       order by x.due_on, x.creditor), '[]'::jsonb)
               from (select o.creditor, o.amount_lyd, o.due_on from public.obligations o
                      where o.project_id = p.id and not o.paid and o.due_on <= private.today_tripoli() + 3
                      order by o.due_on, o.creditor limit 20) x)
           end as payments,
           case when s.payment_alerts then (
             select count(*) from public.obligations o
              where o.project_id = p.id and not o.paid and o.due_on <= private.today_tripoli() + 3)
           end as payments_count,
           case when s.payment_alerts then (
             select coalesce(sum(o.amount_lyd), 0) from public.obligations o
              where o.project_id = p.id and not o.paid and o.due_on <= private.today_tripoli() + 3)::numeric(14, 3)
           end as payments_total_lyd
      from public.projects p
      join public.notification_settings s on s.project_id = p.id
     where p.status = 'active' and (s.task_alerts or s.payment_alerts) and s.email is not null
       and not exists (select 1 from public.alert_log l
                        where l.project_id = p.id and l.status = 'sent'
                          and (l.sent_at at time zone 'Africa/Tripoli')::date = private.today_tripoli())
  )
  select * from due where coalesce(tasks_count, 0) + coalesce(payments_count, 0) > 0;

revoke all on public.daily_alerts_v from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on public.daily_alerts_v from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on public.daily_alerts_v from authenticated; end if;
end $$;
grant select on public.daily_alerts_v to reporting_reader;

-- 4. -------------------------------------------------------------------------------------------------------------
create function reporting.log_daily_alerts(p_project_id uuid, p_status text, p_error text default null)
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
                  where s.project_id = p_project_id and (s.task_alerts or s.payment_alerts) and p.status = 'active') then
    raise exception 'no alerts are on for this project' using errcode = 'P0002';
  end if;
  insert into public.alert_log (project_id, status, error)
  values (p_project_id, p_status, case when p_status = 'failed' then left(coalesce(p_error, ''), 300) end);
end;
$$;

revoke all on function reporting.log_daily_alerts(uuid, text, text) from public;
grant execute on function reporting.log_daily_alerts(uuid, text, text) to reporting_reader;
