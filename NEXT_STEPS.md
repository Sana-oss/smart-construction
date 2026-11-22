# NEXT_STEPS.md — prioritized (21 Nov 2026)

## 1. Immediate next action

**Slice 3 of decision D11: the member's own experience** (slice 2, the database and the owner's screens, waits for its pull request). Today an
invited engineer can only see the project in «مشاريعي» (no «فتح» unless the owner lets him see money). Build: `getMyProject()` for a member without money
from `project_header_v` (MyProject has budget fields: make them optional or split the type), the dashboard and navigation for each role (hide money screens:
expenses, budget, contracts, cashflow, prices, decision, readiness/stop plan), the pages' guards (a member who types a money URL gets a clear page, not an
empty one), a «leave project» action for the member, and e2e as the member in the browser. Ask the open decisions first (workflow in CLAUDE.md).

With about six weeks to the 1 January 2027 delivery, prefer small, bounded items and keep the last weeks for review, testing and
the committee documentation.

## 2. Prioritized backlog

**P0 — blockers**
- Stabilize the dev environment: repo on USB `E:` disconnects (crashes e2e) when worked on locally. Move to an internal disk or fix USB (owner's call).

**P2 — normal**
- Review the expenses report screen (and its print) and the share-link screens (`/share`, `/share/[token]`) with the designer: no design screen existed for them.
- 3.22 trade packs — **blocked on the engineer** (D7, D8); engine (quality checklists) is ready.
- Engineer review of unreviewed content (D4, D10, rebar coefficient 162, readiness and stop-plan templates) — external.

**P3 — later (priority 3–4 in the master reference)**
- 3.21 weekly report via n8n (reads only `weekly_report_v` as `reporting_reader`) + the outbox worker (needs the service role,
  server-only). The worker must skip purchases that already have `expense_ref` (see DECISIONS_LOG).
- 3.6 AI assistant over approved knowledge-base entries (read-only, user's RLS, never the service role); `knowledge` module empty.
- 3.20 offline (behind feature flag `offline`); tables written offline already carry `client_op_id` where built.
- 3.23 phase handover / stock count — cut on 18 Nov ("designed and documented"); flag `handover` if ever built.
- Editing a concrete pour; multiple photos per defect; non-app notifications for reminders.
