-- 0038: the stock count «جرد المتبقي» (3.23 slice 1; FR-MAT-07; UC-21; design S25.1; owner's decisions of 22 Nov 2026,
-- change register §38).
--
-- stock_counts exists since 0001 (materials' table; RLS: members read, writers write) and is empty.
-- Decisions: a count can be recorded at any time and every count is kept (history; the newest is the line's count), with an
-- optional link to a phase. The owner and the ENGINEER record counts; the contractor does not.
--
-- 1. private.can_write_area: the engineer also writes the area 'stock'. Same body as 0035 plus that one word; the TypeScript
--    mirror is identity/domain/member-role.ts.
-- 2. stock_counts gets who counted (counted_by) and an idempotency index on client_op_id (offline-ready, like purchases).
--    private.stock_counts_guard: the line and the phase belong to this project; on insert the time is now() and the counter
--    is the caller (nobody back-dates a count or signs it for someone else); a count never changes (history): to correct one,
--    delete it and count again.
-- 3. Policies: read stays is_member (a remaining quantity is not money). Insert: who may write 'stock'. Delete: the owner
--    (and the old 'editor') any count; the engineer only his own. No update policy.
-- 4. public.record_stock_count: the count and its stock.counted event in ONE transaction (architecture §6), idempotent on
--    client_op_id like record_purchase. Nothing is computed here: consumed = purchased − remaining and the comparison with
--    the allowed quantity are the TypeScript domain's (materials/domain/stock-count.ts). An engineer may not read
--    purchases (money, 0035), so this function could not compute them for him anyway.
-- 5. Audit: every deletion of a count, with the old values (private.cashflow_audit, 0017/0035).

-- 1. -------------------------------------------------------------------------------------------------------------
create or replace function private.can_write_area(pid uuid, area text) returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from projects p where p.id = pid and p.owner_id = auth.uid())
      or exists (select 1 from project_members m where m.project_id = pid and m.user_id = auth.uid() and (
           m.role = 'editor'
        or (m.role = 'engineer' and area in ('checklists', 'issues', 'concrete', 'photos', 'documents', 'tasks', 'stock'))
        or (m.role = 'contractor' and area in ('tasks', 'issues', 'photos'))));
$$;

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.stock_counts
  add column counted_by uuid default auth.uid();

create unique index stock_counts_client_op_unique on public.stock_counts (project_id, client_op_id) where client_op_id is not null;
create index stock_counts_item_idx on public.stock_counts (quantity_item_id, counted_at desc);

create function private.stock_counts_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'a stock count never changes: delete it and count again' using errcode = 'check_violation';
  end if;
  if not exists (
    select 1 from public.quantity_items q where q.id = new.quantity_item_id and q.project_id = new.project_id
  ) then
    raise exception 'the quantity line does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  if new.phase_id is not null and not exists (
    select 1 from public.phases ph where ph.id = new.phase_id and ph.project_id = new.project_id
  ) then
    raise exception 'the phase does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  new.counted_at := now();
  new.counted_by := auth.uid();
  return new;
end;
$$;
revoke all on function private.stock_counts_guard() from public;

create trigger stock_counts_guard before insert or update on public.stock_counts
  for each row execute function private.stock_counts_guard();

-- 3. -------------------------------------------------------------------------------------------------------------
drop policy write_stock_counts on public.stock_counts;
create policy insert_stock_counts on public.stock_counts for insert
  with check (private.can_write_area(project_id, 'stock'));
create policy delete_stock_counts on public.stock_counts for delete
  using (private.can_write_area(project_id, 'money')
         or (private.can_write_area(project_id, 'stock') and counted_by = auth.uid()));

-- 4. -------------------------------------------------------------------------------------------------------------
create function public.record_stock_count(
  p_project_id uuid,
  p_quantity_item_id uuid,
  p_remaining_qty numeric,
  p_client_op_id uuid,
  p_phase_id uuid default null
)
returns table (stock_count_id uuid, created boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_item public.quantity_items%rowtype;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_client_op_id is null then
    raise exception 'client_op_id is required' using errcode = 'check_violation';
  end if;

  -- RLS applies (security invoker): a line of a project the caller cannot see is not found.
  select * into v_item from public.quantity_items q where q.id = p_quantity_item_id and q.project_id = p_project_id;
  if not found then
    raise exception 'the quantity line does not belong to this project' using errcode = 'foreign_key_violation';
  end if;

  -- remaining_qty >= 0 is the table's check (0001). The insert policy decides who may count.
  insert into public.stock_counts (project_id, quantity_item_id, phase_id, remaining_qty, client_op_id)
  values (p_project_id, p_quantity_item_id, p_phase_id, p_remaining_qty, p_client_op_id)
  on conflict (project_id, client_op_id) where client_op_id is not null do nothing
  returning id into v_id;

  if v_id is null then
    -- The same request was already stored: give back the original count and emit nothing.
    select s.id into v_id from public.stock_counts s where s.project_id = p_project_id and s.client_op_id = p_client_op_id;
    return query select v_id, false;
    return;
  end if;

  -- Same transaction as the insert. Numbers travel as text, so no consumer reads them as floats.
  perform private.emit_event(p_project_id, 'stock.counted', jsonb_build_object(
    'stock_count_id', v_id,
    'quantity_item_id', v_item.id,
    'material', v_item.material,
    'unit', v_item.unit,
    'phase_id', p_phase_id,
    'remaining_qty', p_remaining_qty::text
  ));

  return query select v_id, true;
end;
$$;

revoke all on function public.record_stock_count(uuid, uuid, numeric, uuid, uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.record_stock_count(uuid, uuid, numeric, uuid, uuid) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.record_stock_count(uuid, uuid, numeric, uuid, uuid) to authenticated;
  end if;
end $$;

-- 5. -------------------------------------------------------------------------------------------------------------
create trigger stock_counts_audit after delete on public.stock_counts
  for each row execute function private.cashflow_audit();
