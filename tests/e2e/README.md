# End-to-end tests (week-1 tasks 15 and 16)

The tests drive a real Chromium browser at a phone's screen size (Pixel 7) through the app.

`journey.spec.ts` (task 15):

1. **Owner journey** (NFR-USE-02; FR-ID-01, FR-PRJ-01, FR-FIN-02, FR-DSH-01): sign up, the first-project wizard,
   the dashboard, a quick expense, and back to the dashboard (spent = money spent before the app + the new expense;
   the "record your first expense" prompt disappears). Every page is checked for sideways scrolling.
2. **Stranger test** (NFR-SEC-01): a second new account lands on its own empty wizard and never sees the owner's
   project. Then, signed in as the stranger with the public key only (what any browser can do), it tries to read
   `projects`, `phases`, `expenses` and `budget_summary`, to record an expense with `create_expense`, to insert into
   `expenses` directly, and to rename the project. Everything must be refused or empty, and the owner's data must
   be unchanged afterwards.

Checked on 17 Nov 2026 that the stranger test really catches a leak: with the stranger signed in as the owner by
mistake, it fails with "stranger can read projects".

`photos.spec.ts` (FR-DOC-02, NFR-SEC-03): a 4032x3024 JPEG is compressed in the browser (stored smaller, 1600 px), without downloading the HEIC converter; the signed link works and a tampered one does not; a stranger can neither list, download, link, upload nor delete the owner's files (the owner can); delete asks first and removes the file. HEIC: set `E2E_HEIC_FILE` to a real iPhone photo kept OUTSIDE the repository; skipped otherwise. The tests remove their own stored files (Supabase refuses to delete files with SQL).

`documents.spec.ts` (FR-DOC-01): PDF and PNG stored as they are; a Word file and a PDF over 10 MB refused in the browser; a form missing a field leaves NO file in storage; the signed link returns the PDF; the phase page lists only that phase's documents; a stranger reaches nothing while the owner can; delete asks first and removes the file.

`concrete.spec.ts` (FR-QLT-04, FR-QLT-05; needs migration 0030): the dashboard shows no reminder; from the current phase, an empty log and the form, which says the dates are the engineer's; a pour without supplier and quantity, and a curing date before the pour, are refused and keep the values; the design's 30 m³ pour with its six cubes, mix reference and delivery note, then an 18 m³ pour: total 48 m³, two pours; the late curing reminder shows in the log and the dashboard until «تمّ»; deleting a pour asks first and the total follows; the done moment and the deletion are audited; a stranger can neither read nor change a pour.

`defects.spec.ts` (FR-QLT-06, FR-QLT-07; needs migration 0029): the dashboard shows no open defect; from the current phase, the empty list and the form (the phase pre-selected); a defect without a title is refused and keeps its values; a defect with place, responsible, high priority, due date and a photo is saved and shown through a signed link; the list and the dashboard count one open; finishing the phase lists it, saves nothing until confirmed, then logs the confirmation; «بدء المعالجة» and «إغلاق العيب» date the states; a checklist item with a problem opens a defect filled from it and linked; a stranger can neither read, change, nor get a link to the photo.

`stop-plan.spec.ts` (FR-DEC-04; needs migration 0028): from the current phase, the stop plan page says the engineer decides where to stop; creating it gives eight unreviewed items; an item that is not a measure takes no cost, and a negative cost is refused; 1,200 + 800 with a 500 marked «لا ينطبق» total 2,000; the stop scenario form starts «الحماية» at 2000 and says it came from the plan; the phase page shows 3 of 8 reviewed; the cost change is audited; a stranger can neither read nor create the plan.

`readiness.spec.ts` (FR-PRJ-05; needs migration 0027): the dashboard row says the readiness list is not created; creating it gives five unreviewed items for a new build (no structural assessment); starting a phase lists the gaps and saves nothing until the owner confirms, then logs the confirmation with the five gaps; the owner records the items (one missing), and the dashboard shows it; with every item available or not applicable, a phase starts without the question and nothing extra is logged; a stranger can neither read nor create the list.

`checklist-photos.spec.ts` (FR-QLT-01; needs migration 0026): the list marks «فحص التسليح» as needing a photo; «سليم» without one is refused in the page, nothing is uploaded and the chosen answer stays; with the photo it is saved compressed in the project's checklists folder and shown again through a signed link; a new photo replaces the old file; the database refuses removing the photo of a sound item that requires one; a stranger can neither download the photo nor get a signed link to it.

`checklists.spec.ts` (FR-QLT-01, FR-QLT-02; needs migration 0025): from a phase, an empty list of checklists with the engineer note; a nameless checklist is refused; a named one is copied from the unreviewed template (four items, none checked); an item without a result is refused; a problem is saved with its note, who fixes it and the re-inspection date; the other three items complete the checklist (a problem does not block it); the phase page counts it complete; four audited checks; the owner can neither reopen nor delete it directly; a stranger can neither read nor check it.

`quantities.spec.ts` (FR-MAT-01..03, FR-FIN-03; needs migration 0024): the dashboard row opens the empty quantity table; a refused line keeps its values; a line of 5 t with 10% waste allows 5.5 t; buying 3 t at 4,000 makes exactly one 12,000 materials expense, linked back to the purchase; buying 2.8 t more asks first (5.8 > 5.5), saves nothing until the owner confirms, then logs the confirmation and shows the warning on the materials tab and the dashboard; an unused line can be deleted, one with purchases cannot; a stranger can neither read the table nor call record_purchase.

`calculators.spec.ts` (FR-MAT-04, FR-MAT-05; needs migration 0023): the «المواد» tab opens the materials home; the rebar calculator refuses wrong inputs and keeps them, then gives the design example (16 mm × 12 m × 50 bars = 948 kg, 18.96 kg per bar, 600 m) with the coefficient marked unreviewed; «تعديل المدخلات» brings the values back, and 5% waste with 4,000 LYD a ton gives 996 kg and 3,982.222 LYD; concrete volume 10 × 8 × 0.15 = 12 m³; 13.5 m² of 60 × 60 cm tiles = 38 tiles; a missing field is reported; a user can read the coefficient but not change it.

`contracts-edit.spec.ts` (3.16 deepening; needs migrations 0031 and 0032): editing a contract starts from its saved values, a zero value is refused and keeps what was typed, then the new title, value (95,000) and scope are saved and the summary follows, and the audit log keeps the old 90,000; editing an unpaid installment starts from its saved values, a retained part above the amount is refused, then 32,000 with 3,200 retained is saved; a paid installment has no edit link and its edit address goes back to its page; an extra work linked to the contract when it is recorded, and another linked from its row, show on the contract page as «معتمدة 2,000 · مقترحة 1,000 د.ل» without changing its numbers; unlinking takes it off; a stranger can neither change contracts, extra works nor payments. Run on staging on 21 Nov 2026: all passed.

`payments.spec.ts` (FR-FIN-09; needs migrations 0031 and 0032): a 30,000 payment with 3,000 retained, tied to a phase that is not done and has no photo, shows «بانتظار اعتماد المرحلة» with what is missing; confirming without the tick is refused and saves nothing; after the tick it makes ONE 27,000 expense and the contract shows 27,000 paid and 63,000 remaining; releasing the retained part asks first (a phase is not done), then makes a second 3,000 expense and the contract shows 30,000 paid; the audit log holds both confirmations, the first with its two gaps; undoing the release and then the payment each asks first and deletes its expense; a payment not tied to a phase needs no tick; a fully retained payment makes no expense; a payment whose phase is done and has a photo shows «مستحقة», needs no tick and logs no warning; a stranger can neither pay nor release nor read payments. Run on staging on 21 Nov 2026: all passed.

`contracts.spec.ts` (FR-FIN-08, FR-FIN-09; needs migration 0031): the budget row is a link to the empty contracts list; a contract with a zero value is refused and keeps its values; the design's S17.2 contract (90,000 with a cleanup clause) shows «المدفوع: 0 · المتبقي: 90,000»; a first installment of 30,000 with a 3,000 retained part typed by the owner; a retained part above the payment is refused and keeps the values; a second installment tied to a phase leaves 45,000 unscheduled; a schedule above the contract value shows a warning and is stored, never refused (D2), and deleting the payment removes it; the list and the budget row show the contract; deleting the contract asks first and takes its payments, both audited; a stranger can neither read nor change contracts and payments. Run on staging on 21 Nov 2026: both tests passed (47 s).

`extras.spec.ts` (FR-FIN-10, FR-FIN-11; needs migration 0022): a proposed extra work counts nowhere; approved ones come out of the 45,000 contingency first; past it, S15.1 warns the contingency is used up and the expected cost is 455,000; S15.2 shows what is used and left; a rejected work changes nothing; deleting gives the contingency back; every change is audited; a stranger can neither see nor change extra works.

`budget.spec.ts` (design S15.1, S15.2, FR-FIN-11; needs migration 0021): the dashboard leads to the budget, whose figures match the dashboard; a phase gets an allocation, and 70,000 spent on 60,000 shows «116%» and the 10% warning on S15.2 and S15.1; an allocation above the budget is a warning, not a refusal; clearing a field removes the allocation; changes are audited; a stranger can neither see nor change allocations.

`currency.spec.ts` (3.18, FR-FIN-04; needs migration 0020): the reference rates log keeps the newest rate per currency; a quick expense in dollars starts with that rate, shows the LYD amount computed (not typed) and the list shows «1,000 USD بسعر 7.25»; the dashboard totals in LYD; editing the rate recomputes the expense, a newer rate in the log does not; a stranger can neither see nor change the rates.

`decision.spec.ts` (design S18, FR-DEC-01/02/03/05; needs migrations 0017-0019): with the cash of S16 and an expired quote in S24, the comparison shows the 30-day balance, the expired quote and «ناقص» before any figure; after the figures, each scenario's now/later costs, 30-day balance or shortfall and total match a calculation done by hand; a % out of range is refused; the S18.2 checklist is saved and audited; a stranger can neither see nor change it.

`prices.spec.ts` (design S24, FR-MAT-08, FR-MAT-10; needs migration 0018): prices and quotes are grouped by material and unit with the latest first; «إضافة تحديث للسعر» starts on the same material; a quote expiring within 7 days and an expired one are marked; an expiry date on a price paid is refused and the form keeps its values; deleting asks first and is audited; a stranger can neither see nor change the prices.

`cashflow.spec.ts` (design S16, FR-FIN-06, FR-FIN-07; needs migration 0017): the current liquidity is the wizard's available figure minus later expenses; obligations and expected income give the 30-day balance; income that arrives after an obligation does not cover it (a shortfall is shown); an overdue obligation is flagged; deleting asks first and is audited; a stranger can neither see nor change the movements.

`share-link.spec.ts` (FR-ID-04, UC-28; needs migration 0033): from «المزيد» to the share screen; a link with no section is refused; two links are made (everything for 7 days, and the phases only for 14) and each is shown once with its address and never again after a reload; the list shows each with its name, status, days left and sections; a visitor with NO account opens the first and sees the project name with «للقراءة فقط», the phases with their task counts and progress, the pre-pour checklist with its four items «لم يُفحص بعد» and its «قالب غير مراجَع», the defect, the pour with 30.000 م³ and the total, the note that photos are not shared, and NOTHING of the contract, the expense, the budget or the owner's phone; no bottom bar, no image, no button or form; the page is not indexed and sends no referrer; the phases-only link shows no other section; a wrong, a short, a long and a made-up token give the SAME page; through Supabase's gateway the token header really reaches the database (the views answer with it and are empty without it or with a wrong one), no table (projects, expenses, contracts, shared_reports, audit_log...) is readable or writable by the visitor, and the share functions are not an API endpoint; cancelling a link stops it at once, a cancelled link has no cancel button, the other link still works, and the audit log has two «created» and one «revoked» with no token or hash in it; a stranger can neither read, cancel nor make links of another project. Run on staging on 21 Nov 2026: all passed.

`report-export.spec.ts` (FR-FIN-05 deepening; no migration): a period between two dates in the report includes both days (the 15th alone gives that one expense, the 14th to the 15th keeps it, the 16th to the 20th and the 10th to the 14th are empty); an end before the start, or one date only, shows the reason and the report is plainly «كل الفترات», never a wrong period; the same period narrows the expenses list filter and wrong dates are said there too; in print mode the print button, the CSV link, the form and the bottom bar are hidden, the page is dark on white and carries the «الفترة · طُبع في» line; the CSV file has the UTF-8 mark, the title, the period, the plan columns only for «كل الفترات», the phase rows and a total row equal to the screen (14,100), and for the 15th alone no plan columns and a total of 300; wrong dates give 400; without a session the file is not served and a stranger's file holds none of the owner's data. Run on staging on 21 Nov 2026: all passed.

`expense-report.spec.ts` (FR-FIN-05): opened from the expenses list; totals by type and by phase add up to every expense; «كل الفترات» compares each phase with its allocation (123% and the 10% warning); «الشهر الماضي» shows only that month without the allocation, and says why; an unknown period falls back to «كل الفترات».

`expense-filter.spec.ts` (design S13.2, FR-FIN-05): search by name or supplier, period, phase and type narrow the list; the results card totals all matching expenses; no match has its own message; «مسح التصفية» goes back; a hand-made address with odd characters is cleaned, never an error.

`expense-edit.spec.ts` (decision of 19 Nov 2026, FR-SYS-03; needs migration 0016): the owner opens an expense from the list and edits it, and the audit log keeps the old and the new values; a refused edit keeps the typed values; deleting asks twice, then removes the expense and its receipt photo, and the audit log keeps the old values; a stranger can neither open, edit nor delete it.

`receipt.spec.ts` (UC-07, FR-DOC-02): a quick expense with a receipt photo stores a compressed JPEG in the project's receipts folder and the list opens it through a signed link; a refused form uploads nothing and keeps the chosen type; an expense without a receipt is unchanged; a stranger cannot download the receipt. A receipt that cannot be uploaded (the browser's storage request is blocked) keeps the owner's answers and the photo, and saving again works; this test fails without the `onSubmit` fix of 21 Nov 2026.

`quick-expense-timing.spec.ts` (task 16, NFR-USE-03): checks that the quick expense asks for **at most three required
answers**, then records several quick expenses in a row and measures how long the **app** makes the owner wait:

| Measure | From | To |
|---|---|---|
| open | tap «إضافة مصروف سريع» on the dashboard | the form is ready (save button enabled) |
| save | tap «حفظ المصروف» | «تم حفظ المصروف» is shown |
| list | tap «عرض المصروفات» | the expenses list is shown (S13.1; since 18 Nov, before that: back to the dashboard) |

The robot types instantly, so these numbers are the app's share only. The first round is a warm-up and is left out
of the medians. The test does not fail on time: the threshold is agreed with the supervisor (requirements spec).
Once agreed, `E2E_QUICK_EXPENSE_MAX_MS` makes it fail when the median open + save is above it. Results are printed
and written to `test-results/quick-expense-timing.json`.

### Results, 17 Nov 2026 (phone size, staging database in Frankfurt, 8 rounds)

| Where the app ran | open (median) | save (median) | open + save (median) | open + save (worst) |
|---|---|---|---|---|
| **Vercel site** (`fra1`, next to the database) | 382 ms | 437 ms | **826 ms** | 1,384 ms |
| Production build on a laptop (database far away) | 277 ms | 943 ms | 1,215 ms | 1,257 ms |

The Vercel numbers are the ones that matter: there the server sits next to the database. They were measured from
one laptop on one network; a phone on a slow mobile connection will wait longer. Dev mode (`npm run dev`) is slower
still and is not a measure of the real app.

### The person's share (measure by hand with the supervisor)

The app's share is under a second; most of the real time is the owner reading and typing. To measure it, ask 3 to 5
people who have not used the app to record one expense on their own phone, on the Vercel site, signed in to a test
account with a project:

1. Start the stopwatch when they tap «إضافة مصروف سريع» on the dashboard.
2. They type a name, an amount, and choose a type (the three required answers). Nothing else.
3. Stop when «تم حفظ المصروف» appears.

Note each time and any hesitation. The median of these times, compared with the threshold agreed with the
supervisor, is the result for NFR-USE-03.

## Run

Needs `.env.local` pointing at the **staging** project (the same two public values as the dev server).

```bash
npx playwright install chromium   # once per machine (about 300 MB; set PLAYWRIGHT_BROWSERS_PATH to keep it off C:)
npm run test:e2e                  # starts `npm run dev` if nothing is running on port 3000
```

Against a deployed site: `E2E_BASE_URL=https://... npm run test:e2e`. The Vercel site is behind Vercel's sign-in, so
also set `E2E_VERCEL_SHARE_URL` to a temporary share link (Vercel dashboard → the deployment → Share). The link
expires; never commit it. More rounds: `E2E_TIMING_ROUNDS=10`.

## Test accounts

Each run creates **three accounts on staging** (two for the journey, one for the timing), named `حساب اختبار آلي`,
with phone numbers `09500XXXXX` and random passwords that are never printed. They are not deleted automatically,
because the app has no server-side key (rule R8). Delete them with
[`scripts/e2e-cleanup.sql`](../../scripts/e2e-cleanup.sql) in the staging project's SQL editor. Never run these
tests against a production database.

Not in CI yet: the run needs the staging values as GitHub secrets and creates accounts on every pull request
(team decision, change register 17 Nov 2026).

`projects.spec.ts` (FR-ID-05, FR-ID-07; needs migration 0034): a new owner's first project is «المفتوح الآن» in «مشاريعي»; a second is added from there through the same wizard and becomes the open one; a new sign-in with two projects starts from the list, opening a project makes it the open one and the choice survives other pages and a reload; archiving asks first (declining changes nothing), the archived project has no «فتح» button and can be restored; with five active the add button is gone, the wizard sends back to the list, the sixth is refused by the database itself (code 54000) and a restore is refused with its own message until one is archived; signing out forgets the choice; a stranger sees none of these projects, cannot read them and cannot archive them. Run on staging on 21 Nov 2026: all passed.

`members.spec.ts` (FR-ID-03, FR-ID-08; needs migration 0035): the owner makes a project with a task, a defect, a contract and an expense; from «المزيد» he opens «أعضاء المشروع» (empty), and the invitation is refused for a wrong phone, a missing role, a valid number with no account and his own number, then accepted for the engineer (the list shows the engineer with «لا يرى المال» and never a phone or an identity number; a second invitation says he is already a member); with the PUBLIC key as the engineer: the project is seen through the header view (no budget columns) and not the project row, tasks, defects and phases are read, expenses, contracts, payments, budget, prices and the audit log come back empty, he writes a task and a defect, a contract is refused (42501) and a phase and the project change nothing, he lists no members and cannot invite; his «مشاريعي» shows the project as «مدعو · مهندس» without «فتح» or «أرشفة»; the owner lets him see money: he reads expenses and contracts and the project row but still cannot write a contract, and «فتح» appears; the owner takes money back and makes him a contractor: the audit log holds one «member_added» and two «member_changed» without a phone, and he writes a task but not a pour; removing the member asks first (declining keeps him), then he loses the project at once; a stranger sees none of it and cannot invite (same answer as «no account»). Run on staging on 22 Nov 2026: all passed.

`member-experience.spec.ts` (FR-ID-03, FR-ID-08, FR-ID-09; needs migrations 0035 and 0036): a project with a task, a defect, a contract and an expense, an engineer and a contractor invited with money off; the ENGINEER without money lands on a technical dashboard («دورك: مهندس», progress, next step, phases, defects, concrete, quantities) with no amount, no «المصروفات»/«الجاهزية» and no «المصروفات» tab; fourteen screens (expenses, budget, contracts, cash flow, prices, rates, decision, readiness, stop plan, the owner's members and share, the phase schedule, a new quantity item) each answer «هذه الشاشة ليست لك» with the right reason; «المزيد» lists no budget, members, share link or prices, the phase page shows the schedule row without a link and without the stop plan; his own screens (new defect, concrete, checklist, photo, document, the lists, materials) stay open; «مشاريعي» marks the project «مدعو · مهندس» with «فتح» and «مغادرة» but no «أرشفة»; the CONTRACTOR opens a new defect and photo but «ليس من صلاحيات دورك» for concrete, checklist and document; when the owner lets the engineer see money he gets the full dashboard and the «المصروفات» tab without «إضافة مصروف سريع», reads the expense and the contract, the add buttons («إضافة مصروف», «إضافة عقد», «تعديل العقد», «إضافة دفعة») are hidden, the new-expense screen says it is the owner's, and with the public key a contract insert is refused (42501); the engineer leaves from «مشاريعي» (declining keeps him), the project and its money are gone for him, and the owner's audit log holds one «member_left» without a phone while «أعضاء المشروع» still lists the contractor; signed out, five guarded screens (expenses, members, contracts, a new pour, the share page) send to sign-in and not to an error, and a made-up public share link still shows the plain «هذا الرابط غير صالح» page (added after the first full run found the share page broken by a layout guard). Run on staging on 22 Nov 2026: all passed.

`weekly-report.spec.ts` (FR-NTF-03/05; needs migration 0037): the owner opens «المزيد» → «التقرير الأسبوعي» (no message sent yet, Friday by default); switching it on without an email is refused with the answers kept, a wrong email is refused, a good one with spaces and capitals is saved clean with Thursday, and after a reload everything is there with «آخر تعديل»; the database holds exactly that (channel email); the app's own role cannot read `weekly_report_v` nor write the log (42501); switching it off keeps the email; an engineer allowed to see money has no report row in «المزيد», gets «هذه الشاشة ليست لك» on `/weekly-report`, and with the public key reads no settings or log and changes nothing. The sending itself is n8n's and is tried by the team (`n8n/README.md`, step 5); the view and the log function are tried in `tests/db/rls_0037.test.sql`. Run on staging on 22 Nov 2026: all passed.

`stock.spec.ts` (FR-MAT-07, 3.23 slice 1; needs migration 0038): a line «رمل» of 10 m3 with 10% waste and 12 bought, an engineer and a contractor with money off; the OWNER opens «المواد» → «جرد المتبقي» («جُرد 0 من 1», «لم يُجرد بعد»), a «-1» is refused, «0.5» is saved: consumed 11.5 m3 against an allowed 11 m3 with the warning «استُهلك فوق المسموح بـ 0.5 م3», the surplus suggestion, one row in the history, and back on the list «جُرد 1 من 1» with «بند واحد استُهلك فوق الكمية المسموحة»; the ENGINEER sees no consumption, allowance or LYD («المقارنة بالمشتريات تظهر لمن يرى المال»), counts 2, sees «حذف» only on his own count («أنت») and deletes it; the CONTRACTOR reads the history with no form and no «حذف», and with the public key `record_stock_count` is refused (42501). No sideways scroll. Run on staging on 22 Nov 2026: all passed.

`handover.spec.ts` (FR-PRJ-06, 3.23 slice 2; needs migrations 0038 and 0039): three phases in progress and a line «رمل» on the first, an engineer and a contractor with money off; the OWNER opens «قائمة التسليم» from the phase page («لم تُنشأ بعد»), creates it (five items «لم يتم», «قالب غير مراجَع من مهندس»), marks one «تم» (1 من 5), then picks «مكتملة»: one warning lists «قائمة التسليم لم تكتمل (1 من 5)» and «لم يُجرد: رمل» with a link to the list, the phase stays in progress until «أؤكد إنهاء المرحلة رغم نقص التسليم أو الجرد» is ticked, then `phase_closing_checks` holds incomplete_confirmed with those two gaps and the audit log one `close_confirmed_without_handover`; the ENGINEER creates and completes the list of the second phase («اكتملت قائمة التسليم.»), and the owner finishes it with no question, recorded complete with no gaps; the CONTRACTOR reads a list without item links, sees no «إنشاء قائمة التسليم» on the third phase, and `create_handover_checklist` with the public key is refused (42501). No sideways scroll. Run on staging on 22 Nov 2026: all passed.

`offline.spec.ts` (3.20, FR-FIN-02, NFR-REL-01; no migration; **needs a production build**: run with `E2E_BASE_URL` pointing at `next build && next start` or the Vercel site; skipped with the dev server, whose runtime waits for its live-reload connection before a page served from the phone can start): the owner opens «مصروف سريع» with a signal, the service worker keeps it and «حالة المزامنة»; with the browser offline the page reloads from the phone, an expense is saved («حُفظ على الجهاز»), «حالة المزامنة» shows «بانتظار الاتصال», «تغيير واحد» and the row «معلق · محفوظ على الجهاز»; in a second tab signing out asks «مصروف واحد محفوظ على هذا الجهاز…» and declining keeps the user signed in; back online the expense is sent by itself, «آخر مزامنة ناجحة» appears and the database holds exactly one expense with today's date; the same expense put back on the phone (same client_op_id) is removed after sending and still one expense exists; an expense with a phase of no project is refused, shown «مرفوض» with «المرحلة المختارة لم تعد في هذا المشروع.» and «مصروف واحد رفضه الخادم», then deleted; slice 2: an expense with a receipt photo saved offline shows «مع صورة الفاتورة» on both screens, and back online it is sent with its photo (the expense has a `receipt_path` in its project's receipts folder and the file downloads). Run on staging (production build) on 23 Nov 2026: passed.

`settings-extras.spec.ts` (S04.1, FR-FIN-10; no migration): from «المزيد» the owner opens «الإعدادات»: Arabic, LYD, dark, «قريبًا» for task and payment notifications and sync, the weekly report row «متوقف» opening its screen, sign out, «العودة» back to «المزيد», no sideways scroll; an extra work is added, edited in every field (title, value, note: no question for a proposed one), approved, then its value changed: a confirmation box appears, nothing is saved (the database still has the old value) until «أفهم ذلك وأريد الحفظ» is ticked, then the new value shows and the audit log holds the update from 4,500 to 6,000; an engineer allowed to see money reads the extra work without the «تعديل» button, gets «هذه الشاشة ليست لك» on its edit screen, and has no weekly report row in his settings. Run on staging on 22 Nov 2026: all passed.

