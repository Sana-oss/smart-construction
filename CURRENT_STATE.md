# CURRENT_STATE.md — 21 Nov 2026

**Where we are:** priority 0 and 1 complete; priority 2 nearly complete. Everything up to PR #52 is merged (contracts and payments, the expenses
report, the share link, several projects, project members and roles). Decision D11 (the owner reversed two exclusions: several projects per owner
and project members with accounts) is now fully built: slice 3 (the member's own experience in the app, leaving a project) is on branch
`feat/member-experience` and waits for its pull request.

**Git:** `main` @ `97c2323` (PR #52). Branch `feat/member-experience` (pushed as `claude/beautiful-sagan-v9nftx`) holds slice 3. Untracked by rule:
`.claude/`, `AGENTS.md` (never commit). `.env.local` (public staging URL and key) is git-ignored.

**Database:** migrations `0001`–`0036`, all applied to staging `rakeeza-staging`. Next number: **0037**.

**Last verified (22 Nov):** 722 unit tests; 71 DB test files (Postgres 16) incl. mutation runs (0036: 12 mutants, 11 caught, 1 equivalent documented); build OK;
full e2e on staging 92 passed / 1 skipped (HEIC) of 93, in one clean run (the first full run found the public share page broken by a layout guard: fixed and re-run). All 39 Mermaid diagrams in `docs/analysis_and_design.md` parse. Staging test accounts cleaned after the run.

**Built, by feature:** core (wizard, phases/tasks, expenses + receipts, documents, photos, dashboard), 3.7, 3.18, 3.16, 3.11 (share link), several projects per owner («مشاريعي», archive), project members + roles + money hidden, the member's experience in the app and leaving a project (D11 complete, last slice on branch `feat/member-experience`)
(financial part + contracts and payments: S17.1–S17.3), 3.3 (calculators + quantity table/purchases), 3.12 (+ photos), 3.15,
3.14, 3.17, 3.13, FR-FIN-05 expenses report (`/expenses/report`, no migration) with a period between two dates, print and CSV
(`/expenses/report/export`).

**Not built:** 3.22 trade packs (waits for engineer D7/D8); 3.21 weekly report + outbox worker; 3.6 assistant/knowledge base;
3.20 offline; 3.23 handover (cut: "designed and documented"); editing an extra work itself (only its
contract link can change).

**Waiting on people:** the engineer has not answered the confirmation file → templates for pre-pour (D4), readiness, stop
plan, and the rebar coefficient (162) stay `unreviewed`; «فحص التسليح» requires a photo by the owner's decision.

**Environment note:** the repo used to live on USB drive `E:` that disconnects intermittently. The 21 Nov contracts work was done in a
cloud session (Linux container); to run e2e there the session needed the staging host allowed in the environment's network and
`NODE_USE_ENV_PROXY=1` for Node's fetch.
