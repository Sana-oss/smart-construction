# DECISIONS_LOG.md — decisions, constraints, rejected approaches

Condensed from `CLAUDE.md`, `docs/graduation_project_master_reference.md` (§8, §16.3, §17) and
`docs/project_change_register.md` (the full dated record — consult it for detail). Do not change any of these silently;
record every change in the change register.

## Hard rules (CLAUDE.md)
- Modular monolith; import only a module's `index.ts`; levels L0→L3; **L2 modules never import each other** (compose in
  `src/app`); domain is pure; **the UI and n8n compute nothing** (rule R5); each module touches only its own tables.
- Money is never a JS number: `@/shared-kernel` Decimal, 3 places, LYD; DB `numeric(14,3)`; amounts travel as text.
- Every table: RLS with `is_member`/`can_write` + an RLS test proving a stranger cannot read/write.
- Migrations append-only; ask the owner before applying each to staging; staging only, never production.
- No secrets in code; service-role key server-only and **not used** by the app; never commit `.env*` (except
  `.env.example`), `.claude/`, `AGENTS.md`.
- Arabic RTL, logical CSS properties, strings in message files; mobile first; quick expense stays at 3 answers.
- **Engineering numbers are never invented** (cover, waste %, pressure, curing days, tolerances, checklist items): data
  with `status='unreviewed'` until a named engineer approves (`reviewed_by`, `reviewed_on`). The system documents and
  warns, never certifies.
- **Decision D2: warn, never block.** Risky actions show what is missing, require an explicit owner confirmation, and log it.
- No callable `SECURITY DEFINER` function in `public` (0004/0006); RPCs are SECURITY INVOKER with anon revoked.

## Explicitly excluded (do not build without asking)
AI photo analysis, automatic quantity extraction from drawings, price forecasting; engineer/contractor accounts (use a
read-only share link); hard-blocking phase closure or work start; WhatsApp, supplier integrations, live exchange rates.
3.20 offline and 3.23 handover only behind feature flags (`offline`, `handover`); 3.23 cut on 18 Nov ("designed and documented").

## Feature decisions by the owner (20–21 Nov 2026, chronological)
- **3.16 financial:** extra works recorded without a contract; approved ones use the contingency first, then raise the
  expected cost above budget with a warning; proposed ones counted nowhere; alert computed when screens open.
- **3.3:** calculators before contracts (last of priority 1); rebar weight per metre = d²/**162**, stored as data
  (`calc_coefficients`) **unreviewed**, derived from the design's S22.2 example; brick/cement/sand/paint calculators NOT
  built (need engineer ratios); geometry calculators save nothing (GET forms).
- **3.3 slice 2:** a purchase writes the purchase + `purchase.recorded` event in one transaction; the app hands the event
  to finance at once (no worker yet), which makes **one expense keyed on the purchase id** (idempotent); if that fails the
  purchase stays and offers «تسجيل المصروف». Waste % typed by the owner from the engineer, never suggested (D10 open).
  **Future worker must skip purchases that already have `expense_ref`.**
- **3.12:** pre-pour template = the 4 items of design S26.1, unreviewed (D4 open); two slices; several named checklists
  per phase; a sound item is «سليم», never «معتمد»; every technical screen says «يوثّق النظام الفحص ولا يحل محل المهندس المسؤول».
- **3.12 slice 2:** one replaceable photo per item; **«فحص التسليح» requires a photo by the owner's decision** (I had
  recommended waiting for the engineer) — template stays unreviewed and its source says so.
- **3.15:** one readiness list per project (FR-PRJ-05 items; structural assessment only for add-floor); gate when a phase
  goes «لم تبدأ» → «قيد التنفيذ»: lists gaps, confirm, logged (`start_confirmed_with_gaps`).
- **3.14:** waited for PR 41 merge; stop plan per phase from an unreviewed template (S19.1 items + 4 protection measures);
  the owner's cost estimates on the measures sum (without «لا ينطبق») into «الحماية» of the stop scenario for the
  **current phase**, prefilled only when nothing is saved, still editable; the app never suggests a cost.
- **3.17:** phase-end warning now (confirm + `close_confirmed_with_open_issues`); one optional replaceable photo per
  defect; «تسجيل عيب مرتبط» from a checklist item with a problem; priority is illustrative («يحدده المهندس»); the owner
  closes defects (no engineer accounts), with advice to close after the engineer's review.
- **3.13:** the owner copies the engineer's two dates per pour (curing until, formwork removal); **no number of days
  anywhere**; reminders from 2 days before (display window) until «تمّ» (stamped by DB, undoable); design S27.2 fields.
- **3.16 contractual (21 Nov):** contract = contractor, title, value, scope, optional cleanup clause, contract copy = a document of
  type «عقد» chosen in the app layer, no contract number, no engineer approval; the retained part is an amount the owner types on
  the payment (D9: no percentage suggested). A payment tied to a phase is due when the phase is done and has at least one photo;
  paying earlier warns, needs an explicit tick and is logged (D2). Paying makes ONE expense (amount minus retained) keyed by the
  payment id; releasing the retained part (any time, warning while a phase is not done) makes a second one; undo of either
  deletes its expense; expense type chosen by the owner, default «عمالة».
- **3.16 deepening (21 Nov):** every contract field is editable; only an UNPAID payment is editable (name, amount, retained, phase)
  and a paid one needs its payment undone first; extra works link to a contract (optional choice when recorded, plus a row control)
  and are shown on the contract page without touching its value or what is left (they already come out of the contingency).
- **FR-FIN-05 deepening (21 Nov):** «فترة محددة» = two dates the owner picks, both included, in the report AND in the expenses list
  filter (one shared filter, so the totals match); wrong dates are said on screen and the period falls back to «كل الفترات» WITH the
  reason (never silently), and the CSV refuses them (400). Export = print (browser print, also saves a PDF) and a CSV file together;
  planned vs actual stays for «كل الفترات» only, on screen, in print and in the file.
- **3.11 share link (21 Nov):** no engineer accounts; the owner makes a link showing sections he picks per link (phases and progress,
  pre-pour checklists and results, defects, concrete log), 7, 14 or 30 days (default 7), a private name, instant revocation, several
  links, shown once (only the hash is stored), owner-only. NEVER money, contracts, prices, the owner's name, phone or identity, and no
  photos or documents in this version (private storage needs a new policy for a visitor without an account; not tried).
- **D11 (21 Nov): the owner reversed two exclusions.** Several projects per owner (done, slice 1) and project members with accounts (owner /
  engineer / contractor, invite by the phone number of a registered account, money visibility set per member; NOT built yet, slices 2-3).
  Slice 2 (22 Nov, built): roles engineer / contractor (the old editor / viewer stay valid, never offered), money visibility per member
  (default off, read-only), at most 10 members, write rights by area (engineer: checklists except readiness/stop plan, defects, concrete,
  photos, documents, tasks; contractor: tasks, defects, photos), phase status and dates stay the owner's. The member's own screens = slice 3.
  Slice 3 (22 Nov, built): the member's dashboard is technical only; a member allowed to see money reads the money screens with no add/edit
  buttons; a member can leave a project (policy + `member_left` audit, 0036); materials tab stays (quantities and calculators only).
  Several projects: at most 5 ACTIVE (database guard, 0034), the open one is a cookie checked against what RLS lets the user read, archive
  and restore instead of delete (FR-ID-05), a new sign-in starts from «مشاريعي» when there are several.
- **3.21 weekly report (22 Nov):** n8n is ready on the team's side; the repo holds the workflow (`n8n/`, no secrets) and the setup guide. n8n reads
  only `weekly_report_v` and writes only through `reporting.log_weekly_report` (one documented exception to R7). Content: the week's expenses
  (count, total), phases closing and late, open defects, materials over, quotes expiring, a reminder when nothing was recorded; no budget %.
  Settings: an owner-only screen; email only.
- **3.23 handover and stock count (22 Nov), built after all (it was "designed and documented" since 18 Nov):** two slices — (1) the stock
  count S25 (done, 0038), (2) the handover checklist + the D2 warning when closing a phase without handover/count + a weekly-report line.
  No link to payments, no material receiving. A count can be made any time and every count is kept (newest wins), phase optional; the
  OWNER and the ENGINEER count (area `stock`), the contractor reads; a count never changes (delete and count again: owner any, engineer his own).
  Consumed = purchased − remaining against the allowed quantity, shown only to money readers. Behind flag `handover` (`isFeatureEnabled`).
  `stock.over_allowance` is not emitted (the engineer cannot read purchases); the weekly report computes it (0039).
  Slice 2 (0039): the handover list = 5 items of master §3.23 a, `unreviewed`, only the «after photos» item needs a photo; one per phase;
  owner + engineer create/tick it. «مكتملة» checks: list missing/incomplete OR a line of the phase never counted → one D2 warning, confirm,
  `phase_closing_checks` (+ audit) in the same transaction; written only by `update_phase_schedule` (9th param `p_handover_gaps`: null = flag
  off, [] = complete). Weekly mail: phases finished this week without full handover, materials consumed over by latest count.
  `phase.closing_requested` is not emitted: the app composes quality + materials, as for readiness and defects.
- **Voice fill-in of the quick expense (27 Nov, FR-FIN-13; «the most important feature», before 3.6):** browser speech first, Whisper
  recording as backup; a chain of free OpenRouter models (more providers by config: `AI_CHAT_2_*`, `AI_CHAT_3_*`), a failed model rests
  (10 min after quota, 1 min after no answer), then a LOCAL rule reader so it never stops; only untouched fields are filled, every value
  through the form's rules, phases only by the project's ids, no computing (R5), nothing saved until the owner saves (R7). Flag `voice`.
- **The model chain serves the whole project (27 Nov):** `platform/ai/chain.ts`, shared by every AI feature. Up to nine providers
  (`AI_CHAT_*`, `AI_CHAT_2_*` … `AI_CHAT_9_*`); an order per feature (`AI_ORDER_<TASK>`, e.g. `AI_ORDER_VOICE=2,1`), the providers it does
  not name follow so the fallback stays shared; a limit per user per hour across features (`AI_USER_HOURLY_LIMIT`, default 60; in memory, so
  approximate: it protects the free quota, it is not security); a total wait per request (`AI_TOTAL_WAIT_MS`, default 25 s); a usage log
  (feature, provider, model, outcome, time; never the user, the text or the key). Free providers checked: Groq, Gemini, Mistral, OpenRouter
  (only 50 requests/day for all its free models), NVIDIA NIM, Cloudflare Workers AI, AxForge. Each new AI feature adds its name to `AiTask`
  and keeps its own fallback; the AI still only proposes (R7).
- **Voice fixes after the owner's phone test (28 Nov):** a date said and understood but after today is not filled (as on the form)
  and is explained apart («لم يأتِ بعد»), never as «not understood»; the phase may be named by part of its name or by a work clearly
  in it, left empty when ambiguous; the local reader matches a distinctive word of one phase name; answers get 1500 tokens (thinking
  models gave no text in 400); HTTP 402 rests like a used-up quota. Providers tried live: Groq, Gemini (3.5-flash-lite), Cloudflare
  work; OpenRouter slow and unreliable; Mistral needs its free plan activated; NVIDIA needs a non-thinking model.
- **Live provider results (28 Nov, later the same day; config only, no code):** each provider tried alone on the site. Groq (1) and
  Gemini (2, `gemini-3.5-flash-lite`) answer in under a second; Cloudflare (5) in about 3.5 s; NVIDIA (7) works with
  `nvidia/nemotron-3-ultra-550b-a55b` in 3–7 s once answers got 1500 tokens (so the thinking model is kept, not replaced);
  OpenRouter (4) slow and unreliable; Mistral (3) answers 402 (free plan not activated); Gonka Broker (6,
  `https://proxy.gonkabroker.com/v1`) added but gives no answer within 12 s (its dashboard shows «Last Used: --»). Vercel now has
  `AI_ORDER_VOICE=1,2`: the fast two first, the rest follow in number order as the shared fallback.
- **Housekeeping (28 Nov, owner's decisions):** the Vercel–Supabase integration is removed (its variables, among them
  `SUPABASE_SERVICE_ROLE_KEY` and `POSTGRES_URL`, are read by nothing: the app reads only the two `NEXT_PUBLIC_SUPABASE_*`);
  `*.env` is git-ignored (a local key file was not); staging e2e accounts cleaned with `scripts/e2e-cleanup.sql`.
- **3.6 slice 1, the phase guide (28 Nov, migration 0042):** the explanation inside each phase comes first, the chat second
  (slice 2, task `assistant` on the shared chain). `kb_entries` gets `phase_position` (the phase-template position phases are
  created with: a weak reference), `kind` (what to check / common mistakes / questions for the contractor), title, order and
  source (required once approved); users read APPROVED only, anon nothing, nobody writes through the API (admin adds and
  approves, UC-30). `assistant_logs` keeps the question and answer text (owner's choice for FR-KNW-05), RLS: each user writes
  and reads only their own rows in a project they belong to; never updated or deleted. No engineering content seeded: every
  phase says «لا توجد معلومة معتمدة لهذه المرحلة بعد» until an engineer approves an entry. Flag `assistant` (no row = on).
  0043 drops the old `kb_entries.topic` (NOT NULL since 0001, duplicated `title`, read by nothing). Both applied to staging 28 Nov.
- **3.6 slice 2, the assistant chat (28 Nov, no migration; S32.1/S32.2):** a FIXED facts sheet instead of tool calling (free models
  call tools unreliably): the dashboard module (L3) writes numbers the domains already computed; knowledge (L2) builds the prompt and
  checks the answer; the app's Server Action joins them. One question, one answer, no memory. Totals only leave the server (no person
  names, phones, suppliers, notes, receipts; no money or material line for a member without money). Every number of an answer must be
  in the facts, the entries or the question, or the answer is refused and the next model tried; citations [K1] only of entries given.
  No usable answer → «غير متاح مؤقتًا» + the facts sheet shown plainly. Each question logged in `assistant_logs` with its outcome and
  the provider/model that answered. Task `assistant`, `AI_ORDER_ASSISTANT`.
  Live test 28 Nov: Groq `openai/gpt-oss-120b` answered 4/4 correctly in under 1 s (money, phase, a calculation refused as «no data»,
  an instruction override refused as out of scope); no answer was rejected by the guard. It ended money and phase answers with
  «لا يحل محل المهندس المسؤول», so the domain now owns that line (`withEngineerLine`): removed from answers citing no entry,
  added once to answers citing an approved entry; the prompt no longer asks for it. Any other short bracket tag the model adds
  («[بيانات المشروع]») is removed by `withoutBracketTags` before the number check.
- **The engineering review (28 Nov, migration 0044):** an engineer the owner knows answered `docs/engineer_review_request.md` with a
  file that says it was prepared with AI and is not approved by a licensed engineer. Owner's decisions: build on it now with
  EVERYTHING unreviewed (templates `unreviewed`, 50 phase-guide entries `draft`), approve item by item in a later migration once the
  engineer confirms in writing (his name, the date; source «prepared with AI assistance, reviewed by Eng. X»); five phases (existing
  projects keep four); the review's «mandatory stop point» is the strongest D2 warning (confirm + log), never a block; pre-pour
  photos only for what the pour hides. Texts copied from the file; no engineering number added; its code references not used as sources.
- **3.22 trade packs, slice 1 (29 Nov, migration 0045):** the review's five packs (plumbing, electrical, waterproofing, plaster,
  floors; FR-TRD-01 amended), all unreviewed. A pack is applied to a phase as a «before covering» list on the quality engine
  (`apply_trade_pack`, kind `trade`, one per pack and phase); trades (L3) reads progress through quality's public query and never
  touches `checklists`. Plaster rule (FR-TRD-03): applying plaster while plumbing or electrical is missing or incomplete anywhere in
  the project lists the gaps and saves nothing until the OWNER confirms; the gaps are logged as the owner saw them (D2). No waste rate
  in a pack (FR-TRD-04 amended, D10). Per-pack budget and contract link (S29) are slice 2. Flag `trades`.
- **Web research for the knowledge base (29 Nov, owner's exception to CLAUDE.md for this task):** engineering content may be
  gathered from the internet, but nothing is shown to users and nothing enters the database until the owner reviews it with the
  engineer; words only, no numbers; every item carries its source. Result: `docs/engineering_research_dossier.md` (packs, phase
  guide, later packs, Libyan context). The rule «never write engineering numbers from memory» still holds everywhere else.
- **S05/S06 share report (23 Nov), reverses «the link never shows money» (21 Nov):** money is an opt-in section per link, off by default,
  confirmed by the owner, TOTALS only (budget, spent = before + recorded via `totalSpent`, % via `spentShareOfBudget`, spent in the period);
  materials = quantities only (no prices, no suppliers); no photos; a one-month period (fixed once made) limits the ACTIVITY shown (checklists,
  defects, pours, spending), the state stays «now». Migrations 0040 and 0041 (0041 added spent_before_lyd: 0040 alone disagreed with the dashboard).
- **3.20 offline, slice 1 (23 Nov):** quick expense only (slice 2, same day: its receipt photo too, kept in IndexedDB `receipts`, uploaded
  just before the expense to the expense's own project; the two always go together; no room for the photo → kept without it, said plainly). A hand-written `public/sw.js` (no library,
  network first, keeps `/expenses/new`, `/sync` and the app files) so the page opens with no signal; waiting expenses in IndexedDB, each tied
  to its user and project, sent only under that user's session, oldest first, with the client_op_id they were typed with. A refused one stays
  with its reason until the owner deletes it. Sign-out warns when some wait and clears the cached pages. Flag `offline` off removes the worker.

## Technical patterns established
- DB per feature: BEFORE guard trigger (same project, never moves, no future dates, server-stamped timestamps) + AFTER
  UPDATE/DELETE audit via `private.cashflow_audit`; transaction-local flags (`app.creating_checklist`,
  `app.checklist_sync`) so only the intended function can create checklists or change their status.
- Each new migration gets `tests/db/rls_00NN.test.sql` and a mutation run; surviving mutants are either closed with a new
  test or documented as equivalent.
- Cross-module features are composed in `src/app` (Server Actions there): purchase→expense, readiness gate, open defects
  at phase end, stop-plan cost into the comparison form.
- Photos: compressed in the browser, one-time upload token, server checks type/size, unused uploads removed, replaced
  files removed, signed links 10 min.
- **Anonymous read (share link):** the visitor is `anon`, recognized by a header token that SQL hashes; it reads only `share_*_v` views (chosen
  columns, `security_barrier`, gated by `private.share_link()`), never a table, never the service role. A function a view calls is
  EXECUTE-checked on the CALLER, so `anon` is granted exactly the functions the views call (they sit in `private`, not an API schema).
- **The project in use:** `getMyProject()` (one place, cached per request) resolves it from the `rk_project` cookie against the readable active
  projects; the cookie is a preference, never proof of access. Tests that need "one project per owner" roll back any extra they add.
- **Roles and money (0035):** `private.can_write_area(pid, area)` is the ONE table of who writes where; `private.can_read_money(pid)` gates every
  money table, the project row, the audit log, readiness/stop-plan checklists and receipt files. A member without money reads a project only through
  `project_header_v`. Audit triggers must ask "does the project exist?" through `private.project_exists` (a member cannot read the project row).
- **Access in the app (D11 slice 3):** `MyProject.access` says what the user is; a `layout.tsx` with `RequireAccess` guards each folder (money / write /
  owner / area); elements marked `data-write` are hidden by one CSS rule for a read-only page. The database stays the judge: these only say so clearly.
- **A view read by a non-app role** (n8n's `reporting_reader`) must not use security-invoker views inside it (they run with the reader's rights)
  and the reader needs EXECUTE on every function the view calls; give it a schema of its own (`reporting`), never USAGE on `private`.
- Client forms that upload or pre-check do it in `onSubmit` (not the form action) so a refusal keeps the owner's answers.
- **Pages served from the phone (3.20)** do not start under `next dev` (its runtime waits for the live-reload socket): try offline behaviour
  only against a production build (`next build && next start`, `E2E_BASE_URL`).

- **Learning videos, slice 1 (30 Nov, migration 0046):** the owner asked for a video for each phase and item. Decisions: links are
  PROPOSED from a web search (owner's choice) and stay unreviewed until a named engineer approves each one; they ARE shown, labelled
  «فيديو غير مراجَع من مهندس», like the trade packs; the page LINKS OUT to YouTube (no embed: no tracking cookies, no data spent until
  the owner taps, copyright stays with the channel); only YouTube ids are stored and the address is built by the domain; slice 1 =
  the five phases + the items of the four pre-pour lists and the five trade packs (readiness, stop plan and handover later). Nobody
  watched the 30 videos: only title, channel and that they are public were read (YouTube oEmbed, 30 Nov). Flag `videos`.

- **More calculators (1 Dec, migration 0047; FR-MAT-05):** blocks, paint, and cement and sand for mortar. Every size, ratio and
  coverage is typed by the owner (block, can, bag, engineer); openings are an optional field subtracted from the area (owner's
  choice); results round UP to whole blocks, cans and bags, with no waste. Only two numbers are stored, from a named web source and
  unreviewed (owner's choice): mortar dry-volume factor 1.33 and cement bulk density 1505 kg/m³ (ASTM C270; 1440 is the common
  alternative, for the engineer to decide). Without them the cement and sand screen shows no number.

- **Calculator accuracy, slice 1 (1 Dec, no migration; FR-MAT-05, FR-MAT-01):** owner chose (1) an optional «عدد العناصر المتشابهة» on
  concrete and area, and (2) a link from a result to «إضافة بند» pre-filled with material, unit, calculated quantity and source; the
  owner adds the engineer's waste % there and saves (waste lives only in the quantity table). Different-size rows, openings on the
  area and the rebar result are later. Before merging: the line's source carries the calculation and «بمعاملات غير مراجَعة»
  for mortar; tiles take an optional pieces-per-box and go to the table in boxes.

- **Calculator accuracy, slice 2 (1 Dec, no migration):** rows of different sizes (up to 10) on concrete and area, summed; add / remove
  row buttons resend the form without calculating; row 1 keeps the old field names. Openings on the area subtract from the total.
  The rebar result goes to the quantity table in tons WITHOUT waste, and the typed waste % pre-fills the table's waste field (counted
  once); the source marks an unreviewed coefficient.

- **Structural-change warning (1 Dec, no migration; engineering review §5.3):** the review's sentence, word for word, shown (never
  blocking) on the pages of phases 1–3, in the wizard when «إضافة طابق» is chosen, and on the extra-works form. First of the deferred
  slices (owner's choice); project settings (§5.4), pour-log fields (§5.2) and the pack budget (S29) remain.

- **Project design references (1 Dec, migration 0048; engineering review §5.4):** code/specification and version, designing engineer,
  office, drawings reference, last revision date; all optional, typed by the owner, nothing suggested; the code is free text with a
  warning not to present an international code as Libya's. Owner edits, every member reads; own table (projects is money-gated).

- **Pour record (2 Dec, migration 0049; engineering review §5.2):** element type, design grade (typed, no default), inspecting
  engineer and inspection date (not in the future), test results (text, often added later on the pour page). Photos stay in the
  phase photos with a link (owner's choice).

- **3.22 slice 2, pack estimate and contract (2 Dec, migration 0050; design S29.2):** per pack and phase, the owner's estimate
  (money) and one of the project's contracts (weak reference). An estimate only: not a budget line, finance untouched. Read with money
  access, written by the owner.

## Rejected / failed approaches
- SECURITY DEFINER RPCs for checklists (violates the 0004/0006 rule) → triggers + flags instead.
- Overloading `update_phase_schedule` with a defaulted extra parameter (ambiguous API call) → drop and re-create.
- Pre-filling engineering values (waste %, curing days, rebar per-diameter tables) → owner-typed or unreviewed data.
- Marking a readiness/stop template item "approved" without a named reviewer → DB check forbids it.
