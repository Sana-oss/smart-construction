-- 0053: market materials and prices as the Libyan market writes them (FR-MAT-11, FR-MAT-12, FR-MAT-14; the owner's corrections
-- and answers of 4 Dec 2026, change register; the terms and their sources: docs/libya_market_terms.md).
--
-- 1. The 0052 list was not how the market sells: steel is priced by the قنطار, not the ton; cement by its company or country; no
--    bulletin says «رمل» or «حصى» but قزة, شرشور and قرانيليا, by the غرفة. The owner approved a new list of 48 products, each one as
--    the bulletins write it (name, size, maker) with the unit the bulletins give. The eight old entries go, with their only price
--    (85 LYD, typed against «طن») and its suggestion, as the owner asked. A quantity line linked to an old entry is unlinked first
--    (the line itself stays as it is). The unit is kept as the source writes it: no conversion between units (q6: the engineer).
-- 2. A price may be seen in the market itself, not on the web. A suggestion, and the price made from it, now says its source kind:
--    'web' (a bulletin, with its link, as before) or 'market' (the shop or place, typed by the reviewer, and no link). Still no price
--    without a source (FR-MAT-12).
-- 3. A price says its basis when the source does: 'at_supplier' («في مكانه»), 'loaded' («راكب ع السيارة») or 'delivered'
--    («شامل النقل»); null when not stated. Two prices of one product on different bases are not the same price.
-- 4. The city of a price is chosen from the project wizard's districts (projects/domain/libya-districts.ts), so it always matches a
--    project's city. That list is data kept in ONE place, so it is checked by the use case, not repeated here.
-- The review queue's content still never changes, and the approval trigger copies the new fields.

-- 1. The old list goes (seeded rows only: created_by is null) -------------------------------------------------------
update public.quantity_items set market_material_id = null where market_material_id in
  (select id from public.market_materials where created_by is null and name in
    ('إسمنت عادي', 'إسمنت مقاوم', 'حديد تسليح', 'رمل', 'حصى (زلط)', 'خرسانة جاهزة', 'طوب إسمنتي 15 سم', 'طوب إسمنتي 20 سم'));
delete from public.market_material_prices where material_id in
  (select id from public.market_materials where created_by is null and name in
    ('إسمنت عادي', 'إسمنت مقاوم', 'حديد تسليح', 'رمل', 'حصى (زلط)', 'خرسانة جاهزة', 'طوب إسمنتي 15 سم', 'طوب إسمنتي 20 سم'));
delete from public.market_price_suggestions where material_id in
  (select id from public.market_materials where created_by is null and name in
    ('إسمنت عادي', 'إسمنت مقاوم', 'حديد تسليح', 'رمل', 'حصى (زلط)', 'خرسانة جاهزة', 'طوب إسمنتي 15 سم', 'طوب إسمنتي 20 سم'));
delete from public.market_materials where created_by is null and name in
  ('إسمنت عادي', 'إسمنت مقاوم', 'حديد تسليح', 'رمل', 'حصى (زلط)', 'خرسانة جاهزة', 'طوب إسمنتي 15 سم', 'طوب إسمنتي 20 سم');

-- The new list, as the owner approved it (4 Dec 2026). Names and units as the bulletins write them; no prices (those come
-- through the review queue). «on conflict do nothing»: a reviewer may already have added one of these by hand.
insert into public.market_materials (name, unit, created_by) values
  -- Steel (حديد), by the قنطار
  ('حديد 5.5 تركي', 'قنطار', null),
  ('حديد 6 مصراتة', 'قنطار', null),
  ('حديد 7 جزائري', 'قنطار', null),
  ('حديد 8 مصراتة', 'قنطار', null),
  ('حديد 8 تركي', 'قنطار', null),
  ('حديد 12 مصراتة', 'قنطار', null),
  ('حديد 14 مصراتة', 'قنطار', null),
  ('حديد 16 مصراتة', 'قنطار', null),
  ('حديد 12 زليتن', 'قنطار', null),
  ('حديد 14 زليتن', 'قنطار', null),
  ('حديد 16 زليتن', 'قنطار', null),
  ('حديد 12 بنغازي', 'قنطار', null),
  ('حديد 14 بنغازي', 'قنطار', null),
  -- Cement (إسمنت), by the قنطار; white cement by the bag
  ('إسمنت مصري مكيس', 'قنطار', null),
  ('إسمنت العربية مكيس', 'قنطار', null),
  ('إسمنت تونسي قابس', 'قنطار', null),
  ('إسمنت جيكا جزائري', 'قنطار', null),
  ('إسمنت الاتحاد', 'قنطار', null),
  ('إسمنت المرقب', 'قنطار', null),
  ('إسمنت سوق الخميس', 'قنطار', null),
  ('إسمنت أبيض تونسي', 'كيس', null),
  -- Aggregates and fill, by the غرفة (the owner chose the room only, not the طانطا)
  ('قزة زليتن', 'غرفة', null),
  ('قزة السايح', 'غرفة', null),
  ('قزة الغربية', 'غرفة', null),
  ('قرانيليا بني', 'غرفة', null),
  ('قرانيليا كحلة', 'غرفة', null),
  ('قرانيليا بيضاء', 'غرفة', null),
  ('شرشور الهيرة رقم 1', 'غرفة', null),
  ('شرشور العزيزية رقم 1', 'غرفة', null),
  ('شرشور العزيزية رقم 1.5', 'غرفة', null),
  ('تراب أحمر للردم', 'غرفة', null),
  -- Blocks, by the piece
  ('بومشي 10 عادي', 'قطعة', null),
  ('بومشي 15 عادي', 'قطعة', null),
  ('بومشي 20 عادي', 'قطعة', null),
  ('بومشي 20 آلي حراري', 'قطعة', null),
  ('هوردي سقف 16 عادي', 'قطعة', null),
  ('هوردي سقف 16 خلية', 'قطعة', null),
  ('هوردي سقف 20 عادي', 'قطعة', null),
  ('هوردي سقف 20 خلية', 'قطعة', null),
  ('ياجور حوائط 20 عادي', 'قطعة', null),
  ('ياجور حوائط 20 خلية', 'قطعة', null),
  -- Ready-mixed concrete by the pump, by the cubic metre and its grade
  ('خرسانة جاهزة بالمضخة C20', 'متر مكعب', null),
  ('خرسانة جاهزة بالمضخة C25', 'متر مكعب', null),
  ('خرسانة جاهزة بالمضخة C30', 'متر مكعب', null),
  ('خرسانة جاهزة بالمضخة C35', 'متر مكعب', null),
  ('خرسانة جاهزة بالمضخة C40', 'متر مكعب', null),
  -- Other
  ('تل ربط', 'لفة', null),
  ('مسمار رقم 6', 'باكو', null)
on conflict do nothing;

-- 2 and 3. Source kind and place; price basis ------------------------------------------------------------------------
alter table public.market_price_suggestions
  add column source_kind text not null default 'web' check (source_kind in ('web', 'market')),
  add column source_place text,
  add column price_basis text check (price_basis in ('at_supplier', 'loaded', 'delivered')),
  alter column source_url drop not null,
  add constraint market_suggestions_source check (
    (source_kind = 'web' and source_url is not null and source_place is null)
    or (source_kind = 'market' and source_url is null and source_place is not null and char_length(btrim(source_place)) between 2 and 80)
  );

alter table public.market_material_prices
  add column source_kind text not null default 'web' check (source_kind in ('web', 'market')),
  add column source_place text,
  add column price_basis text check (price_basis in ('at_supplier', 'loaded', 'delivered')),
  alter column source_url drop not null,
  add constraint market_prices_source check (
    (source_kind = 'web' and source_url is not null and source_place is null)
    or (source_kind = 'market' and source_url is null and source_place is not null)
  );

-- The queue's content never changes: now including where the price was seen and on what basis.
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
  if (new.material_id, new.price_lyd, new.city, new.observed_on, new.source_kind, new.source_url, new.source_place, new.price_basis,
      new.note, new.suggested_by, new.suggested_at)
     is distinct from
     (old.material_id, old.price_lyd, old.city, old.observed_on, old.source_kind, old.source_url, old.source_place, old.price_basis,
      old.note, old.suggested_by, old.suggested_at) then
    raise exception 'a suggestion''s content never changes; correct the price when approving' using errcode = 'check_violation';
  end if;
  new.approved_price_lyd := case when new.status = 'approved' then coalesce(new.approved_price_lyd, old.price_lyd) end;
  new.reviewed_by := auth.uid();
  new.reviewed_at := now();
  return new;
end;
$$;

-- The only writer of market_material_prices (0052), now copying the source kind, place and price basis too.
create or replace function private.market_price_from_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status = 'pending' then
    insert into public.market_material_prices
      (suggestion_id, material_id, price_lyd, city, observed_on, source_kind, source_url, source_place, price_basis,
       approved_by, approved_at)
    values (new.id, new.material_id, new.approved_price_lyd, nullif(btrim(new.city), ''), new.observed_on, new.source_kind,
            new.source_url, nullif(btrim(new.source_place), ''), new.price_basis, new.reviewed_by, new.reviewed_at);
  end if;
  return null;
end;
$$;

revoke all on function private.market_price_from_approval() from public;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant insert (source_kind, source_place, price_basis) on public.market_price_suggestions to authenticated;
  end if;
end $$;
