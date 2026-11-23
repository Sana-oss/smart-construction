# NEXT_STEPS.md — prioritized (21 Nov 2026)

## 1. Immediate next action

**Open and merge the pull request of 3.20 slice 2 (receipt photo with no signal, branch `feat/offline-receipt`, no migration).** Then ask the owner
what is next: 3.6 knowledge base and assistant, or the S05/S06 report screens (they conflict with «the share link never shows money» and need a
decision). Keep the weekly update of `Arefak-Uni/P12`. Delivery preparation stays last.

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
- The outbox worker (needs the service role, server-only). The worker must skip purchases that already have `expense_ref` (see DECISIONS_LOG).
- 3.6 AI assistant over approved knowledge-base entries (read-only, user's RLS, never the service role); `knowledge` module empty.
- 3.20 for other forms if wanted. Add a numbered FR for 3.20 when the docs are reviewed. Adding a receipt to an existing expense (edit) is not built.
- Engineer review of the handover list items (3.23, `unreviewed`).
- Editing a concrete pour; multiple photos per defect; non-app notifications for reminders.
