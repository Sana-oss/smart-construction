# CURRENT_STATE.md — 28 Nov 2026

**Where we are (28 Nov):** every planned feature is built except 3.22 trade packs (waits for the engineer); 3.6 knowledge base and assistant
are merged and tried live. Next on the plan: the UX polish slice, then delivery preparation (1 January 2027).

**Earlier (21–23 Nov):** priority 0 and 1 complete; priority 2 nearly complete. Everything up to PR #53 is merged (D11 complete: several projects,
members and roles, the member's experience). The weekly report by email through n8n (3.21) is built on branch `feat/weekly-report`: the
database view and log function, the owner's settings screen, the n8n workflow and its setup guide (`n8n/`). It waits for its pull request. The workflow
is live in the team's n8n Cloud («Rakeeza weekly report (3.21)», active since 22 Nov): a real mail reached the owner from the staging project «test»,
which stays switched on (Sundays). Scheduled runs checked on 23 Nov: 09:00, 13:00 and 17:00 Libya time, all successful.

**Git (28 Nov):** `main` @ `60f9e78` (PR #72); everything up to PR #72 is merged. **Earlier:** `main` @ `6fcd958` (PR #53). Branch `feat/weekly-report` (pushed as `claude/beautiful-sagan-v9nftx`). The university repository
`Arefak-Uni/P12` is a mirror of `main`, updated once a week from the owner's computer (this session cannot reach it). Untracked by rule:
`.claude/`, `AGENTS.md` (never commit). `.env.local` (public staging URL and key) is git-ignored.

**Database:** migrations `0001`–`0050`, all applied to staging `rakeeza-staging` (0044 engineering review content on 28 Nov; 0045 trade packs on 29 Nov; 0046 learning videos on 30 Nov; 0047 mortar coefficients on 1 Dec; 0048 project design references, 0049 pour record and 0050 trade pack plans on 2 Dec). Next number: **0051**.

**Last verified (2 Dec, `main` @ `5ebf185`, after #89):** 947 unit tests; build OK; CI `db` job green on every PR up to #90 (all migrations 0001–0050 and every `rls_*` test on a throwaway Postgres); **full e2e on staging against a production build: 122 passed, 1 skipped (HEIC) of 123, 44 spec files, 31.6 minutes**; no storage files left; 80 test accounts cleaned.

**Last verified (23 Nov, S05/S06 + 3.20 slice 2):** 783 unit tests; 81 DB test files; build OK; full e2e on staging against a PRODUCTION
build 108 passed / 1 skipped (HEIC) of 109; after merging 3.20 slice 2 into this branch, a new build re-ran offline, receipt, share-report,
share-link and journey green (share-link once failed at sign-up, a passing staging auth hiccup, and re-ran 7/7). All 44 Mermaid diagrams
parse. Staging test accounts cleaned after the run.

**Built, by feature:** core (wizard, phases/tasks, expenses + receipts, documents, photos, dashboard), 3.7, 3.18, 3.16, 3.11 (share link), several projects per owner («مشاريعي», archive), project members + roles + money hidden, the member's experience in the app and leaving a project (D11 complete, last slice on branch `feat/member-experience`)
(financial part + contracts and payments: S17.1–S17.3), 3.3 (calculators + quantity table/purchases), 3.12 (+ photos), 3.15,
3.14, 3.17, 3.13, FR-FIN-05 expenses report (`/expenses/report`, no migration) with a period between two dates, print and CSV
(`/expenses/report/export`). **3.23 (22 Nov, flag `handover`):** slice 1 the stock count «جرد المتبقي» (S25, 0038, PR #57 merged); slice 2 the handover list, the D2 warning when a phase is finished without handover or count, and two weekly-mail lines (0039, PR #58 merged; live n8n workflow updated and re-published). **3.20 (23 Nov, flag `offline`, no migration):** slice 1 quick expense with no signal, «حالة المزامنة» (S33.1), service worker `public/sw.js` (PR #60 merged); slice 2 its receipt photo offline (PR #61, still open on 23 Nov). **Voice fill-in (27 Nov, FR-FIN-13, branch `feat/voice-fill`, no migration):** «قل المصروف» on the quick expense; model chain + local reader (PR #63 merged: invisible marks, filler words). **Shared model chain (27 Nov, `platform/ai/chain.ts`, no migration):** up to nine free providers, an order per feature, a per-user hourly limit, a 25 s total wait, a usage log; serves every future AI feature. **S05/S06 share report (23 Nov, 0040 + 0041):** materials and opt-in money totals on the share link, a month period (same branch, pushed into PR #61).

**3.6 slice 1 (28 Nov, PRs #66 + #67, migrations 0042 + 0043):** «دليل المرحلة» on each phase page from approved `kb_entries` only, `assistant_logs` table, flag `assistant`. `rls_0042` passes in CI's `db` job (since #67). No entries exist yet: they need the engineer (`docs/engineer_review_request.md`).

**3.6 slice 2 (28 Nov, PRs #68–#72, no migration):** «مساعد ركيزة» (`/assistant`, S32.1/S32.2): fixed facts sheet + approved entries, number guard, fallback to the facts, `assistant_logs`. 862 unit tests, build OK. e2e `assistant.spec.ts` passed on staging against a production build (2/2; accounts cleaned). Playwright browsers live in `E:\smart-construction-browsers` (set `PLAYWRIGHT_BROWSERS_PATH`); `next dev` on E: timed out, use a production build (`.claude/launch.json` «prod», port 3100). Tried live on 28 Nov (Groq gpt-oss-120b, 4 questions, all correct, under 1 s; the «not the engineer» line is now added by the domain only to answers that cite an approved entry (#70), and bracket tags the model adds are stripped (#71); 871 unit tests. `AI_ORDER_ASSISTANT=1,2` set in Vercel production.

**Not built:** 3.22 trade packs (waits for engineer D7/D8); the outbox worker (3.21's report does not need it); Telegram; 3.6 entries themselves (need an engineer);
3.20 for other forms (only the quick expense works offline); 3.23 extras (payment link, material receiving: excluded by the owner); the terms and privacy pages (owner's decision: not now).

**Waiting on people:** the engineer has not answered the old confirmation file; a new request listing everything still `unreviewed`
(28 Nov, from the staging data) is `docs/engineer_review_request.md`, ready to send → templates for pre-pour (D4), readiness, stop
plan, handover, the four phase templates and the rebar coefficient (162) stay `unreviewed`; «فحص التسليح» requires a photo by the owner's decision.
The owner still has to remove the Vercel–Supabase integration (decided 28 Nov): on 28 Nov its 17 variables were still in Vercel, among them
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET` and `POSTGRES_PASSWORD`; the app reads none of them.

**Environment note:** the repo used to live on USB drive `E:` that disconnects intermittently. The 21 Nov contracts work was done in a
cloud session (Linux container); to run e2e there the session needed the staging host allowed in the environment's network and
`NODE_USE_ENV_PROXY=1` for Node's fetch.
