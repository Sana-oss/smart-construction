-- 0043: kb_entries loses its old `topic` column (owner's decision of 28 Nov 2026, change register).
--
-- 0001 created kb_entries with `topic text not null`. 0042 added `title` for the same purpose, so every entry had to repeat its
-- name twice, and an entry without `topic` was refused (found when the 0042 checks were run on staging). Nothing reads `topic`
-- (no code, test or n8n workflow) and the table is empty, so it is dropped: `title` is the entry's only name.
-- 0042 is not edited (migrations are append-only).

alter table public.kb_entries drop column topic;
