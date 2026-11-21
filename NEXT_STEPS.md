# NEXT_STEPS.md — prioritized (21 Nov 2026)

## 1. Immediate next action

**Merge the pull request of the report deepening** (FR-FIN-05: a period between two dates in the report and the expenses filter,
print, CSV), then ask the owner what comes next. No migration is pending (next number 0033). Candidates: the engineer share link
(3.11), preparing the delivery (e2e against the published site, the presentation scenario, a committee explanation per feature),
editing an extra work itself, or the engineer-dependent items once the engineer answers.

With about six weeks to the 1 January 2027 delivery, prefer small, bounded items and keep the last weeks for review, testing and
the committee documentation.

## 2. Prioritized backlog

**P0 — blockers**
- Stabilize the dev environment: repo on USB `E:` disconnects (crashes e2e) when worked on locally. Move to an internal disk or fix USB (owner's call).

**P2 — normal**
- Review the expenses report screen (and its print) with the designer: no design screen existed for it.
- 3.22 trade packs — **blocked on the engineer** (D7, D8); engine (quality checklists) is ready.
- Engineer review of unreviewed content (D4, D10, rebar coefficient 162, readiness and stop-plan templates) — external.

**P3 — later (priority 3–4 in the master reference)**
- 3.21 weekly report via n8n (reads only `weekly_report_v` as `reporting_reader`) + the outbox worker (needs the service role,
  server-only). The worker must skip purchases that already have `expense_ref` (see DECISIONS_LOG).
- 3.6 AI assistant over approved knowledge-base entries (read-only, user's RLS, never the service role); `knowledge` module empty.
- 3.20 offline (behind feature flag `offline`); tables written offline already carry `client_op_id` where built.
- 3.11 read-only share link for the engineer (hashed token, expiry, revocable) — instead of engineer accounts.
- 3.23 phase handover / stock count — cut on 18 Nov ("designed and documented"); flag `handover` if ever built.
- Editing a concrete pour; multiple photos per defect; non-app notifications for reminders.
