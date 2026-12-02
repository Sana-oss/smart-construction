# تدقيق المساعد الذكي قبل ترقيته إلى «وكيل تفاعلي» (المرحلة 1: تدقيق وخطة فقط)

**الحالة:** 2 ديسمبر 2026. كُتب التدقيق قبل أي تغيير في الكود. **قرار المالك في اليوم نفسه:** «ابدأ بالمرحلة أ، والمساعد يبقى للقراءة فقط»، فالقرار 1 في القسم 11 حُسم (قراءة فقط حتى التسليم)، وبُنيت المرحلة أ (انظر سجل التغييرات، 2 ديسمبر). ثم قرر المالك في اليوم نفسه «ابدأ بالمرحلة ب (الجولة المرشدة بلا مكتبة)»، فحُسم القرار 5 (جولة بلا مكتبة)، وأُخذ في القرار 7 مفتاح خاص `tour` للجولة، وبُنيت المرحلة ب. بقية القرارات معلقة.
**المتطلبات المعنية:** FR-KNW-01 إلى FR-KNW-05، وFR-SYS-05، وNFR-SEC-05، وNFR-REL-02. **القواعد:** R2، R5، R6، R7، R8، والقراران D2 وD11.
**المصادر التي قُرئت:** `CLAUDE.md`، `docs/ai_scope.md`، `docs/system_architecture.md`، `docs/requirements_specification.md`، `docs/project_change_register.md` (قيود 27 و28 نوفمبر)، `docs/graduation_project_master_reference.md` (القسم 17)، والكود في `src/` والترحيلات `0001`–`0050`.

> الغرض: وصف ما هو موجود فعلًا، وما يطلبه موجز الترقية، وأين يتعارضان مع قواعد المشروع، ثم خطة مرحلية تبدأ بشريحة قراءة فقط.

---

## 0. الخلاصة في سطور

1. **المساعد الحالي ليس OpenAI.** هو سلسلة نماذج مجانية من عدة مزوّدين (Groq ثم Gemini …) عبر واجهة متوافقة مع OpenAI (`/chat/completions`) بطلبات HTTP عادية بلا مكتبة. لا يوجد استعمال لـResponses API ولا لأي SDK.
2. **لا يستدعي أدوات، عن قرار مسجَّل** (28 نوفمبر): «ورقة حقائق ثابتة بدل استدعاء الأدوات، لأن النماذج المجانية لا تستدعي الأدوات بثبات». موجز الترقية يعكس هذا القرار.
3. **سؤال واحد وإجابة واحدة بلا ذاكرة محادثة** (قرار S32.2)، بلا بث (streaming)، عبر Server Action واحد.
4. **القاعدة R7 و`ai_scope.md` §3 تمنعان صراحة الكتابة:** «لا يكتب في أي بيانات، ولا ينفّذ إجراءات نيابة عن المالك». أي أداة كتابة تحتاج قرار المالك وتسجيله في سجل التغييرات قبل أي كود.
5. **التوجيه إلى الشاشة المناسبة داخل النطاق أصلًا** (`ai_scope.md` §2، FR-KNW-03)، ولم يُبنَ. هذا هو المدخل الآمن للترقية.
6. **الموعد:** آخر بدء لميزة جديدة 13 ديسمبر، وآخر دمج 20 ديسمبر، وتجميد الميزات 31 ديسمبر (المرجع، القسم 17). الوقت يكفي لشريحة قراءة فقط صغيرة، لا لوكيل يكتب.
7. **التوصية:** شريحة أولى «دليل التطبيق + سجل الشاشات + زر افتح الشاشة» بلا ترحيل وبلا مكتبة جديدة وبلا تغيير المزوّد. والكتابة، إن قررها المالك، تكون **بتعبئة النموذج الموجود مسبقًا والمستخدم يضغط «حفظ» بنفسه** (كما يفعل الإدخال بالصوت اليوم)، لا بتنفيذ يقوم به النموذج.

---

## 1. البنية الحالية

### 1.1 مسار السؤال من الشاشة إلى النموذج

```
/assistant (src/app/assistant/page.tsx, Server Component)
  └─ AssistantScreen (knowledge/ui, 'use client', useActionState)
       └─ askAssistantAction (src/app/assistant/actions.ts, 'use server')
            ├─ getSignedInUserId()                 identity
            ├─ getMyProject()                      projects   (المشروع من الجلسة/الكوكي، لا من المتصفح)
            ├─ isFeatureEnabled('assistant')       platform   (R6)
            ├─ getAssistantFacts(project, today)   dashboard  (L3 يقرأ المال والمواد والجودة)
            └─ answerQuestion(...)                 knowledge  (ui/assistant-service.ts)
                 └─ askAssistant(deps, input)      knowledge/application/ask-assistant.ts
                      ├─ listApprovedEntries()     infra/supabase-kb-store.ts   (kb_entries المعتمدة، بجلسة المستخدم)
                      ├─ buildAssistantPrompt()    domain/assistant.ts          (خالص، مختبر)
                      ├─ aiAssistantModel(userId)  infra/ai-assistant.ts → platform/ai/openai-compatible.ts → chain.ts
                      ├─ checkAnswer()             domain/assistant.ts          (حارس الأرقام والاستشهادات)
                      └─ writeAssistantLog()       infra/supabase-assistant-log.ts (assistant_logs، بجلسة المستخدم)
```

- **لماذا يُركَّب في طبقة التطبيق:** `knowledge` في المستوى L2 ولا يحق له قراءة `finance` أو `materials` (R2)، فيكتب `dashboard` (L3) ورقة الحقائق ويُعطيها له.
- **الطبقات داخل الوحدة سليمة:** `domain/` خالص (لا شبكة ولا قاعدة)، و`application/` يعتمد على منافذ (`AssistantDeps`)، و`infra/` يربطها بـSupabase وبالسلسلة.

### 1.2 المزوّد والنموذج

| البند | الواقع في الكود |
|---|---|
| البروتوكول | `POST {BASE_URL}/chat/completions` بـ`fetch`، `temperature: 0`، `max_tokens: 1500`، رسالتان: system وuser (`platform/ai/openai-compatible.ts`) |
| المزوّدون | حتى تسعة بالإعدادات: `AI_CHAT_*` ثم `AI_CHAT_2_*` … `AI_CHAT_9_*` (BASE_URL، API_KEY، MODELS)؛ المختار في سجل 27 نوفمبر: Groq وGemini وMistral وOpenRouter وNVIDIA NIM وغيرها، **كلها مجانية** |
| ترتيب المساعد | `AI_ORDER_ASSISTANT` (في الإنتاج `1,2`: Groq ثم Gemini ثم البقية احتياطًا) |
| المكتبات | لا SDK لأي مزوّد. `package.json` لا يضم `openai` ولا `ai` ولا غيرهما |
| الأسرار | متغيرات خادم فقط، ليست `NEXT_PUBLIC_*` (R8)، ولا تُكتب في السجل |
| الحدود | حد لكل مستخدم في الساعة (`AI_USER_HOURLY_LIMIT`، افتراضي 60) في ذاكرة الخادم (تقريبي، ليس حدًا أمنيًا)؛ انتظار كلي 25 ث، والمحاولة 12 ث؛ النموذج الفاشل «يرتاح» 1–10 دقائق |
| التحويل الصوتي | `AI_STT_*` (Whisper) للإدخال بالصوت فقط |

### 1.3 التعليمات (system prompt)

في `buildAssistantPrompt` (`knowledge/domain/assistant.ts`): تسع قواعد عربية ثابتة: الإجابة من «بيانات المشروع» و«المعلومات المعتمدة» فقط؛ نقل الأرقام حرفيًا بلا حساب؛ عبارتان ثابتتان («لا توجد هذه المعلومة…» و«أجيب فقط عن مشروع البناء هذا…»)؛ لا قيمة هندسية إلا من مدخل معتمد؛ الاستشهاد بـ`[K1]`؛ أقل من 120 كلمة؛ والسؤال محاط بـ`<<< >>>` ويُعامل بيانات لا أوامر (ai_scope §6.7).

### 1.4 الذاكرة والحفظ

- **لا ذاكرة محادثة.** كل طلب مستقل (S32.2). الشاشة تحفظ آخر رد في حالة React فقط.
- **السجل:** جدول `assistant_logs` (ترحيل 0042): `project_id`، `user_id` (يختمه محفّز)، `task` (قيد: `'assistant'` فقط)، `question`، `answer`، `kb_entry_ids`، `provider`، `model`، `outcome` (قيد: answered / no_approved_info / refused / unavailable / limited). RLS: كل مستخدم يقرأ ويكتب صفوفه فقط في مشروع هو عضو فيه؛ لا تعديل ولا حذف. اختبار `tests/db/rls_0042.test.sql`.

### 1.5 البث ومعالجة الأخطاء

- **لا بث.** Server Action يعيد الرد كاملًا (`useActionState`، حالة `pending`).
- **الأخطاء:** سؤال قصير/طويل → `invalid`؛ لا نموذج أجاب أو رُفضت كل الإجابات → `unavailable` وتُعرض **ورقة الحقائق نفسها بلا ذكاء اصطناعي**؛ حد الساعة → `limited`؛ فشل قراءة المدخلات → يكمل بالحقائق وحدها؛ فشل السجل → لا يُخفي الإجابة (NFR-REL-02 محقق).
- **الحارس:** كل رقم في الإجابة يجب أن يكون في الورقة أو المدخلات أو السؤال، وإلا رُفضت وجُرّب النموذج التالي. استشهاد بمدخل لم يُعطَ يرفض الإجابة.

### 1.6 الاختبارات الموجودة

`knowledge/domain/assistant.test.ts`، `application/ask-assistant.test.ts`، `dashboard/ui/assistant-facts.test.ts`، `platform/ai/chain.test.ts`، `tests/db/rls_0042.test.sql`، ورحلة `tests/e2e/assistant.spec.ts` (نجحت على التجربة).

---

## 2. قدرات المساعد الحالية

| يفعل | لا يفعل |
|---|---|
| يجيب عن سؤال واحد عن المشروع من ورقة حقائق: الاسم، اليوم، نسبة الإنجاز، المرحلة الحالية، كل مرحلة بحالتها وتواريخها، العيوب المفتوحة؛ ولمن يرى المال: الميزانية، المصروف، المتبقي، النسبة، الاحتياطي، تجاوز الميزانية، تقدّم كل مادة | لا يتذكر الأسئلة السابقة |
| يشرح المدخلات المعتمدة من `kb_entries` ويستشهد بها (المراجع والتاريخ والمصدر) ويضيف «لا يحل محل المهندس المسؤول» | لا يستدعي أدوات ولا يقرأ صفوفًا مفردة (مصروف بعينه، مورد، ملاحظة) |
| يرفض ما خارج المشروع والنصيحة المالية أو القانونية والحكم على السلامة | لا يوجّه إلى شاشة ولا يعطي رابطًا |
| يحترم D11: العضو بلا صلاحية المال لا يُرسل له سطر مال ولا مواد | لا يكتب ولا يقترح كتابة |
| يُطفأ بمفتاح `assistant` (الصفحة وسطر «المزيد» يختفيان) | لا يعرف كيف يُستعمل التطبيق (لا دليل للشاشات) |

ميزة قريبة للمقارنة: **الإدخال بالصوت** (`finance/application/voice-fill.ts`، FR-FIN-13): النموذج **يقترح** حقول المصروف السريع، والدومين يفحص الاقتراح، والمالك **يراجع ويحفظ بنفسه**. هذا هو النمط الموجود فعلًا لـ«اقتراح كتابة مع تأكيد بشري» دون خرق R7.

---

## 3. إجراءات التطبيق الموجودة فعلًا (Server Actions)

كل إجراء يأخذ المشروع من الجلسة (`getMyProject`) لا من المتصفح، ويكتب بجلسة المستخدم تحت RLS. هذه القائمة هي المرشحة الوحيدة لأي «أداة كتابة» مستقبلًا؛ **لا يُبنى مسار كتابة موازٍ لها**.

| الوحدة / المكان | الإجراءات |
|---|---|
| finance (`ui/actions.ts`) | `createExpenseAction`، `updateExpenseAction`، `deleteExpenseAction`، `prepareReceiptUploadAction` |
| finance (budget / cashflow / rates) | `saveAllocationsAction`؛ `addMovementAction`، `deleteMovementAction`؛ `addRateAction`، `deleteRateAction` |
| finance (contracts / extras) | `addPaymentAction`، `updatePaymentAction`، `deletePaymentAction`، `deleteContractAction`؛ `addExtraAction`، `updateExtraAction`، `setExtraStatusAction`، `setExtraContractAction`، `deleteExtraAction` |
| finance (offline / voice) | `sendQueuedExpenseAction`، `prepareQueuedReceiptUploadAction`؛ `proposeFromSpeechAction`، `proposeFromRecordingAction` (اقتراح فقط) |
| `src/app/contracts` | `addContractAction`، `updateContractAction`؛ `payAction`، `releaseAction`، `undoPaymentAction`، `undoReleaseAction` |
| materials | `addPriceAction`، `deletePriceAction`؛ `addItemAction`، `deleteItemAction`؛ `recordStockCountAction`، `deleteStockCountAction`؛ `recordPurchaseAction`، `finishPurchaseExpenseAction` |
| quality | `createChecklistAction`، `recordCheckAction`، `createReadinessAction`، `createStopPlanAction`، `createHandoverAction`، `prepareCheckPhotoUploadAction`؛ `addPourAction`، `markReminderAction`، `deletePourAction`، `updatePourFollowUpAction`؛ `addIssueAction`، `setIssueStatusAction`، `prepareIssuePhotoUploadAction`، `replaceIssuePhotoAction` |
| projects | `createFirstProjectAction`، `updatePhaseScheduleAction`، `savePhaseWithGateAction`، `addTaskAction`، `setTaskStatusAction`، `deleteTaskAction`، `openProjectAction`، `archiveProjectAction`، `restoreProjectAction`، `saveDesignRefsAction`، `leaveProjectAction` |
| documents | `preparePhotoUploadAction`، `savePhotoAction`، `deletePhotoAction`، `prepareDocumentUploadAction`، `saveDocumentAction`، `deleteDocumentAction` |
| decisions | `saveComparisonAction`، `saveReviewAction` |
| trades | `applyPackAction`، `savePackPlanAction` |
| identity / members / share | `signUpAction`، `verifyPhoneAction`، `signInAction`، `signOutAction`؛ `inviteMemberAction`، `changeMemberAction`، `removeMemberAction`؛ `createShareLinkAction`، `revokeShareLinkAction` |
| notifications | `saveWeeklyReportAction` |
| knowledge | `askAssistantAction` (يكتب سجله فقط) |

**دوال قاعدة البيانات العامة (RPC) التي تكتب عدة جداول:** `create_first_project`، `create_expense`، `record_purchase`، `record_stock_count`، `update_phase_schedule`، `create_checklist`، `create_readiness_checklist`، `create_stop_plan`، `create_handover_checklist`، `apply_trade_pack`، `confirm_payment_paid`، `release_payment_retained`، `add_project_member`؛ و`reporting.log_weekly_report` (كتابة n8n الوحيدة).

**نقاط مهمة للترقية:**
- `/expenses/new` **لا يقرأ معاملات الرابط** اليوم (تعبئته المسبقة من الصوت داخل الصفحة نفسها). `/issues/new` و`/materials/items/new` يقرآن `searchParams` للتعبئة المسبقة. أي «افتح النموذج معبّأً» للمصروف يحتاج تعديلًا صغيرًا هناك.
- المصروف وكل ما يُكتب بلا اتصال يحمل `client_op_id` بفهرس فريد (إعادة المحاولة آمنة).

---

## 4. الشاشات والمسارات الحقيقية (من `src/app`)

معرّف الشاشة من ملف التصميم (rakeeza-ux-review-v2) كما هو مكتوب في تعليق الصفحة؛ «—» تعني أن الصفحة لا تذكر معرّفًا. «المفتاح» = feature flag يُخفي الصفحة. «المال» = تحتاج `canSeeMoney` / `can_read_money` (D11).

| المسار | الشاشة | الوحدة | ملاحظات |
|---|---|---|---|
| `/sign-in`، `/sign-up` | S01.x | identity | بلا جلسة |
| `/setup`، `/setup/project`، `/setup/phases`، `/setup/budget`، `/setup/review` | S02.1، S02.2، S02.3، S02.5 | projects | المعالج (S02.4 مؤجلة) |
| `/members`، `/members/new`، `/members/[userId]` | S03.1، S03.2 | identity | المالك |
| `/settings` | S04.1 | identity | |
| `/share`، `/share/[token]` | S05.1 (مشاركة تقرير) | identity | `/share/[token]` عام بالرمز |
| `/` | S07.1 (لوحة المشروع) | dashboard | تبويب «الرئيسية» |
| `/more` | S07.1 (قائمة المزيد) | app | تبويب «المزيد» |
| `/projects` | S08.1 | projects | مشاريعي (D11) |
| `/phases` | S09.1 | projects | تبويب «المراحل» |
| `/phases/[id]` | S10.1، S10.2، S10.4 | projects | نظرة المرحلة ومهامها |
| `/phases/[id]/schedule` | — | projects | مفتاح `handover` لجزء البوابة |
| `/expenses` | S13.1، S13.2، S13.3 | finance | تبويب «المصروفات»، المال |
| `/expenses/filter`، `/expenses/report` (+ `export` route) | S13.2، — | finance | المال |
| `/expenses/new` | S14.1 | finance | المصروف السريع، المال |
| `/expenses/[id]` | — | finance | تعديل/حذف، المال |
| `/budget`، `/budget/phases`، `/budget/phases/edit` | S15.1، S15.2 | finance | المال |
| `/budget/extras`، `/budget/extras/new`، `/budget/extras/[id]/edit` | — | finance | الأعمال الإضافية، المال |
| `/cashflow`، `/cashflow/new` | S16.1، S16.2 | finance | المال |
| `/contracts`، `/contracts/new`، `/contracts/[id]`، `/contracts/[id]/edit` | S17.1، S17.2 | finance | المال |
| `/contracts/[id]/payments/new`، `…/[paymentId]`، `…/[paymentId]/edit` | S17.3 | finance | المال |
| `/rates`، `/rates/new` | — | finance | أسعار الصرف، المال |
| `/sync` | S33.1 | finance | مفتاح `offline` |
| `/decision`، `/decision/inputs`، `/decision/review` | S18.1، S18.2 | decisions | المال |
| `/stop-plan` | S19.1 | quality | `?phase=` |
| `/materials` | S20.1 | materials | تبويب «المواد» |
| `/materials/items/new`، `/materials/items/[id]` | —، S20.2 | materials | |
| `/materials/items/[id]/purchase` | S21.1 | materials | المال |
| `/materials/rebar` | S22.1، S22.2 | materials | |
| `/materials/calculators`، `/materials/calculators/[kind]` | S23.1، S23.2 | materials | kind: concrete، area، tiles، blocks، paint، mortar |
| `/prices`، `/prices/new`، `/prices/history` | S24.1، S24.2، S24.3 | materials | |
| `/materials/stock`، `/materials/stock/[id]` | S25.1 | materials | الجرد، مفتاح `handover` |
| `/checklists`، `/checklists/new`، `/checklists/[id]`، `/checklists/[id]/items/[itemId]` | S26.1، S26.2 | quality | |
| `/readiness` | — | quality | بوابة الجاهزية، المال |
| `/handover` | — | quality | مفتاح `handover` |
| `/concrete`، `/concrete/new`، `/concrete/[id]`، `/concrete/[id]/results` | S27.1، S27.2 | quality | |
| `/issues`، `/issues/new`، `/issues/[id]` | S28.1، S28.2، S28.3 | quality | |
| `/trades`، `/trades/[trade]` | S29.1، S29.2 | trades | مفتاح `trades` |
| `/documents`، `/documents/new` | S30.1، S30.2 | documents | |
| `/photos`، `/photos/new` | S31.1، S31.2 | documents | |
| `/assistant` | S32.1، S32.2 | knowledge | مفتاح `assistant` |
| `/guide?phase=` | — | knowledge | دليل المرحلة، مفتاح `assistant` |
| `/project-design`، `/project-design/edit` | — | projects | مراجع التصميم |
| `/weekly-report` | — | notifications | |

**التنقل:** `src/app/_shell/BottomNav.tsx`: خمسة تبويبات (الرئيسية، المصروفات، المراحل، المواد، المزيد)؛ «المصروفات» يختفي لمن لا يرى المال. `/more` يجمع بقية الشاشات حسب المفاتيح والصلاحيات. **ثوابت المسارات** في `src/modules/<name>/ui/routes.ts` لكل وحدة (مثل `EXPENSE_NEW_PATH`، `phasePath(id)`)، وتُصدَّر من `index.ts`؛ هذه هي المادة الخام لسجل الشاشات.

**واجهة التأكيد والإشعارات المشتركة:** **غير موجودة كمكوّن مشترك.** التأكيد اليوم `window.confirm` داخل كل زر حذف/تراجع (`DeletePhotoButton`، `DeleteMovementButton`، `PaymentUndoButton`، `MemberRemoveButton`، …). الإشعار نص في منطقة `aria-live`/`role="status"` داخل كل نموذج. لا نظام toast ولا `<dialog>` مشترك. `NoAccess` و`RequireAccess` في `_shell` لمنع الوصول.

---

## 5. آليات الأمان الموجودة

| الآلية | أين | ما تضمنه |
|---|---|---|
| RLS على كل جدول مشروع | كل الترحيلات، واختبار لكل ترحيل في `tests/db/` | الغريب لا يقرأ ولا يكتب |
| `private.is_member(pid)`، `private.can_write(pid)` | 0004 (نُقلتا إلى `private`) | عضوية / كتابة المالك والمحرر |
| `private.can_read_money(pid)` | 0035 | المالك، أو عضو `can_see_money`، أو editor/viewer |
| `private.can_write_area(pid, area)` | 0035 | المهندس: checklists، issues، concrete، photos، documents، tasks؛ المقاول: tasks، issues، photos |
| `private.is_project_owner(pid)`، `private.is_writer(pid)` | 0035 | المالك وحده / كل من يكتب شيئًا |
| `private.log_audit(project_id, table, action, detail)` | 0035 (SECURITY DEFINER، يشترط `is_writer`) | الكاتب الوحيد في `audit_log`؛ للتحذيرات المؤكَّدة (D2) |
| `private.emit_event(...)` و`outbox_events` | 0007، 0035 | الأحداث في المعاملة نفسها |
| `feature_flags` + `isFeatureEnabled` | 0001، `platform/feature-flags.ts` | صف مفقود = مفعّل؛ خطأ قراءة = مطفأ. المفاتيح: offline، handover، voice، assistant، trades، videos |
| لا دالة SECURITY DEFINER في `public`؛ `revoke ... from anon` | 0004، 0009، 0011؛ `rls_0004` | لا نقطة API غير مقصودة |
| المشروع من الجلسة لا من المتصفح | كل Server Action (`getMyProject`) | لا يُكتب في مشروع آخر بمعرّف مزوَّر |
| مفاتيح النماذج على الخادم فقط | `platform/ai`، R8 | لا يصل مفتاح إلى المتصفح ولا السجل |
| ورقة حقائق بالمجاميع فقط | `dashboard/ui/assistant-facts.ts` | لا أسماء ولا هواتف ولا موردين ولا ملاحظات ولا إيصالات تخرج إلى المزوّد |
| حارس الأرقام والاستشهادات | `knowledge/domain/assistant.ts` | لا رقم مختلق، ولا استشهاد بمدخل غير معتمد |
| السؤال بيانات لا أوامر | التعليمات + الحارس | حقن التعليمات لا أثر له لأن النموذج لا يملك أداة |
| أرقام الهوية | 0005، FR-ID-06 | لا تظهر لأحد غير صاحبها |

**ملاحظة أمنية جوهرية:** أمان المساعد اليوم قائم على أن النموذج **لا يملك أي قدرة**: لا أدوات، لا كتابة، لا قراءة صفوف. لذلك حقن التعليمات (ai_scope §7) بلا أثر. كل أداة تُضاف، وخاصة أداة كتابة، تنقل هذا الخطر من «نص خاطئ» إلى «فعل خاطئ»، ويجب أن تقابلها ضوابط جديدة.

---

## 6. ما ينقص (مقارنة بموجز الترقية وبـ`ai_scope.md`)

| الفجوة | المصدر | الحجم |
|---|---|---|
| توجيه المالك إلى الشاشة المناسبة | `ai_scope.md` §2، FR-KNW-03 (داخل النطاق، لم يُبنَ) | صغير |
| دليل استعمال التطبيق (أين أسجل مصروفًا؟ كيف أدعو المهندس؟) | الموجز | صغير–متوسط (نصوص عربية) |
| سجل شاشات واحد (معرّف، مسار، عنوان، مفتاح، صلاحية) | الموجز | صغير |
| جولة مرئية مرشدة | الموجز | متوسط |
| ذاكرة محادثة | الموجز؛ يعاكس S32.2 | متوسط، وقد يحتاج جدولًا |
| استدعاء أدوات (function calling) | الموجز؛ يعاكس قرار 28 نوفمبر | متوسط، وغير مضمون مع النماذج المجانية |
| أدوات كتابة بتأكيد | الموجز؛ يعاكس R7 وai_scope §3 وNFR-SEC-05 | كبير |
| مكوّن تأكيد مشترك (حوار) ونظام إشعار | الموجز | صغير–متوسط |
| السقف اليومي للتكلفة | `ai_scope.md` §5 «الضبط» (لم يُبنَ؛ الحد بالساعة فقط وفي الذاكرة) | صغير |
| تسجيل الأداة المستدعاة | `ai_scope.md` §5 | يحتاج ترحيلًا (قيد `task` و`outcome` في `assistant_logs`) |
| مجموعة التقييم بثلاثين سؤالًا | `ai_scope.md` §9 | غير منفذة كملف |
| تعبئة `/expenses/new` من الرابط | لازم لنمط «افتح النموذج معبّأً» | صغير |

---

## 7. البنية المقترحة

المبدأ: **النموذج يقترح، والكود يقرر، والمستخدم ينفّذ.** لا شيء من هذا يغيّر المزوّد ولا يضيف مكتبة.

### 7.1 سجل الشاشات (Screen Registry)

- **ما هو:** بيانات ثابتة لكل شاشة: `id` (مثل `S14.1` أو اسم ثابت للشاشات بلا معرّف)، `path` أو دالة بناء المسار، عنوان عربي، وصف قصير بما تفعله، الوحدة، المفتاح (`FeatureFlag | null`)، الصلاحية المطلوبة (`money` / `owner` / `area:<x>` / `member`)، وهل تحتاج معاملًا (مرحلة، بند).
- **أين:** كل وحدة تصدّر من `index.ts` قائمة شاشاتها بجانب ثوابت `routes.ts` (المسارات موجودة أصلًا)، ونصوصها في `messages.ar.ts`. **التجميع في طبقة التطبيق** (`src/app/_shell/screen-registry.ts`)، لأنها الوحيدة التي تستورد كل الوحدات (R2)، تمامًا كما يفعل `BottomNav` و`/more`. `knowledge` (L2) يستلم السجل مُعطًى، كما يستلم ورقة الحقائق.
- **دالة خالصة مختبرة:** `visibleScreens(registry, access, flags)` تُسقط ما لا يحق للمستخدم أو ما هو مطفأ. فائدة جانبية: يمكن أن يبني `/more` قائمته من السجل نفسه لاحقًا.

### 7.2 دليل التطبيق (App Guide)

- مدخلات قصيرة «كيف أفعل X» مرتبطة بمعرّف شاشة، **نصوص استعمال لا محتوى هندسي** (فلا تحتاج حالة `unreviewed`/مراجعة مهندس). مكانها ملف رسائل عربي في الكود، لا جدول، في الشريحة الأولى.
- تُضاف إلى التعليمات قسمًا ثالثًا «شاشات التطبيق» (المرئية للمستخدم فقط) بجانب «بيانات المشروع» و«المعلومات المعتمدة».

### 7.3 التوجيه بدل استدعاء الأدوات (Structured intent)

- **بدل function calling:** يطلب النموذج أن يضع في آخر الإجابة علامة مثل `[S:S14.1]` (كما يفعل اليوم بـ`[K1]`). الدومين يتحقق: المعرّف موجود في القائمة المعطاة ومرئي للمستخدم، وإلا تُرفض الإجابة ويُجرَّب النموذج التالي (النمط نفسه المختبر في `checkAnswer`).
- **الشاشة تعرض زر «افتح الشاشة»** برابط يبنيه الكود من السجل؛ **المستخدم يضغط**. لا تنقل تلقائي، ولا رابط يكتبه النموذج.
- يعمل مع **كل** نماذج السلسلة لأنه نص فقط، فلا يكسر الاحتياط ولا يحتاج Responses API.
- إن أراد المالك لاحقًا function calling أصليًا: يُجرَّب حقل `tools` في `/chat/completions` نفسه (مدعوم لدى Groq وGemini في واجهتهما المتوافقة) خلف خيار لكل مزوّد، مع بقاء العلامة النصية احتياطًا. لا ينتقل المشروع إلى Responses API إلا لسبب ملموس يُسجَّل.

### 7.4 الجولة المرشدة (Showcase / Guided tour)

- **بلا مكتبة:** سمات `data-tour="<step-id>"` على عناصر قليلة في الشاشات الرئيسية، ومكوّن عميل صغير في `_shell` يمرّ على الخطوات: `scrollIntoView` + إطار CSS (خصائص منطقية، RTL) + فقاعة نص من ملف الرسائل + «التالي / إنهاء». الخطوات بيانات في السجل.
- مكتبة جولات (مثل driver.js) ممكنة لكنها اعتمادية جديدة يجب تبريرها (CLAUDE.md)، وتحتاج فحص RTL والهاتف. **التوصية: لا مكتبة** في هذا الإصدار.
- الجولة تُفتح من المساعد أو من «المزيد»، ولا تكتب شيئًا. إن أريد تذكّر «أُنهيت الجولة» فـ`localStorage` يكفي، بلا جدول.
- **بُني (2 ديسمبر، قرار المالك «الجمع بينهما»):** تُفتح وحدها مرة واحدة للمستخدم الجديد: المالك بعد أول مشروع (`/?welcome=1`)، والعضو أول مرة على الجهاز (علامة في `localStorage`، بلا جدول). انظر سجل التغييرات.

### 7.5 التأكيد والكتابة (فقط إن قرر المالك)

خياران، بترتيب التوصية:

**(أ) «افتح النموذج معبّأً» (موصى به):** النموذج يقترح حقولًا (مثل الإدخال بالصوت تمامًا)، والدومين يتحقق، والزر يفتح **النموذج الموجود** (`/expenses/new`، `/issues/new`، `/materials/items/new` …) معبّأً، والمستخدم يراجع ويضغط «حفظ» في الإجراء الموجود تحت RLS. **لا جدول جديد، لا مسار كتابة جديد، والنموذج لا يكتب شيئًا** (يبقى R7 بنصه)؛ لكنه يوسّع معنى «المساعد» فيُسجَّل قرارًا في سجل التغييرات. ويستفيد من `client_op_id` الموجود.

**(ب) تنفيذ بعد التأكيد (غير موصى به قبل التسليم):** النموذج يقترح «إجراءً معلقًا»، ويظهر حوار تأكيد يعرض الإجراء كاملًا، وبعد «تأكيد» يستدعي الخادم **الإجراء الموجود نفسه** بجلسة المستخدم. يحتاج: تعديل R7 وai_scope §3 وNFR-SEC-05 بقرار مسجّل؛ جدول `assistant_pending_actions` بـ`project_id` وRLS (صاحبه فقط) واختبار غريب؛ انتهاء صلاحية وتنفيذ مرة واحدة (idempotency)؛ قائمة بيضاء صغيرة من الإجراءات (لا حذف، لا أعضاء، لا مشاركة، لا دفعات)؛ فحص الصلاحية مرتين (عند الاقتراح وعند التنفيذ)؛ تسجيل في `audit_log` عبر `private.log_audit`؛ ومكوّن حوار تأكيد مشترك بدل `window.confirm`.

### 7.6 الذاكرة

- **الشريحة الأولى: لا ذاكرة** (تبقى S32.2). إن طُلبت: آخر 2–3 أسئلة وإجابات في حالة الشاشة فقط تُرسل مع السؤال، بلا جدول. جدول محادثات يحتاج `project_id`، وRLS (صاحب الصف فقط)، واختبار، وسياسة حذف، ويُكرر ما في `assistant_logs`.

---

## 8. الملفات التي ستتغير

### الشريحة A (قراءة فقط: دليل + سجل + زر افتح الشاشة) — بلا ترحيل، بلا مكتبة

| الملف | التغيير |
|---|---|
| `src/modules/<name>/ui/routes.ts` + `index.ts` (finance، materials، quality، projects، documents، decisions، trades، identity، notifications، knowledge) | تصدير قائمة شاشات الوحدة (معرّف، مسار، مفتاح، صلاحية) |
| `src/modules/<name>/ui/messages.ar.ts` | عنوان ووصف عربي لكل شاشة |
| `src/app/_shell/screen-registry.ts` (جديد) | تجميع السجل في طبقة التطبيق |
| `src/modules/knowledge/domain/app-guide.ts` (جديد) + `app-guide.test.ts` | نوع الشاشة، `visibleScreens`، فحص علامة `[S:…]` |
| `src/modules/knowledge/domain/assistant.ts` + `assistant.test.ts` | قسم «شاشات التطبيق» في التعليمات، و`checkAnswer` يقبل/يرفض علامة الشاشة ويعيدها |
| `src/modules/knowledge/application/ask-assistant.ts` + اختباره | تمرير السجل المرئي، وإعادة الشاشة المقترحة في الرد |
| `src/modules/knowledge/ui/AssistantScreen.tsx`، `assistant-state.ts`، `messages.ar.ts` | زر «افتح الشاشة» |
| `src/app/assistant/actions.ts` | تمرير السجل المرئي (بحسب `access` والمفاتيح) |
| `tests/e2e/assistant.spec.ts` | حالة الزر (مع ملاحظة أن التجربة بلا مفاتيح تعطي `unavailable`) |
| `docs/project_change_register.md`، `docs/ai_scope.md`، `docs/requirements_specification.md` (إن أضيف بند لـFR-KNW-03) | تسجيل القرار والنطاق |

### الشريحة B (الجولة) — بلا ترحيل، بلا مكتبة

`src/app/_shell/GuidedTour.tsx` (جديد، عميل) و`tour.module.css`؛ سمات `data-tour` في عدد قليل من مكونات `ui/` (لوحة المشروع، المصروف السريع، المراحل)؛ خطوات الجولة في السجل؛ مدخل من `/more` ومن المساعد؛ `src/platform/feature-flags.ts` إن قُرر مفتاح خاص (`tour`).

### الشريحة C (افتح النموذج معبّأً) — بقرار المالك

`src/app/expenses/new/page.tsx` (قراءة `searchParams`)، و`finance/ui/QuickExpenseForm.tsx`؛ إعادة استعمال `checkVoiceProposal` من `finance/domain/voice-fill.ts` عبر `@/modules/finance` (التركيب في طبقة التطبيق لأن `knowledge` لا يستورد `finance`)؛ نص التعليمات واختباراتها.

### الشريحة D (تنفيذ بعد التأكيد) — مؤجلة، بقرار المالك وتعديل R7

ترحيل جديد `0051_…` (جدول الإجراءات المعلقة، وتوسيع قيدَي `task`/`outcome` في `assistant_logs`)، و`tests/db/rls_0051.test.sql`، ومكوّن حوار مشترك، وقائمة بيضاء في `knowledge/domain`، وتعديل `docs/system_architecture.md` (جدول القواعد، R7) و`ai_scope.md` §3.

---

## 9. التعارضات بين موجز الترقية وقواعد المشروع

| # | الموجز يفترض | القاعدة / القرار | الأثر | المطلوب |
|---|---|---|---|---|
| 1 | أدوات كتابة ينفذها الوكيل | **R7** (`system_architecture.md`): «المساعد الذكي وn8n لا يكتبان»؛ `ai_scope.md` §3: «لا يكتب في أي بيانات، ولا ينفّذ إجراءات»؛ **NFR-SEC-05** | مخالفة صريحة | قرار المالك مسجّل في سجل التغييرات وتعديل الوثائق الثلاث قبل أي كود. البديل (أ) في 7.5 لا يجعل النموذج يكتب |
| 2 | OpenAI وResponses API | المبني: سلسلة مزوّدين **مجانيين** متوافقة مع OpenAI عبر `/chat/completions` (قرار 27 نوفمبر)؛ لا مفتاح OpenAI | الانتقال يكسر الاحتياط بين المزوّدين، ويضيف تكلفة، وربما SDK جديدًا | لا انتقال بلا سبب ملموس يُسجَّل. المقترح يعمل على السلسلة الحالية |
| 3 | Function calling | قرار 28 نوفمبر: «ورقة حقائق ثابتة بدل استدعاء الأدوات لأن النماذج المجانية لا تستدعي الأدوات بثبات» | يعكس قرارًا مسجّلًا | قرار جديد من المالك، أو الأخذ بالعلامة النصية `[S:…]` (7.3) التي لا تحتاج tools |
| 4 | محادثة بذاكرة | S32.2 «سؤال واحد وإجابة واحدة بلا ذاكرة» (قرار 28 نوفمبر)؛ وتناقض قديم مسجّل (القسم 4، البند 10) «شرح سياقي لا دردشة عامة» | يعكس قرارًا | قرار المالك؛ والتوصية تأجيلها |
| 5 | جداول جديدة (محادثات، إجراءات معلقة) | كل جدول: `project_id`، RLS بـ`is_member`/`can_write`، واختبار غريب؛ الترحيلات إضافية فقط (0051+)؛ **تطبيقها على التجربة بموافقة المالك** | عمل إضافي واختبارات `test:db` | الشريحة A وB وC بلا جداول |
| 6 | مكتبة جولات | CLAUDE.md: «إن احتاج تغيير اعتمادية جديدة فقل لماذا» | اعتمادية وفحص RTL | لا مكتبة (7.4) |
| 7 | قراءة بيانات المشروع بأدوات (صفوف) | قرار 28 نوفمبر (2): «المجاميع فقط تخرج من الخادم: لا أسماء ولا هواتف ولا موردين ولا ملاحظات ولا إيصالات» | يرسل بيانات شخصية إلى مزوّدين مجانيين | يبقى قيد المجاميع؛ أي أداة قراءة صفوف تحتاج قرارًا منفصلًا |
| 8 | الوكيل يحسب أو يلخّص أرقامًا | **R5**: الواجهة والنموذج يعرضان الأرقام ولا يحسبانها | | يبقى حارس الأرقام |
| 9 | سجل شاشات داخل وحدة المساعد | **R2**: `knowledge` (L2) لا يستورد وحدات أخرى | | التجميع في `src/app/_shell` (7.1) |
| 10 | تأكيد عام لكل إجراء | **D2**: التحذيرات لا تمنع، تحتاج تأكيدًا صريحًا وتسجيلًا بـ`private.log_audit` | إجراء فيه تحذير (إغلاق مرحلة، تجاوز ميزانية) يحتاج مسار التأكيد الموجود في شاشته | الوكيل لا يتجاوز تحذيرات الشاشات؛ (أ) يحقق ذلك تلقائيًا |
| 11 | كل المستخدمين يرون كل الشاشات | **D11**: المال يُرى بإذن لكل عضو؛ الكتابة بحسب `can_write_area` | التوجيه قد يكشف شاشات مال | `visibleScreens` تفلتر بالصلاحية والمفاتيح |
| 12 | الوكيل خلف مفتاح | **R6** و**FR-KNW-05**: مفتاح `assistant` يُطفئه بلا أثر على البقية | | الجديد تحت `assistant` أو مفتاح فرعي؛ صف مفقود = مفعّل |
| 13 | جدول زمني مفتوح | المرجع القسم 17: آخر بدء ميزة جديدة **13 ديسمبر**، آخر دمج **20 ديسمبر**، تجميد **31 ديسمبر**؛ التسليم **1 يناير 2027** | نحو أربعة أسابيع، ومعها PR #90 و#91 مفتوحان | الشريحة A فقط مؤكدة؛ B إن بقي وقت؛ C بقرار؛ D بعد التسليم |
| 14 | نصوص إرشادية تذكر قيمًا هندسية | CLAUDE.md «لا تخترع»: الأرقام الهندسية بيانات `unreviewed` | | دليل التطبيق نصوص استعمال فقط، بلا أي قيمة هندسية |
| 15 | n8n جزء من الوكيل | **R7**: n8n يقرأ `weekly_report_v` فقط | | لا تغيير على n8n |
| 16 | «الوكيل» يستعمل مفتاح الخدمة لتنفيذ إجراءات | CLAUDE.md وR7: المساعد يقرأ تحت RLS المستخدم، **لا بمفتاح الخدمة** | | كل قراءة وكتابة بجلسة المستخدم |

---

## 10. الخطة المرحلية

| المرحلة | المحتوى | ترحيل؟ | مكتبة؟ | يحتاج قرارًا؟ | التوقيت المقترح |
|---|---|---|---|---|---|
| **A** دليل + سجل الشاشات + «افتح الشاشة» | 7.1، 7.2، 7.3 (علامة نصية)؛ دومين ثم اختبار ثم حالة استخدام ثم واجهة | لا | لا | الموافقة على النطاق فقط (داخل FR-KNW-03 أصلًا) | يبدأ قبل 13 ديسمبر، يُدمج قبل 20 |
| **B** جولة مرشدة | 7.4 بلا مكتبة، 3 شاشات رئيسية | لا | لا | نعم (ميزة جديدة صغيرة) | بعد A، إن بقي وقت قبل 13 ديسمبر |
| **C** افتح النموذج معبّأً | 7.5 (أ)، بدءًا بالمصروف السريع بإعادة استعمال الإدخال بالصوت | لا | لا | **نعم**، ويُسجَّل (توسيع معنى «المساعد» دون كتابة من النموذج) | بقرار المالك؛ وإلا بعد التسليم |
| **D** تنفيذ بعد التأكيد | 7.5 (ب) | نعم (0051) | لا | **نعم**: تعديل R7 وai_scope §3 وNFR-SEC-05 | **بعد التسليم** (التوصية) |

درجة «يعمل من أوله لآخره» (القسم 17) لكل مرحلة قبل التي تليها. ولا يمس أي شيء من هذا PR #90 و#91 ولا الترحيلات 0001–0050.

---

## 11. القرارات المطلوبة من المالك

1. **هل يبقى المساعد قراءة فقط (R7) للتسليم؟** التوصية: نعم، ويُكتفى بالمراحل A (وB إن أمكن).
2. **المزوّد:** إبقاء السلسلة المجانية الحالية (`/chat/completions`)، أم الانتقال إلى OpenAI Responses API؟ التوصية: الإبقاء؛ ولا سبب ملموس للانتقال.
3. **التوجيه:** علامة نصية `[S:…]` يتحقق منها الدومين (تعمل مع كل النماذج)، أم function calling أصلي (يعكس قرار 28 نوفمبر)؟ التوصية: العلامة النصية.
4. **الذاكرة:** إبقاء «سؤال واحد وإجابة واحدة» (S32.2)، أم آخر 2–3 أسئلة في الشاشة بلا جدول؟ التوصية: الإبقاء الآن.
5. **الجولة المرشدة:** تُبنى في هذا الإصدار؟ وإن بُنيت: بلا مكتبة (التوصية)، أم بمكتبة تُبرَّر؟
6. **الكتابة (إن أريدت قبل التسليم):** النمط (أ) «افتح النموذج معبّأً والمستخدم يحفظ» فقط، ولأي نماذج (التوصية: المصروف السريع وحده)؟
7. **المفتاح:** الجديد تحت `assistant` نفسه، أم مفتاح فرعي (`assistant_nav`، `tour`) يُطفأ وحده؟
8. **دليل التطبيق:** نصوص في ملف الرسائل (التوصية) أم جدول قابل للتحرير؟ ومن يكتب النصوص العربية ويراجعها (الزميلة المصممة؟)
9. **الشاشات بلا معرّف تصميم** (`/readiness`، `/handover`، `/rates`، `/weekly-report`، `/project-design` …): نعطيها معرّفات ثابتة بالاسم في السجل، أم تنتظر معرّفات من ملف التصميم؟
10. **التسجيل:** هل يُسجَّل في `assistant_logs` أي شاشة اقتُرحت؟ (يكفي نص الإجابة الآن؛ عمود جديد يحتاج ترحيلًا.)
