-- 0057: gypsum powder in the market list (FR-MAT-11, FR-MAT-13; owner's choice of 6 Dec 2026 «Gypsum + new sources», after the
-- gypsum packs of 0056). Of the materials added on 6 Dec (tiles, tile adhesive, gypsum, gypsum board, cables, pipes), the two
-- allowed pages publish only one: the trader's list (alqmati.com, checked 6 Dec 2026) writes «جبس العز 40 كيلو الزاوية» by the
-- كيس, under «جبس». Named as the list writes it, without the town, so the weekly agent's line reader (domain/bulletin.ts) matches it.
-- No price here: prices come through the review queue, as for the other 48.
insert into public.market_materials (name, unit, created_by) values
  ('جبس العز 40 كيلو', 'كيس', null)
on conflict do nothing;
