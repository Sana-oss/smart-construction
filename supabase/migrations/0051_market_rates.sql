-- 0051: market exchange rates fetched from outside the app (FR-FIN-14; owner's decision D12, 3 Dec 2026), the first data of the
-- forecast (D13, FR-DEC-06). Slice 1 of docs/forecast_plan.md.
--
-- 1. market_rates: a GLOBAL table, like kb_entries (no project_id: the dollar's price is the same for every project; global reference
--    tables are allowed by the decision of 14 Nov 2026). One row per currency, kind of rate and calendar day, with where it came from.
--    Signed-in users read it; anon reads nothing; NOBODY writes it through the API (no write policy and no write grants).
--    It is not project money (D11): it is a public market price, so every signed-in user may read it.
-- 2. The weekly job (a Vercel Cron route; owner's choice of 3 Dec 2026, plan q13: NOT the service role) writes through a role of its
--    own, market_writer, which may do ONE thing: call market.record_rate. Like reporting_reader in 0037, it is NOLOGIN; the login the
--    job uses (rakeeza_market_job) is created by hand with its password, outside the repository (R8), and made a member:
--      create role rakeeza_market_job login password '...'; grant market_writer to rakeeza_market_job;
--    record_rate lives in schema `market` (not exposed by the API, unlike public), checks its input, and is idempotent: the same
--    currency, kind and day again updates the row instead of adding one, so a retried run changes nothing.
-- 3. Feature flag 'forecast' (R6), on. With it off the app neither fetches nor shows any forecast. The job reads this one flag (and
--    no other row of feature_flags) through its own policy, because the users' policy needs a signed-in user (0001).
--
-- The stored history from Fulus is NOT in this migration or anywhere in the repository: their terms (3.1(h)) forbid redistributing
-- it. It is loaded into the database by calling record_rate, from the file kept outside the repository.

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.market_rates (
  id uuid primary key default gen_random_uuid(),
  -- The same four foreign currencies the app already knows (0020, finance/domain/currency.ts).
  currency text not null check (currency in ('USD', 'EUR', 'TRY', 'CNY')),
  -- 'parallel' = the cash market rate; 'official' = the Central Bank of Libya's rate.
  rate_type text not null check (rate_type in ('parallel', 'official')),
  observed_on date not null,
  -- LYD for one unit, the day's latest reading; the same precision as exchange_rates.lyd_per_unit (0001).
  lyd_per_unit numeric(12,4) not null check (lyd_per_unit > 0),
  -- The day's lowest and highest readings and how many there were, when the source gives several.
  low numeric(12,4) check (low > 0),
  high numeric(12,4) check (high > 0),
  readings integer check (readings > 0),
  source text not null check (length(btrim(source)) between 1 and 200),
  fetched_at timestamptz not null default now(),
  constraint market_rates_one_per_day unique (currency, rate_type, observed_on),
  constraint market_rates_low_le_high check (low is null or high is null or low <= high)
);

alter table public.market_rates enable row level security;
create policy read_market_rates on public.market_rates for select to authenticated using (true);

revoke all on public.market_rates from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on public.market_rates from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke insert, update, delete, truncate on public.market_rates from authenticated;
    grant select on public.market_rates to authenticated;
  end if;
end $$;

-- 2. -------------------------------------------------------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'market_writer') then create role market_writer nologin; end if;
end $$;

create schema market;
revoke all on schema market from public;
grant usage on schema market to market_writer;

create function market.record_rate(
  p_currency text,
  p_rate_type text,
  p_observed_on date,
  p_lyd_per_unit numeric,
  p_source text,
  p_low numeric default null,
  p_high numeric default null,
  p_readings integer default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A rate somebody observed: never in the future (the calendar of Tripoli).
  if p_observed_on is null or p_observed_on > private.today_tripoli() then
    raise exception 'the day of a rate is today or before' using errcode = 'check_violation';
  end if;
  -- The table's own checks refuse an unknown currency or kind, a rate of zero or below, low above high, and an empty source.
  insert into public.market_rates (currency, rate_type, observed_on, lyd_per_unit, low, high, readings, source)
  values (p_currency, p_rate_type, p_observed_on, p_lyd_per_unit, p_low, p_high, p_readings, btrim(p_source))
  on conflict (currency, rate_type, observed_on) do update
    set lyd_per_unit = excluded.lyd_per_unit, low = excluded.low, high = excluded.high, readings = excluded.readings,
        source = excluded.source, fetched_at = now();
end;
$$;

revoke all on function market.record_rate(text, text, date, numeric, text, numeric, numeric, integer) from public;
grant execute on function market.record_rate(text, text, date, numeric, text, numeric, numeric, integer) to market_writer;

-- 3. -------------------------------------------------------------------------------------------------------------
insert into public.feature_flags (module, enabled) values ('forecast', true)
on conflict (module) do nothing;

grant select on public.feature_flags to market_writer;
create policy market_writer_reads_forecast_flag on public.feature_flags for select to market_writer using (module = 'forecast');
