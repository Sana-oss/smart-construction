-- Tests for 0041: the share link's money totals hand over the money spent before the app, so the page can add it as the dashboard does.
-- Uses the links and data of rls_0040.test.sql (Owner One's first project).
reset role;
update projects set spent_before_lyd = 20000 where id = current_setting('test.project')::uuid;
select set_config('test.recorded', (select coalesce(sum(amount_lyd), 0)::text from expenses where project_id = current_setting('test.project')::uuid), false);

set role anon;
select set_config('request.headers', '{"x-share-token":"t40-month-0123456789-0123456789-0123456"}', false);
do $$
declare m record;
begin
  select * into m from share_money_v;
  if m.spent_before_lyd <> 20000 then raise exception 'FAIL: the money spent before the app is not handed over: %', m.spent_before_lyd; end if;
  if m.spent_lyd <> current_setting('test.recorded')::numeric then raise exception 'FAIL: spent_lyd must stay the recorded expenses only (the domain adds the two)'; end if;
  raise notice 'OK: the money view hands over spent_before_lyd beside the recorded expenses';
end $$;
select set_config('request.headers', '{"x-share-token":"t40-phases-0123456789-0123456789-012345"}', false);
do $$ begin
  if exists (select 1 from share_money_v) then raise exception 'LEAK: money for a link without the section'; end if;
  raise notice 'OK: still gated by the section';
end $$;
select set_config('request.headers', '', false);
reset role;
do $$ begin
  if (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = 'share_money_v')
     <> 'budget_lyd,spent_lyd,spent_in_period_lyd,spent_before_lyd' then
    raise exception 'FAIL: share_money_v has other columns';
  end if;
  if has_table_privilege('authenticated', 'public.share_money_v', 'select') or not has_table_privilege('anon', 'public.share_money_v', 'select') then
    raise exception 'FAIL: the grants of the replaced view changed';
  end if;
  raise notice 'OK: columns and grants';
end $$;
