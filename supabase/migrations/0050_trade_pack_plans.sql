-- 0050: a trade pack's estimated budget and its contract (3.22 slice 2; design S29.2 «الميزانية التقديرية» and «ربط الحزمة بعقد
-- ودفعات»; owner's decisions of 1 Dec 2026, change register).
--
-- 1. public.trade_pack_plans (trades module): one row per project, phase and pack. The owner types an ESTIMATE of the pack's cost
--    (money, numeric(14,3), never a JS number) and may link one of the project's contracts. Owner's decision: an estimate only;
--    it is not a budget line and does not change the budget allocation or its alerts (finance is untouched).
--    The contract is a WEAK reference (plain uuid): contracts belong to the finance module (architecture rule 4); the app offers
--    only the project's own contracts and finance's RLS decides who sees them.
-- 2. RLS: it is money, so it is read by those who may see money (private.can_read_money) and written by those who may write money
--    (private.can_write_area(…, 'money'): the owner). anon gets nothing.
-- 3. The phase belongs to the project; the row never moves; who and when are stamped by the database.

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.trade_pack_plans (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  phase_id uuid not null references public.phases(id) on delete cascade,
  trade text not null references public.trade_templates(trade),
  budget_lyd numeric(14,3) check (budget_lyd is null or budget_lyd >= 0),
  contract_id uuid,                                  -- weak reference to finance's contracts
  updated_at timestamptz not null default now(),
  updated_by uuid not null default auth.uid(),
  constraint trade_pack_plans_one unique (project_id, phase_id, trade)
);
create index trade_pack_plans_project_idx on public.trade_pack_plans (project_id, phase_id);

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.trade_pack_plans enable row level security;
create policy read_trade_pack_plans on public.trade_pack_plans for select to authenticated
  using (private.can_read_money(project_id));
create policy insert_trade_pack_plans on public.trade_pack_plans for insert to authenticated
  with check (private.can_write_area(project_id, 'money'));
create policy update_trade_pack_plans on public.trade_pack_plans for update to authenticated
  using (private.can_write_area(project_id, 'money')) with check (private.can_write_area(project_id, 'money'));
revoke all on public.trade_pack_plans from anon;
revoke delete, truncate on public.trade_pack_plans from authenticated;

-- 3. -------------------------------------------------------------------------------------------------------------
create function private.trade_pack_plans_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (new.project_id <> old.project_id or new.phase_id <> old.phase_id or new.trade <> old.trade) then
    raise exception 'a pack plan never moves' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.phases ph where ph.id = new.phase_id and ph.project_id = new.project_id) then
    raise exception 'the phase does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
revoke all on function private.trade_pack_plans_guard() from public;

create trigger trade_pack_plans_guard before insert or update on public.trade_pack_plans
  for each row execute function private.trade_pack_plans_guard();
