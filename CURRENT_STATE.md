# CURRENT_STATE.md — 21 Nov 2026

**Where we are:** priority 0 and 1 complete; priority 2 nearly complete. Everything up to PR #50 is merged (contracts and payments, the expenses
report, the read-only share link). On 21 Nov the owner REVERSED two exclusions (decision D11): several projects per owner (built: slice 1, on
branch `feat/projects-members`) and project members with accounts (owner / engineer / contractor; NOT built yet: slices 2 and 3).

**Git:** `main` @ `8bba079` (PR #50). Branch `feat/projects-members` (pushed as `claude/beautiful-sagan-v9nftx`) holds D11 and slice 1. Untracked
by rule: `.claude/`, `AGENTS.md` (never commit). `.env.local` (public staging URL and key) is git-ignored.

**Database:** migrations `0001`–`0034`, all applied to staging `rakeeza-staging`. Next number: **0035**.

**Last verified (21 Nov):** 695 unit tests; 67 DB test files (Postgres 16) incl. mutation runs (0034: 19 mutants, 18 caught, 1 equivalent
documented); build OK; full e2e on staging 78 passed / 1 skipped (HEIC) of 79, in one clean run. All 37 Mermaid diagrams in `docs/analysis_and_design.md` parse. Staging test accounts cleaned after the run.

**Built, by feature:** core (wizard, phases/tasks, expenses + receipts, documents, photos, dashboard), 3.7, 3.18, 3.16, 3.11 (share link), several projects per owner («مشاريعي», archive; branch `feat/projects-members`)
(financial part + contracts and payments: S17.1–S17.3), 3.3 (calculators + quantity table/purchases), 3.12 (+ photos), 3.15,
3.14, 3.17, 3.13, FR-FIN-05 expenses report (`/expenses/report`, no migration) with a period between two dates, print and CSV
(`/expenses/report/export`).

**Not built:** project members and roles (D11 slices 2-3: invite by phone, engineer/contractor roles, per-member money visibility, screens S03.1/S03.2/S02.4); 3.22 trade packs (waits for engineer D7/D8); 3.21 weekly report + outbox worker; 3.6 assistant/knowledge base;
3.20 offline; 3.23 handover (cut: "designed and documented"); editing an extra work itself (only its
contract link can change).

**Waiting on people:** the engineer has not answered the confirmation file → templates for pre-pour (D4), readiness, stop
plan, and the rebar coefficient (162) stay `unreviewed`; «فحص التسليح» requires a photo by the owner's decision.

**Environment note:** the repo used to live on USB drive `E:` that disconnects intermittently. The 21 Nov contracts work was done in a
cloud session (Linux container); to run e2e there the session needed the staging host allowed in the environment's network and
`NODE_USE_ENV_PROXY=1` for Node's fetch.
