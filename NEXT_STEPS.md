# NEXT_STEPS.md — prioritized (2 Dec 2026)

## 1. Immediate next action

**(2 Dec 2026)** All features 3.1–3.23 have a working slice on `main`, plus the extras the owner asked for in late November
(learning videos, more and more accurate calculators, the structural-change warning, project design references, the pour record of
§5.2, pack estimates and contracts). Migrations 0001–0050 are all on staging. About four weeks remain before the 1 January 2027 delivery:
from here, stabilise and prepare the delivery rather than open new features.

1. **The owner, in the Vercel dashboard:** remove the Vercel–Supabase integration (Project rakeeza → Settings → Integrations →
   Supabase → Remove). Checked on 1 Dec: its variables are still there, including `SUPABASE_SERVICE_ROLE_KEY`, which the app never
   reads. Then check that they are gone and the site still signs in.
2. **The owner: send `docs/engineer_review_request.md` to the engineer.** It now lists everything unreviewed: phase templates, the
   checklists of 0044, the five trade packs of 0045, the 30 learning videos (§1.7), the rebar coefficient 162 and the two mortar
   coefficients (§1.6). On his written answer: one migration that sets `status`, `reviewed_by`, `reviewed_on` (and `source`) per item,
   and raise the assistant's `ENTRIES_MAX` (30) because 0044 holds 50 entries.
3. **Full e2e regression on staging (running 2 Dec):** every spec against a local production build; fix what it finds; clean the
   test accounts (`scripts/e2e-cleanup.sql`). The last full run before this was on 23 Nov.
4. **The UX polish slice** (see «After all features» below).
5. **Delivery preparation:** the committee documents and diagrams brought up to date with what was built after 23 Nov, a short user
   guide, and the designer's review of the screens that had no design (expenses report, share link, design references, pour results).

**Unresolved:** one unit test failed once on 1 Dec and passed on the next nine runs (also under load); it could not be reproduced and
is not identified. If it fails again in CI, read which test it was before re-running.

## 2. Prioritized backlog

**P0 — blockers**
- Stabilize the dev environment: repo on USB `E:` disconnects (crashes e2e) when worked on locally. Move to an internal disk or fix USB (owner's call).
  Workaround of 28 Nov: run e2e against a production build (`.claude/launch.json` «prod», port 3100) with
  `PLAYWRIGHT_BROWSERS_PATH=E:\smart-construction-browsers`; `next dev` on E: timed out.

**P2 — normal**
- Review the expenses report screen (and its print) and the share-link screens (`/share`, `/share/[token]`) with the designer: no design screen existed for them.
- ~~3.22 trade packs — blocked on the engineer~~ built with the review's five packs (0045) and their estimates (0050), all unreviewed.
- Engineer review of unreviewed content (D4, D10, rebar coefficient 162, readiness, stop-plan and handover templates, phase templates)
  and the first phase-guide entries — external; the request is `docs/engineer_review_request.md` (28 Nov).

**After all features (owner's decision of 24 Nov 2026) — a UX polish slice, before or within delivery preparation**
- Shimmer loading skeletons (`loading.tsx` per main section; none exist yet), staggered list entrances, smooth screen transitions
  (View Transitions), a toast after saving; all respecting `prefers-reduced-motion`. Mostly plain CSS; a small library only with the
  owner's approval (e.g. `sonner` for toasts). Check the colleague's Figma design first for drawn loading/motion states.
- Decided against React Native for v1 (24 Nov): the web app can do these effects; a native app stays future work in the report
  (the database, RLS and pure domains are reusable; the 75 pages, 109 UI files, 28 Server Action files and 36 e2e specs are not).

**P3 — later (priority 3–4 in the master reference)**
- The outbox worker (needs the service role, server-only). The worker must skip purchases that already have `expense_ref` (see DECISIONS_LOG).
- 3.20 for other forms if wanted. Add a numbered FR for 3.20 when the docs are reviewed. Adding a receipt to an existing expense (edit) is not built.
- Engineer review of the handover list items (3.23, `unreviewed`).
- Editing a concrete pour; multiple photos per defect; non-app notifications for reminders.
