-- Tests for 0047: the mortar coefficients (FR-MAT-05). Uses Owner One (...a1) from rls_0006.test.sql. Same rules as 0023: signed-in
-- users read them, nobody outside a migration writes them, anonymous visitors see nothing, and they stay unreviewed.
reset role;

-- 1. Both rows exist, unreviewed, with a source, and the rebar row is untouched
set role authenticated;
set app.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  if (select count(*) from calc_coefficients
      where key in ('mortar_dry_volume_factor', 'cement_bulk_density_kg_m3') and status = 'unreviewed' and reviewed_by is null
        and char_length(source) > 10) <> 2 then
    raise exception 'FAIL: expected two unreviewed mortar coefficients with their sources';
  end if;
  if not exists (select 1 from calc_coefficients where key = 'rebar_kg_per_m_divisor') then raise exception 'FAIL: the rebar coefficient is gone'; end if;
  raise notice 'OK: the mortar coefficients are readable and unreviewed';
end $$;

-- 2. A signed-in user cannot change or approve them
do $$ begin
  update calc_coefficients set value = 2 where key = 'mortar_dry_volume_factor';
  raise exception 'LEAK: user changed a mortar coefficient';
exception when others then if sqlerrm like 'LEAK%' then raise; end if; raise notice 'OK: user cannot change a mortar coefficient'; end $$;
do $$ begin
  update calc_coefficients set status = 'approved', reviewed_by = 'me', reviewed_on = current_date where key = 'cement_bulk_density_kg_m3';
  raise exception 'LEAK: user approved a mortar coefficient';
exception when others then if sqlerrm like 'LEAK%' then raise; end if; raise notice 'OK: user cannot approve a mortar coefficient'; end $$;

-- 3. An anonymous visitor reads nothing
reset role;
set role anon;
set app.uid = '';
do $$ begin
  if exists (select 1 from calc_coefficients where key like 'mortar%' or key like 'cement%') then raise exception 'LEAK: anonymous visitor read a mortar coefficient'; end if;
  raise notice 'OK: anonymous visitor reads no mortar coefficient';
exception when insufficient_privilege then raise notice 'OK: anonymous visitor reads no mortar coefficient';
end $$;

-- 4. The key list grew by exactly these two (as the migration owner)
reset role;
do $$ begin
  insert into calc_coefficients (key, value, unit, source) values ('paint_coverage', 10, 'م²/لتر', 'x');
  raise exception 'FAIL: an unknown key was accepted';
exception when check_violation then raise notice 'OK: paint coverage is typed by the owner, never stored';
end $$;
