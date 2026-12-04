-- 0053: market prices after the owner's first use of the review screen (FR-MAT-11, FR-MAT-12, FR-MAT-14; owner's answers of
-- 4 Dec 2026, change register).
--
-- 1. Cement is sold by the قنطار, not the ton. Both cement entries of 0052 change their unit. Their prices so far were typed against
--    «طن», so they are not per قنطار: the owner chose to delete them (and their suggestions) and type them again.
-- 2. A price may be seen in the market itself, not on the web. A suggestion, and the price made from it, now says its source kind:
--    'web' (a bulletin, with its link, as before) or 'market' (the shop or place, typed by the reviewer, and no link). Still no price
--    without a source (FR-MAT-12). The review queue's content still never changes, and the approval trigger copies both fields.
-- 3. The city of a price is chosen from the project wizard's districts (projects/domain/libya-districts.ts), so it always matches a
--    project's city. That list is data kept in ONE place, so it is checked by the use case, not repeated here.

-- 1. -------------------------------------------------------------------------------------------------------------
delete from public.market_material_prices where material_id in
  (select id from public.market_materials where name in ('إسمنت عادي', 'إسمنت مقاوم') and unit = 'طن');
delete from public.market_price_suggestions where material_id in
  (select id from public.market_materials where name in ('إسمنت عادي', 'إسمنت مقاوم') and unit = 'طن');
update public.market_materials set unit = 'قنطار' where name in ('إسمنت عادي', 'إسمنت مقاوم') and unit = 'طن';

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.market_price_suggestions
  add column source_kind text not null default 'web' check (source_kind in ('web', 'market')),
  add column source_place text,
  alter column source_url drop not null,
  add constraint market_suggestions_source check (
    (source_kind = 'web' and source_url is not null and source_place is null)
    or (source_kind = 'market' and source_url is null and source_place is not null and char_length(btrim(source_place)) between 2 and 80)
  );

alter table public.market_material_prices
  add column source_kind text not null default 'web' check (source_kind in ('web', 'market')),
  add column source_place text,
  alter column source_url drop not null,
  add constraint market_prices_source check (
    (source_kind = 'web' and source_url is not null and source_place is null)
    or (source_kind = 'market' and source_url is null and source_place is not null)
  );

-- The queue's content never changes: now including where the price was seen.
create or replace function private.market_suggestions_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- A new suggestion waits for review, whatever the caller sent.
    if new.observed_on > private.today_tripoli() then
      raise exception 'a price''s date is today or before' using errcode = 'check_violation';
    end if;
    new.suggested_by := auth.uid();
    new.suggested_at := now();
    new.status := 'pending';
    new.approved_price_lyd := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
    return new;
  end if;
  -- UPDATE: a review, once, and nothing else.
  if old.status <> 'pending' then
    raise exception 'a reviewed suggestion never changes' using errcode = 'check_violation';
  end if;
  if new.status not in ('approved', 'rejected') then
    raise exception 'a review approves or rejects' using errcode = 'check_violation';
  end if;
  if (new.material_id, new.price_lyd, new.city, new.observed_on, new.source_kind, new.source_url, new.source_place, new.note,
      new.suggested_by, new.suggested_at)
     is distinct from
     (old.material_id, old.price_lyd, old.city, old.observed_on, old.source_kind, old.source_url, old.source_place, old.note,
      old.suggested_by, old.suggested_at) then
    raise exception 'a suggestion''s content never changes; correct the price when approving' using errcode = 'check_violation';
  end if;
  new.approved_price_lyd := case when new.status = 'approved' then coalesce(new.approved_price_lyd, old.price_lyd) end;
  new.reviewed_by := auth.uid();
  new.reviewed_at := now();
  return new;
end;
$$;

-- The only writer of market_material_prices (0052), now copying the source kind and place too.
create or replace function private.market_price_from_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status = 'pending' then
    insert into public.market_material_prices
      (suggestion_id, material_id, price_lyd, city, observed_on, source_kind, source_url, source_place, approved_by, approved_at)
    values (new.id, new.material_id, new.approved_price_lyd, nullif(btrim(new.city), ''), new.observed_on, new.source_kind,
            new.source_url, nullif(btrim(new.source_place), ''), new.reviewed_by, new.reviewed_at);
  end if;
  return null;
end;
$$;

revoke all on function private.market_price_from_approval() from public;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant insert (source_kind, source_place) on public.market_price_suggestions to authenticated;
  end if;
end $$;
