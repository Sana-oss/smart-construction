-- 0058: the assistant reads the unreviewed knowledge entries, marked as such (3.6; FR-KNW-03; owner's decision D16 of 6 Dec 2026,
-- change register). The owner: «أريده أن يكون على دراية بكل شيء ويكون مساعد شخصي خاص بالمشروع.» Until now a user read approved
-- entries only (0042, policy read_kb), so the assistant answered «no approved information» to every engineering question: the 50
-- entries of 0044 are drafts that no engineer will sign (D15).
--
-- What it does: a signed-in user may also read a DRAFT entry that names its source. Nothing else changes:
--  - no one writes kb_entries through the API (0042);
--  - anon still reads nothing (the policy is for role authenticated only);
--  - a draft without a source stays hidden (it cannot be shown with its source);
--  - the phase guide still shows approved entries only (its query asks for status = 'approved' and the domain checks again);
--  - the assistant marks every draft it uses «من مصادر عامة، غير مراجَعة من مهندس» with its source (knowledge/domain/assistant.ts).

create policy read_kb_drafts on public.kb_entries
  for select to authenticated
  using (status = 'draft' and source is not null and btrim(source) <> '');
