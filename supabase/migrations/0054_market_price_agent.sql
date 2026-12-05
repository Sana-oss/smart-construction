-- 0054: the weekly price agent (FR-MAT-13; slice 4 of docs/forecast_plan.md; the owner approved the design on 5 Dec 2026).
--
-- A weekly job reads the price bulletins of the allowed public pages and puts what it reads in the review queue
-- (market_price_suggestions, 0052/0053). It never writes a price: a reviewer approves or rejects every suggestion, as for the ones
-- typed by hand (FR-MAT-12, FR-MAT-14), and only an approved price reaches the forecast (plan q20, the R7 exception).
--
-- The job connects as the market jobs' role market_writer (0051; the same login as the dollar's weekly job, so no new secret) and may
-- now do two more things, through functions in schema `market` (not exposed by the API):
--   market.agent_materials()  the names of the market list, to read bulletins against (it reads nothing else);
--   market.suggest_price(...) add ONE suggestion for a material named exactly as in the list, from a web page (a link is required),
--                             with no author (suggested_by stays null: «the agent»). The same material, price, day and link again adds
--                             nothing, so a retried run changes nothing. It returns whether a suggestion was added.
-- The review queue's own trigger still decides the rest: a new suggestion is pending, its date is today or before (0053).
-- market_writer still reads and writes no table directly and touches no project.

create function market.agent_materials()
returns table (name text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.name from public.market_materials m order by m.name;
$$;

create function market.suggest_price(
  p_material text,
  p_price_lyd numeric,
  p_observed_on date,
  p_city text,
  p_source_url text,
  p_note text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_material uuid;
begin
  select m.id into v_material from public.market_materials m where m.name = p_material;
  if v_material is null then
    return false;
  end if;
  if exists (
    select 1 from public.market_price_suggestions s
    where s.material_id = v_material and s.price_lyd = p_price_lyd and s.observed_on = p_observed_on
      and s.source_url = p_source_url and s.suggested_by is null
  ) then
    return false;
  end if;
  insert into public.market_price_suggestions (material_id, price_lyd, city, observed_on, source_kind, source_url, note)
  values (v_material, p_price_lyd, nullif(btrim(p_city), ''), p_observed_on, 'web', p_source_url, nullif(btrim(p_note), ''));
  return true;
end;
$$;

revoke all on function market.agent_materials() from public;
revoke all on function market.suggest_price(text, numeric, date, text, text, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function market.agent_materials() from anon;
    revoke all on function market.suggest_price(text, numeric, date, text, text, text) from anon;
  end if;
end $$;
grant execute on function market.agent_materials() to market_writer;
grant execute on function market.suggest_price(text, numeric, date, text, text, text) to market_writer;
