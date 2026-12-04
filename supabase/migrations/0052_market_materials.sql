-- 0052: market materials, their market prices, the review queue and its reviewers (FR-MAT-11, FR-MAT-12, FR-MAT-14; owner's
-- decisions D12 and D13, 3 Dec 2026; slice 2 of docs/forecast_plan.md; the owner's answers of 4 Dec 2026 in the change register).
--
-- Market prices are not any project's data: they are what published bulletins say. Like market_rates (0051) these tables are
-- GLOBAL (no project_id; global reference tables are allowed by the decision of 14 Nov 2026) and belong to the materials module.
--
-- 1. market_reviewers: who may review prices (plan q17: the owner and her teammate). Added BY HAND in the SQL editor, never
--    through the app (owner's answer, 4 Dec 2026):  insert into public.market_reviewers (user_id) values ('<the user''s id>');
--    A user reads only their own row, which is how the app knows whether to show the review screen.
-- 2. market_materials: the list a quantity line picks from (FR-MAT-11), each with the unit the market sells it by. Everybody
--    signed in reads it; only a reviewer adds to it; nobody changes or deletes one (lines and prices point at it).
--    The first eight, below, are the list the owner approved on 4 Dec 2026: names and units, no engineering numbers.
-- 3. market_price_suggestions: the review queue (plan q2, q3, q20). A reviewer types a bulletin's price with its link, date and
--    city (slice 4 adds the weekly agent as a second writer of suggestions, never of prices). Only reviewers see or touch it.
--    A suggestion is reviewed once: approved (as suggested or with the price corrected) or rejected, with who and when.
--    Its content never changes, and a reviewed one never changes again.
-- 4. market_material_prices: the approved prices (FR-MAT-12): everybody signed in reads them; NOBODY writes them through the API.
--    The only writer is the trigger that runs when a suggestion is approved, so no price exists without an approved suggestion,
--    its source link, its date, and who approved it.
-- 5. quantity_items.market_material_id: the market material a line was picked from (nullable: older and free-text lines stay
--    as they are and may be linked later). A foreign key inside the materials module (rule 4 of CLAUDE.md).
-- anon gets nothing from any of these. The screens are behind the 'forecast' flag (0051), like the rest of the forecast.
-- Nothing is computed here: which price a project sees (its city's, else the general one, plan q5) is the TypeScript domain's
-- (materials/domain/market.ts).

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.market_reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.market_reviewers enable row level security;
create policy read_own_reviewer_row on public.market_reviewers for select to authenticated using (user_id = auth.uid());

-- Security invoker: it reads the caller's own row, which the policy above lets them read.
create function private.is_market_reviewer()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$ select exists (select 1 from public.market_reviewers r where r.user_id = auth.uid()) $$;

revoke all on function private.is_market_reviewer() from public;

-- 2. -------------------------------------------------------------------------------------------------------------
create table public.market_materials (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 60),
  unit text not null check (char_length(btrim(unit)) between 1 and 20),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
-- One entry per name, whatever the spacing or Latin letter case (the domain compares names the same way).
create unique index market_materials_name_unique on public.market_materials (lower(regexp_replace(btrim(name), '\s+', ' ', 'g')));

alter table public.market_materials enable row level security;
create policy read_market_materials on public.market_materials for select to authenticated using (true);
create policy reviewers_add_market_materials on public.market_materials for insert to authenticated
  with check (private.is_market_reviewer() and created_by = auth.uid());

-- 3. -------------------------------------------------------------------------------------------------------------
create table public.market_price_suggestions (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.market_materials(id),
  -- LYD for one market unit of the material.
  price_lyd numeric(14,3) not null check (price_lyd > 0),
  -- null = a general price, for every city (plan q5).
  city text check (city is null or char_length(btrim(city)) between 2 and 40),
  observed_on date not null,
  source_url text not null check (source_url ~ '^https?://[^\s/]+\.[^\s]+' and char_length(source_url) <= 500),
  note text check (note is null or char_length(note) <= 200),
  -- Who typed it; null in slice 4 for the weekly agent.
  suggested_by uuid default auth.uid() references auth.users(id) on delete set null,
  suggested_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  -- The price approved: as suggested or corrected by the reviewer (FR-MAT-14).
  approved_price_lyd numeric(14,3) check (approved_price_lyd > 0),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  constraint market_suggestions_reviewed_when check ((status = 'pending') = (reviewed_at is null)),
  constraint market_suggestions_approved_price check ((status = 'approved') = (approved_price_lyd is not null))
);
create index market_price_suggestions_pending on public.market_price_suggestions (suggested_at) where status = 'pending';

create function private.market_suggestions_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- A new suggestion waits for review, whatever the caller sent.
    if new.observed_on > private.today_tripoli() then
      raise exception 'a bulletin''s date is today or before' using errcode = 'check_violation';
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
  if (new.material_id, new.price_lyd, new.city, new.observed_on, new.source_url, new.note, new.suggested_by, new.suggested_at)
     is distinct from
     (old.material_id, old.price_lyd, old.city, old.observed_on, old.source_url, old.note, old.suggested_by, old.suggested_at) then
    raise exception 'a suggestion''s content never changes; correct the price when approving' using errcode = 'check_violation';
  end if;
  new.approved_price_lyd := case when new.status = 'approved' then coalesce(new.approved_price_lyd, old.price_lyd) end;
  new.reviewed_by := auth.uid();
  new.reviewed_at := now();
  return new;
end;
$$;

create trigger market_suggestions_guard before insert or update on public.market_price_suggestions
  for each row execute function private.market_suggestions_guard();

alter table public.market_price_suggestions enable row level security;
create policy reviewers_read_suggestions on public.market_price_suggestions for select to authenticated
  using (private.is_market_reviewer());
create policy reviewers_add_suggestions on public.market_price_suggestions for insert to authenticated
  with check (private.is_market_reviewer());
create policy reviewers_review_suggestions on public.market_price_suggestions for update to authenticated
  using (private.is_market_reviewer()) with check (private.is_market_reviewer());

-- 4. -------------------------------------------------------------------------------------------------------------
create table public.market_material_prices (
  id uuid primary key default gen_random_uuid(),
  -- One price per approved suggestion.
  suggestion_id uuid not null unique references public.market_price_suggestions(id),
  material_id uuid not null references public.market_materials(id),
  price_lyd numeric(14,3) not null check (price_lyd > 0),
  city text,
  observed_on date not null,
  source_url text not null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz not null
);
create index market_material_prices_by_material on public.market_material_prices (material_id, observed_on desc);

alter table public.market_material_prices enable row level security;
create policy read_market_material_prices on public.market_material_prices for select to authenticated using (true);

-- The only writer of market_material_prices. Security definer because no user may insert into it; it is a trigger function in
-- schema private, so nobody can call it through the API (migration 0004).
create function private.market_price_from_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status = 'pending' then
    insert into public.market_material_prices (suggestion_id, material_id, price_lyd, city, observed_on, source_url, approved_by, approved_at)
    values (new.id, new.material_id, new.approved_price_lyd, nullif(btrim(new.city), ''), new.observed_on, new.source_url,
            new.reviewed_by, new.reviewed_at);
  end if;
  return null;
end;
$$;

revoke all on function private.market_price_from_approval() from public;

create trigger market_price_from_approval after update on public.market_price_suggestions
  for each row execute function private.market_price_from_approval();

-- 5. -------------------------------------------------------------------------------------------------------------
alter table public.quantity_items add column market_material_id uuid references public.market_materials(id);
create index quantity_items_market_material on public.quantity_items (market_material_id) where market_material_id is not null;

-- Grants -----------------------------------------------------------------------------------------------------------
revoke all on public.market_reviewers, public.market_materials, public.market_price_suggestions, public.market_material_prices from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.market_reviewers, public.market_materials, public.market_price_suggestions, public.market_material_prices from anon;
    revoke all on function private.is_market_reviewer() from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.market_reviewers, public.market_materials, public.market_price_suggestions, public.market_material_prices from authenticated;
    grant select on public.market_reviewers, public.market_materials, public.market_material_prices to authenticated;
    grant insert (name, unit) on public.market_materials to authenticated;
    grant select, insert (material_id, price_lyd, city, observed_on, source_url, note) on public.market_price_suggestions to authenticated;
    grant update (status, approved_price_lyd) on public.market_price_suggestions to authenticated;
    grant execute on function private.is_market_reviewer() to authenticated;
  end if;
end $$;

-- The first market materials (owner's approval of 4 Dec 2026). Names and the unit bulletins quote; no engineering numbers.
insert into public.market_materials (name, unit, created_by) values
  ('إسمنت عادي', 'طن', null),
  ('إسمنت مقاوم', 'طن', null),
  ('حديد تسليح', 'طن', null),
  ('رمل', 'متر مكعب', null),
  ('حصى (زلط)', 'متر مكعب', null),
  ('خرسانة جاهزة', 'متر مكعب', null),
  ('طوب إسمنتي 15 سم', 'قطعة', null),
  ('طوب إسمنتي 20 سم', 'قطعة', null);
