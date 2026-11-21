# NEXT_STEPS.md — prioritized (21 Nov 2026)

## 1. Immediate next action

**Slice 2 of decision D11: project members and roles** (screens S03.1 «أعضاء المشروع», S03.2 «دعوة عضو»; FR-ID-03). The owner invites a registered
account by phone number with a role: owner (full), engineer (reads all, writes checks/defects/concrete/phase notes), contractor (updates assigned
tasks and defects); money is hidden unless the owner switches it on for that member (slice 3: the flag + finance RLS). Approval stays a warning, never
a block (D2). This is the biggest security change of the project: change `private.is_member/can_write` and the table policies by role, with an RLS test
per table and a mutation run. Ask the open decisions first (workflow in CLAUDE.md), and ask before applying each migration to staging.
Slice 1 (several projects, branch `feat/projects-members`) waits for its pull request.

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
