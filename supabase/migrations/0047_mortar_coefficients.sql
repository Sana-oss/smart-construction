-- 0047: the two coefficients of the cement and sand calculator (FR-MAT-05; owner's decision of 1 Dec 2026, change register).
--
-- The new calculators (blocks, paint, cement and sand) take every size, ratio and coverage from what the owner types. Two numbers
-- are on no block, can or bag, so the owner chose to store them from a named web source as 'unreviewed' data, like the rebar
-- divisor (0023), shown on the screen with their status until a named engineer approves or replaces them:
--   - mortar_dry_volume_factor 1.33: dry volume of cement and sand needed for one cubic metre of wet mortar. Source: acivilengineer.com,
--     «Dry Volume Of Cement Mortar», which calls it an experimental factor for mortar (and 1.54 a factor for concrete).
--   - cement_bulk_density_kg_m3 1505: ASTM C270's note on material bulk densities lists portland cement at 94 lb/ft³, which is
--     1505 kg/m³. Arabic estimating guides often use about 1440 kg/m³ (a 50 kg bag ≈ 0.0347 m³); the engineer decides which.
-- The formulas stay in TypeScript (materials/domain/calculators.ts, mortarMaterials). No new function: nothing to revoke.

alter table public.calc_coefficients drop constraint calc_coefficients_key_check;
alter table public.calc_coefficients add constraint calc_coefficients_key_check
  check (key in ('rebar_kg_per_m_divisor', 'mortar_dry_volume_factor', 'cement_bulk_density_kg_m3'));

insert into public.calc_coefficients (key, value, unit, source) values
  ('mortar_dry_volume_factor', 1.33, 'م³ جاف لكل م³ مونة',
   'acivilengineer.com «Dry Volume Of Cement Mortar» (معامل تجريبي للمونة)، بحث 1 ديسمبر 2026، وينتظر اعتماد المهندس'),
  ('cement_bulk_density_kg_m3', 1505, 'كجم/م³',
   'ASTM C270، ملاحظة كثافات المواد: الأسمنت البورتلاندي 94 رطلًا/قدم³ (1505 كجم/م³)، وينتظر اعتماد المهندس');
