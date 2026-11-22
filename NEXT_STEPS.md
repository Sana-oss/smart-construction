# NEXT_STEPS.md — prioritized (21 Nov 2026)

## 1. Immediate next action

**Merge the pull request of D11 slice 3** (the member's experience in the app and leaving a project; migration 0036 is already on staging), then
ask the owner what comes next. Decision D11 is complete. Candidates, by the master reference priorities: 3.21 weekly report via n8n and the outbox
worker; the design screens not built yet (S04 settings, S05/S06 share-report and report screens, S25 stock count, S32/S33 assistant and sync: see the
63-screen comparison in the change register); editing an extra work itself; preparing the delivery (e2e against the published site, the presentation
scenario, a committee explanation per feature); a designer review of the report, contracts, share, members and projects screens.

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
