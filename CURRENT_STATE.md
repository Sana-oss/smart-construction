# CURRENT_STATE.md — 21 Nov 2026

**Where we are:** priority 0 and 1 complete; priority 2 nearly complete. 3.16 is complete (contracts and payments, PR #46; contracts
deepening and the quick-expense receipt fix, PR #48) and FR-FIN-05 (expenses report) is merged (PR #47). The report's deepening (a
period between two dates, print, CSV) is built on branch `feat/report-deepening` (pushed as `claude/beautiful-sagan-v9nftx`) and waits
for its pull request to be merged.

**Git:** `main` @ `7b37a8c` (PR #48). Untracked by rule: `.claude/`, `AGENTS.md` (never commit). `.env.local` (public staging URL and key)
is git-ignored.

**Database:** migrations `0001`–`0032`, all applied to staging `rakeeza-staging`. Next number: **0033**.

**Last verified (21 Nov):** 657 unit tests; 63 DB test files (Postgres 16) incl. mutation runs (21 for 0031, 27 for 0032, all
caught); build OK; full e2e on staging 66 passed / 1 skipped (HEIC) of 67, in one clean run. All 34 Mermaid diagrams in `docs/analysis_and_design.md` parse (checked 21 Nov). Staging test accounts cleaned; one
known orphan photo remains in the bucket.

**Built, by feature:** core (wizard, phases/tasks, expenses + receipts, documents, photos, dashboard), 3.7, 3.18, 3.16
(financial part + contracts and payments: S17.1–S17.3), 3.3 (calculators + quantity table/purchases), 3.12 (+ photos), 3.15,
3.14, 3.17, 3.13, FR-FIN-05 expenses report (`/expenses/report`, no migration) with a period between two dates, print and CSV
(`/expenses/report/export`).

**Not built:** 3.22 trade packs (waits for engineer D7/D8); 3.21 weekly report + outbox worker; 3.6 assistant/knowledge base;
3.20 offline; 3.11 share link; 3.23 handover (cut: "designed and documented"); editing an extra work itself (only its
contract link can change).

**Waiting on people:** the engineer has not answered the confirmation file → templates for pre-pour (D4), readiness, stop
plan, and the rebar coefficient (162) stay `unreviewed`; «فحص التسليح» requires a photo by the owner's decision.

**Environment note:** the repo used to live on USB drive `E:` that disconnects intermittently. The 21 Nov contracts work was done in a
cloud session (Linux container); to run e2e there the session needed the staging host allowed in the environment's network and
`NODE_USE_ENV_PROXY=1` for Node's fetch.
