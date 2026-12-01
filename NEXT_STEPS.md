# NEXT_STEPS.md — prioritized (28 Nov 2026)

## 1. Immediate next action

**(1 Dec)** New calculators (blocks, paint, cement and sand) are on branch `feat/more-calculators` with migration 0047 (two unreviewed
mortar coefficients). Done: `rls_0047` passed in CI, 0047 applied to staging, `calculators.spec.ts` passed there (4/4). Next: merge #80; then the accuracy
work: slice 1 (identical elements, result to the quantity table) is on `feat/calculator-accuracy`; slice 2 (rows of different
sizes, openings on the finish area, rebar result to the table) is on `feat/calculator-accuracy-2`.

**(30 Nov)** Learning videos slice 1 is on branch `feat/learning-videos` (migration 0046, 30 proposed YouTube links, flag `videos`). Next:
1. ~~Apply 0046 to staging~~ done 30 Nov; `rls_0046` passed in CI and `tests/e2e/videos.spec.ts` passed on staging. Merge #78, then look at the live site.
2. **The engineer reviews the videos** with the rest: `docs/engineer_review_request.md` §1.7 lists each video, its link and where it appears.
   Approval: one migration setting `status`, `reviewed_by`, `reviewed_on` per video (or deleting rejected ones).
3. Later slices: videos for readiness, stop plan and handover items; a periodic check that each link is still public.

**(28 Nov, end of day)** 3.6 is done and merged (PRs #66–#72), tried live with Groq. Now:
1. **The owner removes the Vercel–Supabase integration** in the Vercel dashboard (Project rakeeza → Settings → Integrations, or the
   team's Integrations page → Supabase → Remove). Then check that its 17 variables are gone and the site still signs in.
2. **Send `docs/engineer_review_request.md` to the engineer.** It lists every `unreviewed` item (phase templates, the four checklist
   templates, the rebar coefficient 162) and what is still missing (phase-guide entries, trade packs D7/D8, waste ranges D10).
   On the answer: one migration that sets `status`, `reviewed_by`, `reviewed_on` (and `source`) per item, and the change register.
3. **The UX polish slice** (see «After all features» below), then delivery preparation.

The items under «(28 Nov, later)» and «(28 Nov)» below are done.

**(28 Nov, later)** 3.6 slice 2 (chat) built on `feat/assistant-chat`: e2e passed on staging; `AI_ORDER_ASSISTANT=1,2` is set in
Vercel (production, 28 Nov); after merging PR #68, try real questions on the site and read the `[ai] assistant` log lines. Then the UX polish slice.

**(28 Nov)** 0042 and 0043 are on staging. Run `npm run test:db` on a throwaway Postgres (rls_0042 not yet run there) and check `/guide`
in the app. Then 3.6 slice 2: the chat (S32.1/S32.2) on `platform/ai/chain.ts` with a new `AiTask` `assistant` and
`AI_ORDER_ASSISTANT=1,2`, logging to `assistant_logs`. Entries need an engineer: ask for the first approved texts (D-list).
The owner removes the Vercel–Supabase integration in the Vercel dashboard (decided 28 Nov).

**Earlier (21 Nov):**

**Merge the pull request of the shared model chain (platform/ai, no migration), then add free providers in Vercel.** Suggested order:
Groq (`AI_CHAT_*`), Gemini, Mistral, OpenRouter, Cloudflare, AxForge, NVIDIA (`AI_CHAT_2_*` … ; see `.env.example`), two or three models
each; Redeploy after any change. Then try the voice sentence again and read the `[ai]` lines in Vercel's runtime logs (which provider answered).
Next: 3.6 knowledge base and assistant (its own `AiTask`, e.g. `assistant`, and `AI_ORDER_ASSISTANT`), then the UX polish slice, then delivery.

With about six weeks to the 1 January 2027 delivery, prefer small, bounded items and keep the last weeks for review, testing and
the committee documentation.

## 2. Prioritized backlog

**P0 — blockers**
- Stabilize the dev environment: repo on USB `E:` disconnects (crashes e2e) when worked on locally. Move to an internal disk or fix USB (owner's call).
  Workaround of 28 Nov: run e2e against a production build (`.claude/launch.json` «prod», port 3100) with
  `PLAYWRIGHT_BROWSERS_PATH=E:\smart-construction-browsers`; `next dev` on E: timed out.

**P2 — normal**
- Review the expenses report screen (and its print) and the share-link screens (`/share`, `/share/[token]`) with the designer: no design screen existed for them.
- 3.22 trade packs — **blocked on the engineer** (D7, D8); engine (quality checklists) is ready.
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
