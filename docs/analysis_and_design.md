# التحليل والتصميم: حالات الاستخدام والمخططات

**المرحلة:** 20–27 أكتوبر 2026 (مرحلة التحليل والتصميم حسب القسم 7 من المرجع)
**المرجع:** `graduation_project_master_reference.md`، `system_architecture.md`، `schema.sql`
**الحالة:** مسودة للمراجعة الداخلية. تُعرض المخططات كنص Mermaid، ويمكن لصقها في mermaid.live لرؤيتها كصور.

---

## 1. الفاعلون (Actors)

| الفاعل | الوصف | الصلاحية |
|---|---|---|
| **المالك** | صاحب المنزل، المستخدم الأساسي | كاملة على مشاريعه |
| **عضو المشروع** | أحد أفراد الأسرة أو الشريك المشارك في الإدخال | تحدده المالك (إدخال، أو قراءة) |
| **المستلم بالمشاركة** | مهندس أو مقاول يطّلع عبر رابط مؤقت | قراءة فقط، ضمن نطاق التقرير |
| **المراجع الهندسي** | مهندس يراجع قوائم الفحص وقاعدة المعرفة | قراءة قاعدة المعرفة وتعليق كتابي خارج النظام |
| **جدولة n8n** | نظام آلي يرسل التقرير الأسبوعي | قراءة عرض `weekly_report_v` فقط |
| **المساعد الذكي** | يشرح المراحل والحسابات | قراءة فقط من قاعدة المعرفة المعتمدة وبيانات المالك |
| **مدير النظام** | يفعل الميزات ويراقب الأعطال | إعدادات `feature_flags` وسجلات التدقيق |

---

## 2. كتالوج حالات الاستخدام

| الرقم | حالة الاستخدام | الفاعل الرئيسي | الميزة | الأولوية |
|---|---|---|---|---|
| UC-01 | التسجيل وتسجيل الدخول | المالك | 3.11 | 0 |
| UC-02 | إنشاء مشروع وتحديد نوعه (جديد أو إضافة طابق) | المالك | 3.1 | 0 |
| UC-03 | إدارة المراحل (تاريخ مخطط وفعلي وحالة) | المالك | 3.1 | 0 |
| UC-04 | إدارة المهام | المالك، عضو | 3.1 | 0 |
| UC-05 | دعوة عضو وتحديد صلاحيته | المالك | 3.11 | 0 |
| UC-06 | تحديد الميزانية وبنود الطوارئ | المالك | 3.2 | 0 |
| UC-07 | تسجيل مصروف سريع (3 نقرات وصورة فاتورة) | المالك، عضو | 3.19 | 0 |
| UC-08 | تسجيل مصروف بعملة أجنبية وسعر صرف مرجعي | المالك | 3.18 | 1 |
| UC-09 | إدخال جدول الكميات مرة واحدة | المالك، المراجع | 3.9 | 2 |
| UC-10 | تسجيل شراء مادة وربطه بالكمية المخططة | المالك، عضو | 3.9 | 1 |
| UC-11 | تسجيل سعر أو عرض سعر لمادة | المالك | 3.10 | 2 |
| UC-12 | حساب كميات الحديد من جدول التفريد | المالك | 3.3 | 1 |
| UC-13 | مقارنة الاستمرار بالتوقف المؤقت | المالك | 3.7 | 1 |
| UC-14 | رفع صورة موثّقة بزاوية وربطها بمرحلة | المالك، عضو | 3.8 | 4 |
| UC-15 | إضافة وثيقة أو عقد أو تصريح | المالك | 3.4 | 0 |
| UC-16 | تسجيل دفعة مرتبطة بمرحلة وعقد | المالك | 3.16 | 1 |
| UC-17 | تسجيل أعمال إضافية وأثرها على الميزانية | المالك | 3.16 | 1 |
| UC-18 | تشغيل قائمة فحص قبل الصب أو التغطية | المالك، المراجع | 3.12 | 2 |
| UC-19 | تسجيل خرسانة (تاريخ الصب، المورد، الكمية) | المالك | 3.13 | 2 |
| UC-20 | الإبلاغ عن عيب بصورة وموقع ومسؤول | المالك، عضو | 3.17 | 2 |
| UC-21 | إنهاء مرحلة عبر قائمة التسليم والجرد الختامي | المالك | 3.23 | 2 |
| UC-22 | التحقق من بوابة الجاهزية قبل البدء | المالك | 3.15 | 2 |
| UC-23 | تحديد نقاط التوقف الآمنة لمرحلة | المالك | 3.14 | 2 |
| UC-24 | تطبيق حزمة أعمال تشطيب على مرحلة | المالك | 3.22 | 2 |
| UC-25 | طلب شرح مرحلة من المساعد | المالك، عضو | 3.6 | 3 |
| UC-26 | تفعيل التقرير الأسبوعي وتحديد يومه وقناته | المالك | 3.21 | 3 |
| UC-27 | استلام التقرير الأسبوعي | المالك، المستلم | 3.21 | 3 |
| UC-28 | مشاركة تقرير بالقراءة فقط برابط مؤقت | المالك | 3.11 | 2 |
| UC-29 | عرض لوحة التحكم | الكل حسب الصلاحية | 3.5 | 0 |
| UC-30 | مراجعة قاعدة المعرفة الهندسية | المراجع الهندسي | 3.6 | 3 |
| UC-31 | تعطيل ميزة أو تفعيلها | مدير النظام | 5 | 0 |
| UC-32 | تسجيل العمل بلا اتصال ومزامنته | المالك، عضو | 3.20 | 3 |
| UC-33 | تفعيل تنبيهات المهام والدفعات اليومية (أُضيفت 11 ديسمبر، القسم 50) | المالك | 3.21 | 3 |
| UC-34 | تعديل الاسم وتغيير كلمة المرور (القسم 50) | كل مستخدم | 3.11 | 3 |
| UC-35 | تحديد موقع الأرض على الخارطة (القسم 50) | المالك | 3.1 | 4 |
| UC-36 | إرسال رسالة إلى فريق الدعم (القسم 50) | عضو المشروع | 3.21 | 4 |

**ملاحظة على UC-14:** صنّفنا تحليل الصور بالذكاء الاصطناعي كمستبعد، لذلك UC-14 توثيق منظم بزوايا محددة فقط.

---

## 3. مخطط حالات الاستخدام (الفاعلون والحالات الرئيسية)

```mermaid
flowchart LR
  O((المالك))
  M((عضو المشروع))
  R((المستلم بالمشاركة))
  E((المراجع الهندسي))
  N((جدولة n8n))
  A((المساعد الذكي))
  S((مدير النظام))

  subgraph النواة
    UC01[UC-01 التسجيل]
    UC02[UC-02 إنشاء مشروع]
    UC03[UC-03 المراحل]
    UC05[UC-05 دعوة عضو]
    UC06[UC-06 الميزانية]
    UC07[UC-07 مصروف سريع]
    UC29[UC-29 لوحة التحكم]
  end

  subgraph الرقابة_والمواد
    UC09[UC-09 جدول الكميات]
    UC10[UC-10 شراء مادة]
    UC18[UC-18 قائمة فحص]
    UC20[UC-20 عيب]
    UC21[UC-21 إنهاء مرحلة]
    UC28[UC-28 مشاركة قراءة]
  end

  subgraph الذكاء_والتقارير
    UC25[UC-25 شرح مرحلة]
    UC26[UC-26 تفعيل التقرير]
    UC27[UC-27 استلام التقرير]
    UC30[UC-30 مراجعة المعرفة]
  end

  O --- UC01 & UC02 & UC03 & UC05 & UC06 & UC07 & UC09 & UC10 & UC18 & UC20 & UC21 & UC25 & UC26 & UC28 & UC29
  M --- UC07 & UC20 & UC25 & UC29
  R --- UC28
  R -.-> UC27
  E --- UC30
  E -.-> UC18
  N --- UC27
  A --- UC25
  S --- UC29
```

---

## 4. مخططات الأنشطة للإجراءات الحرجة

### 4.1 الإدخال السريع للمصروف (UC-07)

> **التصميم الهدف (أكتوبر).** النسخة المبنية، دون عمل بلا اتصال، في القسم 13.2.

```mermaid
flowchart TD
  A[فتح صفحة الإدخال] --> B[إدخال المبلغ]
  B --> C{اختيار البند؟}
  C -- لا --> D[حفظ بالبند الافتراضي]
  C -- نعم --> E[اختيار البند]
  E --> F{صورة فاتورة؟}
  D --> F
  F -- نعم --> G[التقاط الصورة وضغطها]
  F -- لا --> H[حفظ]
  G --> H
  H --> I{اتصال متاح؟}
  I -- نعم --> J[كتابة في قاعدة البيانات]
  I -- لا --> K[تخزين محلي وإعادة المحاولة لاحقًا]
  J --> L[تحديث الميزانية]
  K --> L
```

### 4.2 إنهاء مرحلة (UC-21، إعادة تصميم وفق 3.23)

```mermaid
flowchart TD
  A[المالك يطلب إنهاء المرحلة] --> B[projects: الحالة closing]
  B --> C[حدث phase.closing_requested]
  C --> D[quality: إنشاء قائمة التسليم من القالب]
  C --> E[materials: فتح مهمة الجرد]
  D --> F{اكتملت قائمة التسليم؟}
  E --> G{أُدخل المتبقي؟}
  F -- لا --> H[تحذير وطلب تأكيد صريح]
  G -- لا --> H
  H --> I{المالك يؤكد؟}
  I -- لا --> J[تبقى closing]
  I -- نعم --> K[تُسجَّل الاستثناءات]
  F -- نعم --> L[نتيجة التسليم]
  G -- نعم --> M[حساب المستهلك ومقارنته بالمخطط]
  M --> N{تجاوز نسبة الهدر؟}
  N -- نعم --> O[تنبيه واقتراح ترحيل الفائض]
  N -- لا --> L
  O --> L
  K --> L
  L --> P[projects: phase_closing_checks ثم done]
```

### 4.3 بوابة الجاهزية قبل البدء (UC-22)

```mermaid
flowchart TD
  A[بدء مرحلة] --> B{نوع المشروع: إضافة طابق؟}
  B -- نعم --> C{تقييم إنشائي مسجل ومعتمد؟}
  B -- لا --> D{الوثائق الأساسية مرفوعة؟}
  C -- لا --> E[منع البدء بتأكيد يدوي وتحذير صريح]
  C -- نعم --> D
  D -- لا --> F[تحذير مع قائمة الناقص]
  D -- نعم --> G[السماح بالبدء]
  F --> H{المالك يؤكد؟}
  H -- نعم --> G
  H -- لا --> I[تبقى المرحلة مؤجلة]
  E --> J[تسجيل القرار في audit_log]
  G --> J
```

### 4.4 التقرير الأسبوعي عبر n8n (UC-27)

```mermaid
flowchart TD
  A[مشغّل أسبوعي في n8n] --> B[جلب المشاريع المفعّلة من الإعدادات]
  B --> C[قراءة weekly_report_v لكل مشروع]
  C --> D{عدد المصروفات الأسبوعية صفر؟}
  D -- نعم --> E[إضافة تذكير بالإدخال مع رابط]
  D -- لا --> F[ملخص الأرقام فقط]
  E --> G[إرسال البريد]
  F --> G
  G --> H{نجح الإرسال؟}
  H -- لا --> I[إعادة المحاولة ثم تسجيل الفشل]
  H -- نعم --> J[تسجيل في notification_log]
```

---

## 5. مخطط الكيانات والعلاقات (ERD) — الإصدار 2

يعكس التعديلات في القسم 13 من `system_architecture.md`: عضوية المشروع، والحالة `closing`، وجرد المواد، وإزالة مفتاح `purchases.expense_id`، والجداول التقنية (outbox وaudit وfeature_flags). يرمز `ref` إلى مرجع ضعيف (معرّف بلا مفتاح خارجي) عبر الوحدات.

```mermaid
erDiagram
  PROFILES ||--o{ PROJECT_MEMBERS : "عضوية"
  PROJECTS ||--o{ PROJECT_MEMBERS : "يضم"
  PROJECTS ||--o{ PHASES : "يتكون من"
  PROJECTS ||--o{ TASKS : "يحوي"
  PROJECTS ||--o{ BUDGET_CATEGORIES : "ميزانية"
  PROJECTS ||--o{ EXPENSES : "مصروفات"
  PROJECTS ||--o{ EXCHANGE_RATES : "أسعار صرف"
  PROJECTS ||--o{ QUANTITY_ITEMS : "كميات"
  PROJECTS ||--o{ PRICE_RECORDS : "أسعار"
  PROJECTS ||--o{ PHOTOS : "صور"
  PROJECTS ||--o{ CONTRACTS : "عقود"
  PROJECTS ||--o{ CHECKLISTS : "قوائم فحص"
  PROJECTS ||--o{ ISSUES : "عيوب"
  PROJECTS ||--o{ DOCUMENTS : "وثائق"
  PROJECTS ||--o{ SHARED_REPORTS : "مشاركات"
  PROJECTS ||--o{ NOTIFICATION_SETTINGS : "إعدادات تقرير"
  PROJECTS ||--o{ PHASE_CLOSING_CHECKS : "إغلاق"
  PROJECTS ||--o{ DECISION_SCENARIOS : "قرارات"

  PHASES ||--o{ TASKS : "مهام"
  PHASES ||--o{ CHECKLISTS : "قوائم"
  PHASES ||--o{ PHOTOS : "صور"
  PHASES ||--o{ PHASE_CLOSING_CHECKS : "إغلاق"
  PHASES ||--o{ EXPENSES : "ربط اختياري"

  BUDGET_CATEGORIES ||--o{ EXPENSES : "تصنيف"
  CONTRACTS ||--o{ PAYMENTS : "دفعات"
  CONTRACTS ||--o{ CHANGE_ORDERS : "أعمال إضافية"
  PHASES ||--o{ PAYMENTS : "ربط اختياري"

  QUANTITY_ITEMS ||--o{ PURCHASES : "مشتريات"
  QUANTITY_ITEMS ||--o{ STOCK_COUNTS : "جرد"
  PHASES ||--o{ QUANTITY_ITEMS : "ربط اختياري"
  EXPENSES ||--o| PURCHASES : "ref"
  PURCHASES }o--|| PROJECTS : "ref"

  CHECKLISTS ||--o{ CHECKLIST_ITEMS : "بنود"
  CHECKLISTS ||--o{ ISSUES : "ref"
  TRADE_TEMPLATES ||--o{ CHECKLISTS : "يُنشئ"
  KB_ENTRIES ||--o{ CHECKLISTS : "مرجع"

  PROFILES {
    uuid id PK
    text full_name
    text nationality "libyan | foreign (0005)"
    text national_id UK "12 رقمًا، لليبي فقط (0005)"
    text passport_number UK "لغير الليبي فقط (0005)"
    timestamptz created_at
  }
  PROJECTS {
    uuid id PK
    uuid owner_id FK
    text name
    text project_type
    numeric total_budget_lyd
    numeric contingency_pct
    bool weekly_report_enabled
    text status
    numeric building_area_m2 "0006"
    numeric spent_before_lyd "0006"
    numeric available_now_lyd "0006"
    date available_as_of "0006"
  }
  PHASE_TEMPLATES {
    uuid id PK
    int position UK
    text name
    text description
    text status "unreviewed | approved"
    text reviewed_by
    date reviewed_on
  }
  PROJECT_MEMBERS {
    uuid project_id PK
    uuid user_id PK
    text role
  }
  SHARED_REPORTS {
    uuid id PK
    uuid project_id FK
    text token_hash
    timestamptz expires_at
    bool revoked
  }
  PHASES {
    uuid id PK
    uuid project_id FK
    int position
    text status
    date planned_end
    date actual_end
  }
  PHASE_CLOSING_CHECKS {
    uuid id PK
    uuid phase_id FK
    text result
    bool confirmed_by_owner
    timestamptz created_at
  }
  TASKS {
    uuid id PK
    uuid project_id FK
    uuid phase_id FK
    text status
  }
  BUDGET_CATEGORIES {
    uuid id PK
    uuid project_id FK
    numeric planned_lyd
    bool is_contingency
  }
  EXPENSES {
    uuid id PK
    uuid project_id FK
    uuid category_id FK
    uuid phase_id FK
    numeric amount_lyd
    text title "0009"
    text expense_type "0009"
    text payee "0009"
    numeric original_amount
    text original_currency
    date paid_on
    text receipt_path
    text client_op_id
  }
  EXCHANGE_RATES {
    uuid id PK
    uuid project_id FK
    text currency
    numeric lyd_per_unit
    date rate_date
  }
  CONTRACTS {
    uuid id PK
    uuid project_id FK
    text contractor
    numeric value_lyd
  }
  PAYMENTS {
    uuid id PK
    uuid contract_id FK
    uuid phase_id FK
    numeric amount_lyd
    bool withheld
    date paid_on
  }
  CHANGE_ORDERS {
    uuid id PK
    uuid contract_id FK
    numeric cost_lyd
    text status
  }
  QUANTITY_ITEMS {
    uuid id PK
    uuid project_id FK
    uuid phase_id FK
    text material
    text unit
    numeric planned_qty
    text verified_by
  }
  PURCHASES {
    uuid id PK
    uuid project_id FK
    uuid quantity_item_id FK
    numeric qty
    numeric unit_price_lyd
    date purchased_on
    text client_op_id
  }
  STOCK_COUNTS {
    uuid id PK
    uuid quantity_item_id FK
    uuid phase_id FK
    numeric remaining_qty
    timestamptz counted_at
  }
  PRICE_RECORDS {
    uuid id PK
    uuid project_id FK
    text material
    numeric price_lyd
    bool is_quote
    date quote_expires_on
  }
  PHOTOS {
    uuid id PK
    uuid project_id FK
    uuid phase_id FK
    text angle_label
    text storage_path
    date taken_on
  }
  CHECKLISTS {
    uuid id PK
    uuid project_id FK
    uuid phase_id FK
    uuid template_id FK
    text kind
    text status
    timestamptz completed_at
  }
  CHECKLIST_ITEMS {
    uuid id PK
    uuid checklist_id FK
    text text
    text result
    bool requires_photo
  }
  ISSUES {
    uuid id PK
    uuid project_id FK
    uuid checklist_id FK
    text kind
    text severity
    text status
    text location
    text responsible
  }
  DOCUMENTS {
    uuid id PK
    uuid project_id FK
    text kind
    text storage_path
  }
  TRADE_TEMPLATES {
    uuid id PK
    text trade
    text status
    text reviewed_by
    date reviewed_on
    bool is_reviewed
  }
  KB_ENTRIES {
    uuid id PK
    text topic
    text status
    text reviewed_by
    date reviewed_on
  }
  DECISION_SCENARIOS {
    uuid id PK
    uuid project_id FK
    text choice
    numeric result_lyd
  }
  NOTIFICATION_SETTINGS {
    uuid project_id PK
    bool enabled
    text weekday
    text channel
  }
  NOTIFICATION_LOG {
    uuid id PK
    uuid project_id FK
    timestamptz sent_at
    text status
  }
  OUTBOX_EVENTS {
    uuid id PK
    uuid project_id FK "0007"
    text event_type
    jsonb payload
    timestamptz processed_at
  }
  AUDIT_LOG {
    uuid id PK
    uuid actor_id
    uuid project_id FK "0006"
    text table_name
    text action
    jsonb detail "0006"
    timestamptz at
  }
  FEATURE_FLAGS {
    text module PK
    bool enabled
  }
```

**ملاحظات على الـERD:**
- `EXPENSES.phase_id` و`PAYMENTS.phase_id` و`QUANTITY_ITEMS.phase_id` اختيارية، لتسمح بتسجيل المال دون ربط بمرحلة.
- `PURCHASES` لا يحمل مفتاحًا خارجيًا نحو `EXPENSES`؛ الربط يتم بحدث `purchase.recorded` كما في القسم 6 من المعمارية.
- `client_op_id` على الجداول التي يكتب فيها المستخدم بلا اتصال (3.20)، ويُفرض فريدًا لكل مشروع لمنع التكرار.
- `OUTBOX_EVENTS` و`AUDIT_LOG` و`FEATURE_FLAGS` جداول تقنية تملكها `shared-kernel`.
- كيانات `TRADE_TEMPLATES` وKB_ENTRIES تحمل حقول المراجعة (من ولماذا وتاريخ) ولا تُعرض للمستخدم إلا إذا كانت مراجعة.

### تحديث ERD (الإصدار 2.1، ترحيل 0002)

أُضيفت بعد كتابة المتطلبات الكيانات التالية، وهي غير مرسومة في المخطط أعلاه:

| الكيان | الوحدة | الغرض | المتطلب |
|---|---|---|---|
| OBLIGATIONS | finance | الالتزامات والديون وتاريخ استحقاقها | FR-FIN-06 |
| EXPECTED_INCOME | finance | الدخل المتوقع وتوقيته | FR-FIN-07 |
| CONCRETE_POURS | quality | سجل الخرسانة المهيكل (الموقع، الكمية، المورد، عينات المكعبات) | FR-QLT-04 |

وتغيّرت أيضًا: حالات العيب صارت مفتوح وقيد المعالجة ومغلق، وأُضيف نوع قائمة «جاهزية»، وأُضيف حقل تكلفة النقل إلى سجل الأسعار. الكيانات الثلاثة ترتبط بالمشروع، وCONCRETE_POURS ترتبط اختياريًا بالمرحلة وبقائمة الفحص.

---

## 6. مصفوفة التتبع: الميزة ← حالة الاستخدام ← الجدول ← الوحدة

| الميزة | حالات الاستخدام | الجداول الرئيسية | الوحدة |
|---|---|---|---|
| 3.1 المشاريع والمراحل | UC-02، 03، 04 | projects، phases، tasks | projects |
| 3.2 الميزانية | UC-06، 07 | budget_categories، expenses | finance |
| 3.3 حاسبات الكميات | UC-12 | quantity_items | materials |
| 3.4 الوثائق | UC-15 | documents | documents |
| 3.5 لوحة التحكم | UC-29 | عروض قراءة | dashboard |
| 3.6 المساعد | UC-25، 30 | kb_entries | knowledge |
| 3.7 الاستمرار أو التوقف | UC-13 | decision_scenarios | decisions |
| 3.8 توثيق الصور | UC-14 | photos | documents |
| 3.9 جدول الكميات | UC-09، 10 | quantity_items، purchases | materials |
| 3.10 سجل الأسعار | UC-11 | price_records | materials |
| 3.11 الحسابات والصلاحيات | UC-01، 05، 28 | profiles، project_members، shared_reports | identity |
| 3.12 نقاط التفتيش | UC-18 | checklists، checklist_items | quality |
| 3.13 سجل الخرسانة | UC-19 | checklists (kind = concrete) | quality |
| 3.14 نقاط التوقف الآمنة | UC-23 | checklists | quality |
| 3.15 بوابة الجاهزية | UC-22 | projects، audit_log | projects |
| 3.16 العقود والدفعات | UC-16، 17 | contracts، payments، change_orders | finance |
| 3.17 العيوب | UC-20 | issues | quality |
| 3.18 العملة | UC-08 | exchange_rates | finance |
| 3.19 الإدخال السريع | UC-07 | expenses | finance |
| 3.20 بلا اتصال | UC-32 | client_op_id | shared-kernel |
| 3.21 التقرير الأسبوعي | UC-26، 27 | notification_settings، notification_log | notifications |
| 3.22 حزم التشطيب | UC-24 | trade_templates | trades |
| 3.23 تسليم المرحلة | UC-21 | phase_closing_checks، stock_counts | projects، quality، materials |

---

## 7. ما يتبقى في هذه المرحلة

1. مراجعة الكيانات مع المراجع الهندسي (لا تُستخدم أرقام القيم حتى تُعتمد).
2. تحديث `schema.sql` إلى الإصدار 2 وفق هذا الـERD، وتشغيله على PostgreSQL المحلي كما فُعل سابقًا.
3. مخطط تسلسل (Sequence) لـUC-07 وUC-21 للوحدات والأحداث.
4. ~~اختيار التقنية النهائية~~ تم (28 أكتوبر 2026): القرارات A8 وA9 وA11 في المعمارية.

---

## 8. مخطط التسلسل: UC-07 تسجيل مصروف سريع (مع العمل بلا اتصال)

> **التصميم الهدف مع 3.20 (بلا اتصال، خلف علم ميزة ولم تُبنَ).** النسخة المبنية في القسم 13.2.

القاعدة هنا: الواجهة تكتب محليًا أولًا، ثم ترسل الطلب مع `client_op_id` فيصير الإرسال المكرر آمنًا. والمالية (L2) تُنشئ المصروف وتصدر حدثًا، ولا تستدعيها الوحدات الأخرى مباشرة.

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant UI as الواجهة
  participant Q as طابور محلي
  participant API as مسار الخادم
  participant FIN as finance
  participant DB as قاعدة البيانات
  participant OB as outbox
  participant NOT as notifications

  O->>UI: يفتح الإدخال السريع ويدخل المبلغ والبند
  UI->>UI: يولّد client_op_id ويضغط صورة الفاتورة
  UI->>Q: تخزين السجل محليًا بحالة pending
  UI-->>O: تأكيد فوري (يعمل بلا اتصال)

  alt الاتصال متاح
    Q->>API: POST expense مع client_op_id
  else الاتصال غير متاح
    Note over Q: يبقى pending وتُعاد المحاولة عند عودة الاتصال
    Q-->>API: إعادة الإرسال لاحقًا
  end

  API->>API: التحقق من الصلاحية (can_write) ومن المدخلات
  API->>FIN: createExpense(command)
  FIN->>DB: INSERT expenses مع client_op_id
  alt السجل جديد
    DB-->>FIN: تم الإنشاء
    FIN->>OB: حفظ حدث expense.created في المعاملة نفسها
    FIN-->>API: 201 مع المعرف
  else تكرار (unique violation)
    DB-->>FIN: السجل موجود
    FIN-->>API: 200 مع المعرف الأصلي (لا تكرار)
  end
  API-->>Q: تأكيد، فتصير الحالة synced
  Q-->>UI: تحديث الحالة

  OB-->>NOT: expense.created (غير متزامن)
  NOT->>NOT: هل تجاوز الإنفاق بند الطوارئ؟
  opt تجاوز
    NOT-->>O: تنبيه في التطبيق أو البريد
  end
```

**ملاحظات على UC-07:**
- الصورة تُضغط في المتصفح قبل التخزين المحلي، لأن حجم الصورة الكامل قد يتجاوز الذاكرة المحلية.
- التكرار لا يُنشئ سجلًا ثانيًا، ويعيد المعرف الأصلي، فلا تتضاعف المصروفات بإعادة الإرسال.
- التنبيه بتجاوز الميزانية غير متزامن، فلا يبطئ التسجيل.
- إن رُفض الطلب بخطأ تحقق (مثل مبلغ صفر) يبقى السجل المحلي بحالة `rejected` ويظهر للمالك ليصححه، ولا يُحذف صامتًا.

---

## 9. مخطط التسلسل: UC-21 إنهاء مرحلة (وفق 3.23 والوحدات المعزولة)

القاعدة هنا: `projects` (L1) لا تستدعي `quality` ولا `materials` (L2) مباشرة. تبدأ الأوامر بطلب إغلاق، وتعود النتائج بأحداث، فتقرر `projects` في النهاية.

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant UI as الواجهة
  participant PRJ as projects
  participant DB as قاعدة البيانات
  participant OB as outbox
  participant QA as quality
  participant MAT as materials
  participant NOT as notifications

  O->>UI: يطلب إنهاء المرحلة
  UI->>PRJ: closePhase(phaseId)
  PRJ->>DB: phases.status = closing
  PRJ->>OB: حدث phase.closing_requested
  PRJ-->>UI: المرحلة في وضع الإغلاق

  par تشغيل الوحدات المستهلكة
    OB-->>QA: phase.closing_requested
    QA->>DB: إنشاء checklists بنوع closing من قالب الحزمة
    QA-->>O: قائمة التسليم جاهزة (إزالة المخلفات، التنظيف، الحماية، صور بعد)
  and
    OB-->>MAT: phase.closing_requested
    MAT->>DB: إنشاء مهمة جرد للمواد المرتبطة بالمرحلة
    MAT-->>O: طلب إدخال المتبقي من كل مادة
  end

  O->>UI: يكمل بنود التسليم ويدخل المتبقي
  UI->>QA: إتمام القائمة
  QA->>DB: checklists.status = completed
  QA->>OB: حدث checklist.completed
  UI->>MAT: تسجيل الجرد
  MAT->>DB: INSERT stock_counts
  MAT->>MAT: المستهلك = المشتريات - المتبقي، ومقارنته بالمسموح
  MAT->>OB: حدث stock.counted وحدث stock.over_allowance عند التجاوز

  OB-->>PRJ: checklist.completed وstock.counted
  PRJ->>DB: هل اكتمل الشرطان؟
  alt مكتمل
    PRJ->>DB: phase_closing_checks = complete
    PRJ->>DB: phases.status = done
    PRJ->>OB: حدث phase.closed
  else ناقص
    PRJ-->>O: تحذير بالناقص مع طلب تأكيد صريح
    alt المالك يؤكد
      PRJ->>DB: phase_closing_checks = incomplete_confirmed
      PRJ->>DB: phases.status = done
      PRJ->>OB: حدث phase.closed مع سبب النقص
    else لا يؤكد
      PRJ->>DB: تبقى المرحلة closing
    end
  end

  OB-->>NOT: stock.over_allowance
  NOT-->>O: تنبيه بالمواد المتجاوزة (ضمن التقرير الأسبوعي أيضًا)
```

**ملاحظات على UC-21:**
- كل وحدة تنشئ ما يخصها عند استلام الحدث، فلا يعرف `projects` تفاصيل التنظيف أو الجرد، ويعرف فقط هل اكتمل الشرطان.
- التأخر في أي وحدة لا يوقف الأخرى. الحدث ينتظر في `outbox` حتى يعالجه المستهلك، وإعادة المعالجة لا تضر لأن المستهلك مصمم ليكون idempotent.
- القرار النهائي بيد المالك دائمًا، فلا يمنع النظام الإغلاق آليًا (القرار D2).
- إن غابت قائمة التسليم أو الجرد، لا تُحذف المرحلة من الجدول، بل تبقى `closing` وتظهر في التقرير الأسبوعي (3.21).

---

## 10. ما تم في هذه المرحلة وما تبقى

- **تم:** حالات الاستخدام، ومخططات الأنشطة، وERD الإصدار 2 (مطبّق في `schema.sql`)، ومخططات التسلسل لـUC-07 وUC-21.
- **يتبقى:** مراجعة المخططات مع المراجع الهندسي فيما يخص قوائم التسليم، والقرارات الخمس لمراجعة المخططات (لم تُحسم)، ومخططات الواجهات والمتطلبات المرقّمة. أما التقنية فقد حُسمت (A8 وA9 وA11).

---

## 11. مخطط التسلسل: UC-01 التسجيل برقم الهاتف وكلمة المرور (ترحيل 0003، 12 نوفمبر 2026)

القاعدة هنا: لا يوجد مستخدم بلا ملف شخصي. Supabase Auth يضيف المستخدم إلى `auth.users`، وفي المعاملة نفسها يُنشئ الـtrigger `on_auth_user_created` سجله في `profiles`. لذلك لا يحتاج التطبيق إلى جلسة مفتوحة لإنشاء الملف، وهذا مهم لأن التسجيل مع تأكيد الرقم لا يعيد جلسة.

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant UI as واجهة التسجيل
  participant ID as identity (application)
  participant AUTH as Supabase Auth
  participant DB as PostgreSQL

  O->>UI: الاسم + الهاتف + كلمة المرور + الجنسية + (الرقم الوطني أو رقم الجواز)
  UI->>ID: signUp(phone, password, fullName, nationality, nationalId | passportNumber)
  ID->>ID: تحقق: صيغة الهاتف الليبي، وطول كلمة المرور، وصيغة الرقم الوطني (قانون 8/2014) أو الجواز
  alt مدخل غير صالح
    ID-->>UI: رسالة خطأ عربية تحت الحقل (لا يُرسل شيء)
  else مدخل صالح
    ID->>ID: اسم الدخول = 218XXXXXXXXX@phone.rakeeza.invalid (قرار 13 نوفمبر)
    ID->>AUTH: signUp({ email: اسم الدخول, password, options.data: phone, full_name, nationality, national_id | passport_number })
    AUTH->>DB: insert into auth.users
    DB->>DB: trigger on_auth_user_created → handle_new_user()
    alt لا وثيقة، أو رقم مسجّل من قبل
      DB-->>AUTH: إلغاء المعاملة كاملة (لا مستخدم بلا ملف)
      AUTH-->>UI: خطأ
      UI-->>O: «تعذّر إنشاء الحساب...» (لا تحدد أي رقم مسجّل)
    else الوثيقة صالحة وغير مكررة
      DB->>DB: insert into profiles(id, full_name, nationality, national_id | passport_number)
      DB-->>AUTH: تمّت المعاملة (المستخدم والملف معًا)
    end
    opt تأكيد الرقم برسالة (غير مستخدم: لا مزوّد SMS في ليبيا حاليًا)
      AUTH-->>O: رمز تحقق برسالة SMS
      O->>UI: إدخال الرمز
      UI->>AUTH: verifyOtp(phone, token)
    end
    AUTH-->>UI: جلسة
    UI-->>O: الانتقال إلى معالج الدخول الأول (FR-ID-01)
  end
```

**ملاحظات على UC-01:**
- الدالة `handle_new_user` تعمل بصلاحية مالكها (`security definer`) لأن المستخدم الجديد لا يملك بعد حق الكتابة في `profiles`، و`search_path` فارغ وكل الأسماء مؤهلة بالمخطط، فلا يمكن خداعها بكائن بالاسم نفسه.
- الاسم يأتي من بيانات التسجيل، ويُحذف ما حوله من مسافات، والاسم الفارغ يُخزَّن `null`.
- **وثيقة الهوية (FR-ID-06، ترحيل 0005):** الليبي يُدخل الرقم الوطني، وغير الليبي رقم الجواز، ويُحفظ الرقم المطابق للجنسية فقط. لا يمكن تجاوز النموذج باستدعاء Supabase مباشرة، لأن الـtrigger نفسه يرفض التسجيل بلا وثيقة. والرقم مكتوب مرة واحدة: يستطيع المستخدم تعديل اسمه فقط (صلاحيات أعمدة). ولا يراه أحد غير صاحبه، لا أعضاء المشروع ولا التقارير.
- رسالة رفض الرقم المكرر لا تذكر أي رقم مسجّل، حتى لا يُستخدم النموذج للتحقق من أرقام الآخرين.
- حذف المستخدم من `auth.users` يحذف ملفه تلقائيًا (`on delete cascade`).
- `profiles` خاص بصاحبه: لا يقرأ المستخدم ولا يعدّل إلا ملفه (سياسة `own_profile`)، وهذا مختبَر في `tests/db/rls_0003.test.sql`.
- لا كيان جديد في ERD: الترحيل يضيف دالة وtrigger فقط.

---

## 12. مخطط التسلسل: UC-02 معالج المشروع الأول (ترحيل 0006، 14 نوفمبر 2026)

القاعدة هنا: الإجابات تبقى في المتصفح بين الخطوات، والمشروع لا يُنشأ إلا مرة واحدة في الخطوة الأخيرة، في معاملة واحدة، وبصلاحية المالك نفسه (RLS).

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant UI as صفحات المعالج (المتصفح)
  participant S as sessionStorage
  participant P as projects (application)
  participant DB as PostgreSQL

  O->>UI: 1. الاسم، المدينة (شعبية أو أخرى)، النوع، المساحة
  UI->>UI: تحقق فوري بقواعد domain نفسها
  UI->>S: حفظ الإجابات
  UI->>DB: قراءة phase_templates (غير مراجَع)
  O->>UI: 2. اختيار المرحلة الحالية
  O->>UI: 3. الإجمالي، المتاح، المصروف السابق، الطوارئ %
  opt المصروف السابق أكبر من الإجمالي
    UI-->>O: تحذير (لا منع)
  end
  O->>UI: 4. مراجعة «مشروعك جاهز»
  opt تجاوز الميزانية
    O->>UI: تأكيد صريح
  end
  UI->>P: createFirstProjectAction(الإجابات)
  P->>P: إعادة التحقق كاملًا وحساب المراحل (لا ثقة بالمتصفح)
  P->>DB: rpc create_first_project (SECURITY INVOKER)
  DB->>DB: insert projects + phases (RLS)
  opt تأكيد التجاوز
    DB->>DB: private.log_audit إلى audit_log (المستدعي هو الفاعل)
  end
  DB-->>P: معرّف المشروع (أو رفض: مشروع ثانٍ)
  P-->>UI: نجاح
  UI->>S: حذف الإجابات
  UI-->>O: ملخص المشروع: المرحلة الحالية، الميزانية، المصروف، المتبقي، الطوارئ
```

**ملاحظات على UC-02:**
- المعالج أربع خطوات؛ خطوة «فريق المشروع» في التصميم (S02.4) مؤجلة لأنها تدعو حسابات مهندس ومقاول المستبعدة.
- كل الحسابات (المتبقي، الطوارئ) في domain بأرقام عشرية؛ الدالة في القاعدة تحفظ فقط، وقيود الجداول تتحقق مرة ثانية.
- فشل أي إدخال (مثل حالة مرحلة غير صالحة) يلغي المعاملة كلها، فلا يبقى مشروع بلا مراحل.

---

## 13. النواة كما بُنيت: المخططات والحدود المعروفة (الدرجة 3، 19 نوفمبر 2026)

**الغرض:** القسم 17.2 من المرجع يعرّف الدرجة 3 بأنها «مكتوبة في التقرير مع مخطط وحدود معروفة». هذا القسم يفعل ذلك لميزات
النواة (الأولوية 0) **كما بُنيت فعلًا**، لا كما صُمّمت في أكتوبر. حيث يختلف المبني عن التصميم الأول (مثل العمل بلا اتصال) يُقال ذلك صراحة.
كل قاعدة مذكورة هنا لها اختبار؛ أسماء الملفات بين قوسين.

### 13.0 خريطة القسم

| الميزة | المخطط | الاختبارات الرئيسية | الحدود |
|---|---|---|---|
| 3.11 الحسابات والصلاحيات | 11 (التسجيل)، 13.1 (الصلاحيات) | `tests/db/rls*.test.sql`، `journey.spec.ts` (الغريب) | 13.9 |
| 3.1 المشاريع والمراحل والمهام | 12 (المعالج)، 13.5 | `phase-schedule.test.ts`، `tasks.test.ts`، `rls_0010`، `rls_0012`، `journey.spec.ts` | 13.9 |
| 3.2 الميزانية والمصروفات | 13.2، 13.3، 13.4 | `expense*.test.ts`، `change-expense.test.ts`، `rls_0009`، `rls_0015`، `rls_0016`، `expense-edit.spec.ts`، `expense-filter.spec.ts` | 13.9 |
| 3.19 الإدخال السريع | 13.2 | `create-expense.test.ts`، `quick-expense-timing.spec.ts`، `receipt.spec.ts` | 13.9 |
| 3.4 الوثائق والصور | 13.6 | `photo.test.ts`، `document.test.ts`، `rls_0013`، `rls_0014`، `photos.spec.ts`، `documents.spec.ts` | 13.9 |
| 3.5 لوحة التحكم | 13.7 | `next-step.test.ts`، `tasks.test.ts` (`overallProgress`)، `journey.spec.ts` | 13.9 |

### 13.1 نموذج الصلاحيات (3.11، NFR-SEC-01)

القاعدة هنا: **قاعدة البيانات هي التي تقرر**، لا الواجهة. كل جدول فيه `project_id` وعليه RLS. الخادم يستعمل جلسة المستخدم نفسه
دائمًا، ولا يستعمل مفتاح الخدمة (service role) أبدًا، فلا يستطيع خطأ في الكود أن يتجاوز RLS.

```mermaid
flowchart TD
  R[طلب من المتصفح] --> S[Server Action أو صفحة على الخادم]
  S --> C[عميل Supabase بجلسة المستخدم]
  C --> DB{RLS على الجدول}
  DB -- قراءة --> M{"is_member(project_id)؟<br/>المالك أو عضو"}
  DB -- كتابة --> W{"can_write(project_id)؟<br/>المالك أو عضو editor"}
  M -- نعم --> OK[الصفوف]
  M -- لا --> E[لا صفوف: الغريب لا يعرف أن الصف موجود]
  W -- نعم --> G[قيود الجدول والـtriggers]
  W -- لا --> X[رفض أو 0 صفوف]
  G --> OK2[حفظ + audit_log أو outbox في المعاملة نفسها]
  ST[ملفات التخزين] --> SP{"أول مجلد في المسار = معرّف المشروع<br/>private.project_of_path"}
  SP --> M
  SP --> W
```

- الملفات تتبع القاعدة نفسها: أول مجلد في مسار كل ملف هو معرّف المشروع، وسياسات `storage.objects` تسأل `is_member` للقراءة
  و`can_write` للرفع والحذف (ترحيل 0013).
- الدوال العامة الجديدة تُسحب منها صلاحية `anon` صراحة، لأن Supabase يمنحها افتراضيًا (درس ترحيل 0011).
- كل جدول جديد له اختبار يثبت أن الغريب لا يقرأ ولا يكتب، وكل ترحيل جديد جُرّب باختبار الطفرة: يُكسر عمدًا فيفشل الاختبار.

### 13.2 تسجيل مصروف سريع كما بُني (UC-07، FR-FIN-02، NFR-USE-03)

**الفرق عن التصميم الأول (القسمان 4.1 و8):** لا طابور محلي ولا عمل بلا اتصال، لأن 3.20 خلف علم ميزة ولم تُبنَ. لكن منع التكرار
مبني من الآن (`client_op_id`)، فيصير الطابور المحلي إضافة لا إعادة تصميم.

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant B as المتصفح (QuickExpenseForm)
  participant ST as التخزين الخاص
  participant A as Server Action
  participant UC as finance: createExpense
  participant DB as PostgreSQL

  B->>B: يولّد client_op_id مرة واحدة لكل مصروف
  O->>B: الاسم + المبلغ + النوع (3 إجابات إلزامية)؛ المرحلة الحالية والتاريخ معبّآن
  opt صورة الفاتورة (اختيارية، آخر النموذج)
    B->>B: يفحص النموذج بقواعد النطاق نفسها أولًا (لا رفع لنموذج سيُرفض)
    B->>B: تحويل HEIC عند الحاجة، ثم ضغط إلى JPEG بحد 1600 بكسل
    B->>A: prepareReceiptUploadAction
    A->>ST: رمز رفع لمرة واحدة إلى المشروع/receipts/معرّف.jpg (السياسة تتحقق من can_write)
    B->>ST: رفع الصورة بالرمز
  end
  B->>A: createExpenseAction(النموذج)
  A->>A: المشروع من جلسة المستخدم، لا من النموذج
  A->>UC: createExpense
  UC->>UC: validateNewExpense (المبلغ Decimal بثلاث خانات، لا تاريخ مستقبلي)
  opt مع فاتورة
    UC->>ST: info: موجودة؟ JPEG؟ أقل من 5 ميغابايت؟
  end
  UC->>DB: rpc create_expense (SECURITY INVOKER)
  alt جديد
    DB->>DB: insert expenses + outbox expense.created (معاملة واحدة)
    DB-->>UC: created
  else الطلب نفسه مرة ثانية
    DB-->>UC: duplicate + المعرّف الأصلي
    UC->>ST: حذف الصورة الزائدة
  else رفض
    UC->>ST: حذف الصورة (لا ملف بلا مصروف)
  end
  UC-->>B: «تم حفظ المصروف» (S14.2)
```

### 13.3 تعديل المصروف وحذفه مع سجل التدقيق (FR-SYS-03، ترحيل 0016)

القاعدة هنا: **سجل التدقيق تكتبه قاعدة البيانات نفسها بـtrigger**، فلا يوجد طريق للتعديل أو الحذف (الواجهة، أو استدعاء مباشر للـAPI)
يتجاوزه. سياسة الكتابة على `expenses` موجودة منذ 0001، و0016 لم يضف طريقًا جديدًا بل أمّن الموجود.

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant B as المتصفح
  participant A as Server Action
  participant UC as finance: update/deleteExpense
  participant DB as PostgreSQL
  participant G as expenses_guard (BEFORE UPDATE)
  participant T as expenses_audit (AFTER UPDATE/DELETE)
  participant ST as التخزين

  O->>B: يفتح المصروف من القائمة ويعدّله
  B->>A: updateExpenseAction
  A->>UC: updateExpense (validateExpenseEdit: التاريخ إلزامي)
  UC->>DB: update expenses ... where id and project_id
  DB->>DB: RLS: can_write؟ (لا = 0 صفوف = «غير موجود»)
  DB->>G: قواعد create_expense للحقول التي تغيّرت؛ المشروع وclient_op_id والإنشاء والفاتورة لا تتغير
  DB->>T: audit_log (من، متى، القيم قبل وبعد) + outbox expense.updated
  Note over T: الحفظ بلا تغيير لا يُسجَّل
  O->>B: «حذف المصروف» ثم «نعم، احذف المصروف»
  B->>A: deleteExpenseAction
  A->>UC: deleteExpense
  UC->>DB: delete ... returning receipt_path
  DB->>T: audit_log (كل القيم القديمة) + outbox expense.deleted
  UC->>ST: حذف صورة الفاتورة، بعد حذف الصف فقط، ومن مجلد هذا المشروع فقط
  UC-->>B: القائمة مع رسالة تأكيد
```

### 13.4 قائمة المصروفات وتصفيتها (S13.1، S13.2، أساس FR-FIN-05)

```mermaid
flowchart LR
  F["نموذج التصفية S13.2<br/>(GET عادي)"] --> U["/expenses?q=&period=&phase=&type="]
  U --> P["parseExpenseFilter<br/>يهمل ما لا يعرفه؛ البحث: حروف وأرقام ومسافات فقط"]
  P --> R["periodRange: الفترة إلى تواريخ (أشهر ليبيا)"]
  R --> Q1["الصفوف: أحدث 50 مطابقة + عددها"]
  R --> Q2["المبالغ: كل المطابقة (أو خطأ إن نقصت)"]
  Q2 --> S["monthSummary في النطاق: مجموع Decimal"]
  Q1 --> V[الشاشة تعرض فقط]
  S --> V
```

- مجموع «مجموع النتائج» يأتي من **كل** المصروفات المطابقة لا من الخمسين الظاهرة، وهذا معيار FR-FIN-05 (المجموع يطابق المصروفات).
- إن أعاد Supabase مبالغ أقل من العدد (حده 1,000 صف في الطلب)، يرمي القارئ خطأً بدل عرض مجموع خاطئ بصمت.

### 13.5 المراحل والتأخير والمهام (FR-PRJ-03، FR-PRJ-04)

```mermaid
flowchart TD
  A[مرحلة: الحالة + تواريخ مخططة وفعلية] --> B{النهايتان معروفتان؟}
  B -- نعم --> B1[التأخير = النهاية الفعلية - المخططة]
  B -- لا --> C{فاتت النهاية المخططة ولم تنتهِ؟}
  C -- نعم --> C1[متأخرة الآن = اليوم - النهاية المخططة]
  C -- لا --> D{البدايتان معروفتان؟}
  D -- نعم --> D1[التأخير = البداية الفعلية - المخططة]
  D -- لا --> E{فاتت البداية المخططة ولم تبدأ؟}
  E -- نعم --> E1[متأخرة الآن = اليوم - البداية المخططة]
  E -- لا --> F{يوجد تاريخ مخطط؟}
  F -- نعم --> F1[في الموعد]
  F -- لا --> F2[غير معروف]
```

- النهاية تُفحص قبل البداية، لأن التأخر في الإنهاء هو ما يدفع المالك ثمنه (`phaseDelay`).
- «اليوم» هو تاريخ ليبيا (`todayInTripoli`)، والتواريخ الفعلية لا تكون بعد اليوم، والنهاية لا تسبق البداية (النطاق، ثم قيود 0010).
- الحالة والتواريخ قد تختلفان (مثل «قيد التنفيذ» بلا بداية فعلية)، وهذا مسموح عمدًا (القرار D2): المالك يسجّل ما يعرفه.
- **المهام:** نسبة إنجاز المرحلة = المنجزة ÷ الكل، مقرّبة للأسفل. المهمة متأخرة إذا فات موعدها ولم تُنجز. الـtrigger
  `tasks_guard` (0012) يمنع ربط مهمة بمرحلة مشروع آخر أو نقلها إلى مشروع آخر، ويضبط وقت الإنجاز بنفسه.

### 13.6 رفع الملفات: صور الموقع والوثائق وصورة الفاتورة (FR-DOC-01، FR-DOC-02، NFR-SEC-03)

القاعدة هنا: **الملف لا يمر بخادم التطبيق**. المتصفح يرفعه مباشرة إلى التخزين الخاص برمز لمرة واحدة، ثم يتحقق الخادم منه
قبل تسجيله. ثلاث خطوات، والنموذج يُفحص في المتصفح قبل الرفع.

```mermaid
sequenceDiagram
  autonumber
  participant B as المتصفح
  participant A as Server Action
  participant ST as التخزين الخاص (project-files)
  participant DB as PostgreSQL

  B->>B: صورة: HEIC إلى JPEG عند الحاجة، ثم ضغط (1600 بكسل، JPEG 0.8). وثيقة: PDF أو JPEG أو PNG حتى 10 ميغابايت
  B->>A: 1. اطلب رمز رفع
  A->>ST: createSignedUploadUrl(المشروع/photos أو documents أو receipts/معرّف جديد)
  Note over ST: سياسة الرفع: can_write على المشروع في أول مجلد
  ST-->>B: رمز لمرة واحدة
  B->>ST: 2. رفع الملف
  B->>A: 3. سجّل (المسار + البيانات)
  A->>A: النطاق: المسار في مجلد هذا المشروع؟ البيانات صالحة؟
  A->>ST: info: موجود؟ النوع والحجم صحيحان؟
  alt صالح
    A->>DB: insert photos أو documents (قيد المسار بمطابقة نمط + guard)
  else مرفوض
    A->>ST: حذف الملف المرفوع
  end
  Note over B,ST: العرض: روابط موقّعة مدتها 10 دقائق، لا روابط عامة أبدًا
```

### 13.7 لوحة المشروع S07.1 (FR-DSH-01، FR-DSH-02)

كل رقم في اللوحة يأتي من نطاق وحدته (القاعدة R5)؛ اللوحة تعرض فقط.

```mermaid
flowchart TD
  S[ابدأ] --> A{سُجّل أي مصروف في التطبيق؟}
  A -- لا --> A1[«سجّل أول مصروف»]
  A -- نعم --> B{مرحلة متأخرة الآن؟}
  B -- نعم --> B1[«راجع تأخر مرحلة …» الأسبق في الخطة]
  B -- لا --> C{مهمة فات موعدها؟}
  C -- نعم --> C1[«أنجز المهمة: …» الأقدم موعدًا]
  C -- لا --> D{المرحلة الحالية بلا تواريخ؟}
  D -- نعم --> D1[«حدّد تواريخ مرحلة …»]
  D -- لا --> E[«سجّل مصروفات اليوم»]
```

- **التقدم العام** (قرار 19 نوفمبر): متوسط المراحل بوزن متساوٍ؛ المكتملة 100%، والتي لها مهام نسبة مهامها المنجزة، وغيرها 0%،
  مقرّبًا للأسفل حتى لا يظهر 100% قبل اكتمال كل المراحل (`overallProgress`).
- **المصروف** = المصروف قبل التطبيق + مجموع المصروفات المسجلة (`totalSpent`)، و**المتبقي والطوارئ** من `budgetSummary`.

### 13.8 تحديث ERD (الإصدار 2.2، الترحيلات 0010–0016)

لا جداول جديدة بعد 0009؛ الترحيلات أضافت أعمدة وقيودًا وtriggers على جداول ERD الإصدار 2:

| الترحيل | الجدول | ما أُضيف | لماذا |
|---|---|---|---|
| 0010، 0011 | phases | `update_phase_schedule`، وقيود ترتيب التواريخ، وسحب `anon` | FR-PRJ-03 |
| 0012 | tasks | `created_at`، وقيد طول العنوان، وtrigger `tasks_guard` | FR-PRJ-04 |
| 0013 | photos، storage | عمودا الحجم ووقت الرفع، وtrigger، والمخزن `project-files` وسياساته، و`private.project_of_path` | FR-DOC-02، NFR-SEC-03 |
| 0014 | documents | أعمدة العنوان والمرحلة والإصدار والنوع والحجم (10 ميغابايت)، وقيد المسار بمطابقة نمط، وtrigger | FR-DOC-01 |
| 0015 | expenses | قيد مسار الفاتورة، وفهرس فريد، و`create_expense` بمعامل الفاتورة | UC-07 |
| 0016 | expenses | trigger `expenses_guard` وtrigger `expenses_audit`؛ الأحداث `expense.updated` و`expense.deleted` | FR-SYS-03 |

### 13.9 الحدود المعروفة لكل ميزة من النواة

هذه حدود يعرفها الفريق ويقولها للجنة؛ ليست أخطاء مخفية. ما يحتاج قرارًا مسجّل في تقرير الحالة (القسم 7).

**3.11 الحسابات والصلاحيات**
- الدخول برقم الهاتف دون رسالة SMS (لا مزوّد متاح في ليبيا)، فالرقم لا يُتحقق من ملكيته.
- الأعضاء (مهندس، مقاول) يُدعون برقم هاتف حساب مسجَّل من شاشتي S03.1 وS03.2 (القسم 34، قرار D11)؛ والقديمان `editor` و`viewer` لا يُعرضان. رابط المشاركة للمهندس بلا حساب بُني في القسم 32.
- لا استعادة لكلمة المرور (تحتاج قناة تحقق).

**3.1 المشاريع والمراحل والمهام**
- مشروع واحد لكل مالك في النسخة الأولى.
- لا مخطط Gantt (FR-PRJ-03 يستثنيه صراحة)، ولا ترابط بين المراحل: تأخر مرحلة لا يؤخر التي بعدها تلقائيًا.
- لا تُضاف مرحلة ولا يُعاد ترتيبها من الواجهة؛ قائمة المراحل مقترحة ولم يراجعها مهندس (`unreviewed`).
- لا يُعدَّل عنوان المهمة ولا موعدها بعد إنشائها؛ تُغيَّر حالتها أو تُحذف فقط.

**3.2 الميزانية والمصروفات، و3.19 الإدخال السريع**
- لا عمل بلا اتصال (3.20 خلف علم ميزة)؛ منع التكرار مبني فقط.
- لا عملة أجنبية (3.18، الأولوية 1)؛ كل المبالغ بالدينار.
- القائمة تعرض أحدث 50 مصروفًا؛ الأقدم يُصل إليه بالتصفية. والمجموع يرفض العمل بدل أن يخطئ إن تجاوز المطابق 1,000 صف.
- البحث لا يوحّد الهمزات والتاء المربوطة («اسمنت» لا يجد «إسمنت»)، ولا فترة بتاريخين يختارهما المالك.
- تقرير المصروفات (FR-FIN-05) بُني 21 نوفمبر (القسم 30)؛ لا فترة بتاريخين ولا تصدير.
- صورة الفاتورة لا تتغير من شاشة التعديل.
- زمن الشخص في الإدخال السريع لم يُقس (قيس نصيب التطبيق فقط: نحو 0.8 ثانية).

**3.4 الوثائق والصور**
- تحويل HEIC يعمل في المتصفحات التي اختُبرت، لكنه لم يُجرَّب بصورة من آيفون حقيقي (الاختبار متخطى حتى تتوفر الصورة).
- إن أُغلقت الصفحة بين رفع الملف وتسجيله يبقى ملف بلا صف؛ ملف خاص وغير ضار، ولا تنظيف تلقائي له بعد.
- Supabase يمنع حذف الملفات بـSQL، فحذف حساب من القاعدة لا يحذف ملفاته؛ الاختبارات تحذف ملفاتها بنفسها عبر Storage API.
- مكتبة HEIC (`heic-to`) رخصتها LGPL، وتُحمَّل عند الحاجة فقط.

**3.5 لوحة التحكم**
- S07.3 (بلا اتصال) وS07.4 (تنبيهات الدفعات والعيوب والجاهزية) لم تُبنيا لأنهما تعتمدان على ميزات لم تُبنَ.
- «المواد والكميات» تظهر «قريبًا».
- **لا عامل يعالج أحداث الـoutbox بعد**: الأحداث تُكتب في المعاملة نفسها وتنتظر في الجدول، فلا تنبيه بتجاوز الميزانية خارج اللوحة.

**عام**
- الموقع المنشور يعمل على القاعدة التجريبية؛ لا قاعدة إنتاج بعد.
- اختبارات الرحلة الكاملة تُشغَّل يدويًا على القاعدة التجريبية، وليست في CI.
- شاشات بُنيت دون تصميم من الزميل (تعديل المصروف وحذفه، حقل الفاتورة، صف «المتبقي» في اللوحة، صفحة «المزيد»)، كلها مسجّلة في سجل التغييرات.

---

## 14. الأولوية 1، ميزة 3.7 (قيد البناء): الشريحة 1، الالتزامات والدخل والرصيد خلال 30 يومًا (19 نوفمبر 2026)

القاعدة هنا (FR-DEC-01): **الدخل الذي يصل بعد موعد التزام لا يغطيه.** لذلك لا يكفي مجموع الدخل ناقص مجموع الالتزامات؛ الرصيد
يُحسب يومًا بيوم.

```mermaid
flowchart TD
  L["السيولة الحالية<br/>المتاح من المعالج − المصروفات منذ تاريخه"] --> S[رتّب الحركات حتى اليوم + 30]
  S --> F{"لكل يوم: الالتزامات أولًا ثم الدخل"}
  F --> B[الرصيد بعد كل حركة]
  B --> N{الرصيد أقل من صفر؟}
  N -- نعم، أول مرة --> W["«عجز متوقع من اليوم …» + أقل رصيد"]
  N -- لا --> C[الحركة التالية]
  W --> C
  C --> F
  B --> E["«الرصيد المتوقع بعد 30 يومًا» = السيولة + الدخل − الالتزامات"]
```

- الالتزام الذي فات موعده يُحسب مستحقًا اليوم، ويُعلَّم «فات موعده».
- **الحدود:** لا وسم «دُفع» (تُحذف الحركة ويُسجَّل الدفع مصروفًا)؛ و«السيولة الحالية» تفترض أن المصروف المؤرخ قبل تاريخ «المتاح»
  خارجه؛ ودون «المتاح» لا رصيد. الشريحة 2 في القسم 15، والشريحة 3 في القسم 16.

---

## 15. الأولوية 1، ميزة 3.7: الشريحة 2، سجل الأسعار وعروض الموردين S24 (19 نوفمبر 2026)

القاعدة هنا: **النظام يعرض ما سجله المالك فقط ولا يتوقع الأسعار** (3.10)، و**العرض المنتهي يُعلَّم دائمًا** فلا يدخل حسابًا بصمت (FR-DEC-03).

```mermaid
flowchart TD
  P[سعر مسجل] --> K{نوعه}
  K -- سعر دفعه المالك --> PAID[لا ينتهي]
  K -- عرض من مورد --> E{له تاريخ صلاحية؟}
  E -- لا --> OPEN[«عرض مورد»]
  E -- نعم --> X{التاريخ قبل اليوم؟}
  X -- نعم --> EXP[«عرض منتهي»]
  X -- لا --> W{يبقى 7 أيام أو أقل؟}
  W -- نعم --> SOON["«ينتهي خلال N أيام» (FR-MAT-10)"]
  W -- لا --> OPEN
```

- **التجميع:** أسعار المادة الواحدة بالوحدة نفسها معًا، مهما اختلفت المسافات أو حالة الحروف اللاتينية؛ والوحدات المختلفة لا تُخلط
  (الطن والكيلو لا يُقارنان). S24.1 صف لكل مادة بآخر سعر، وS24.2 تاريخها من الأحدث.
- **قراءة المبالغ** صارت في `shared-kernel/money-input.ts` (`readMoneyInput`)، لأن المالية والمواد في المستوى نفسه (القاعدة R2)؛
  السعر يقبل الصفر، والمبالغ المدفوعة لا.
- **الحدود:** لا رسم بياني (FR-MAT-09، الأولوية 4)؛ لا تعديل للسعر بعد حفظه (يُحذف ويُسجَّل من جديد)؛ تكلفة النقل مبلغ للتوريد كله
  لا لكل وحدة، فتُعرض بجانب السعر ولا تُضاف إليه؛ تنبيه العروض في التقرير الأسبوعي لم يُبنَ.

---

## 16. الأولوية 1، ميزة 3.7: الشريحة 3، مقارنة الاستمرار والتوقف S18 (20 نوفمبر 2026)

القاعدة هنا (قرار المالك 20 نوفمبر): **لكل سيناريو تكلفة «الآن» وتكلفة «لاحقًا».** تكلفة الآن تُدفع اليوم وتمر بتوقعات السيولة
لثلاثين يومًا من المالية (قاعدة التوقيت نفسها في القسم 14)؛ وتكلفة لاحقًا هي ما يلزم لإكمال المشروع، وعليها وحدها تنطبق نسبة تغير
الأسعار (FR-DEC-02). والمواد الموجودة في الموقع مدفوعة، فتُخصم مرة واحدة قبل أي شيء (FR-DEC-01: بلا عد مزدوج).

```mermaid
flowchart TD
  I["أرقام المالك<br/>الأعمال المتبقية، المواد في الموقع، المرحلة وتكلفتها، الحماية والتخزين وإعادة التشغيل، نسبة الأسعار"] --> B["المطلوب شراؤه = الأعمال المتبقية − المواد في الموقع"]
  B --> C["الاستمرار<br/>الآن = المطلوب · لاحقًا = 0"]
  B --> P["التوقف الآن<br/>الآن = تكاليف التوقف · لاحقًا = المطلوب × (1 + النسبة)"]
  B --> F["إكمال مرحلة ثم التوقف<br/>الآن = المرحلة (بعد المواد) + تكاليف التوقف · لاحقًا = الباقي × (1 + النسبة)"]
  C --> O[السيولة لثلاثين يومًا مع دفع «الآن» اليوم]
  P --> O
  F --> O
  O --> R["لكل سيناريو: الآن ولاحقًا، والرصيد بعد 30 يومًا أو «عجز من …»، والتكلفة حتى الإكمال"]
  I --> M["الناقص يظهر «ناقص» ولا يُخمَّن (FR-DEC-03)"]
```

- **المثال المحسوب يدويًا في الاختبار الشامل:** سيولة 100,000، التزام 30,000 بعد 5 أيام، دخل 40,000 بعد 10؛ أعمال 150,000 ومواد 20,000،
  مرحلة 50,000، توقف 9,500، أسعار +10%: الاستمرار الآن 130,000 وعجز يصل إلى −60,000؛ التوقف الآن 9,500 ولاحقًا 143,000 ورصيد 100,500؛
  إكمال المرحلة الآن 39,500 ولاحقًا 110,000 ورصيد 70,500.
- **S18.2 قائمة للمالك:** أربع خطوات يعلّمها المالك، لكل منها من يقوم بها في الواقع، وملاحظة، والطريقة المختارة. النظام يسجّل ولا يعتمد.
- **فحص الأسعار (FR-DEC-03):** العروض المنتهية، والمواد التي آخر سعرها أقدم من 30 يومًا، تظهر فوق المقارنة مع رابط لسجل الأسعار.
- **الحدود:** التكاليف مبالغ يدخلها المالك (حتى يُبنى جدول الكميات 3.9)؛ مدة التوقف لا تدخل الحساب إلا من خلال مبالغ التخزين والحماية التي
  يقدّرها المالك؛ لا يُقترح أي رقم للحماية أو التخزين (محتوى هندسي)؛ ونقاط التوقف الآمنة (3.14، FR-DEC-04) لم تُبنَ.

---

## 17. الأولوية 1، ميزة 3.18: العملة وسعر الصرف المرجعي (20 نوفمبر 2026)

القاعدة هنا (FR-FIN-04): **كل المجاميع بالدينار**، والمصروف بعملة أخرى يحفظ مبلغه الأصلي وعملته وسعره، ومكافئه بالدينار هو الأصلي
× السعر مقرّبًا للدرهم. والسعر **سعر المالك** (ما دفعه أو ما يعتمده)، لا يُجلب ولا يُتوقع ولا يُقدَّم على أنه رسمي.

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant L as سجل أسعار الصرف
  participant F as نموذج المصروف (المتصفح)
  participant D as finance: validateForeign
  participant DB as PostgreSQL

  O->>L: يسجّل سعره لكل عملة بتاريخه (اختياري)
  O->>F: يفتح «دُفع بعملة أخرى» ويختار العملة
  L-->>F: آخر سعر لهذه العملة (يبدأ به الحقل، ويمكن تغييره)
  O->>F: المبلغ بالعملة
  F->>D: الأصلي × السعر
  D-->>F: المكافئ بالدينار (يُعرض، لا يُكتب)
  F->>DB: create_expense(..., الأصلي، العملة، السعر) بعد إعادة الحساب على الخادم
  DB->>DB: قيد: amount_lyd = round(الأصلي × السعر، 3)، وأربع عملات، والسعر مع العملة
```

- **السعر لكل مصروف:** يُحفظ مع المصروف، فإضافة سعر أحدث إلى السجل لا تغيّر مصروفًا سُجّل من قبل؛ وتعديل سعر المصروف نفسه يعيد حساب مكافئه.
- **الحدود:** أربع عملات فقط (الدولار، اليورو، الليرة التركية، اليوان)؛ العملة في المصروفات فقط، لا في الالتزامات ولا في سجل أسعار المواد؛
  ولا تحويل للميزانية أو تقرير بعملة أخرى.

---

## 18. الأولوية 1، ميزة 3.16 (الجزء المالي): الشريحة 1، توزيع الميزانية على المراحل وتنبيه الانحراف (20 نوفمبر 2026)

القاعدة هنا (FR-FIN-11، القرار D5): **تنبيه، لا منع** (القرار D2). مخصص لكل مرحلة يدخله المالك (S15.2)، فإذا زاد مصروف المرحلة على
مخصصها × 1.10 ظهر «تجاوز المخصص بأكثر من 10%» في S15.2، وعدد هذه المراحل في S15.1.

```mermaid
flowchart TD
  A["مخصص كل مرحلة (budget_categories، ترحيل 0021)"] --> P[budgetPlan في نطاق المالية]
  E["المصروفات مجموعة حسب المرحلة (sumByPhase)"] --> P
  T["الميزانية − بند الطوارئ = المتاح للمراحل"] --> P
  P --> R{"المصروف > المخصص × (1 + 10%)؟"}
  R -- نعم --> W["«تجاوز المخصص بأكثر من 10%» (S15.2) وعددها (S15.1)"]
  R -- لا --> N[النسبة المستخدمة فقط]
  P --> O{"مجموع المخصصات > المتاح للمراحل؟"}
  O -- نعم --> OW[تنبيه، ويُحفظ التوزيع كما هو]
```

- **حين يُحسب التنبيه** (قرار المالك): عند فتح شاشات الميزانية، فلا يبطئ تسجيل المصروف (شرط FR-FIN-11). الإشعار بالبريد أو داخل التطبيق
  ينتظر عامل الأحداث (3.21).
- **صفّان إضافيان على تصميم S15.2** حتى تطابق المجاميع: «مصروفات بلا مرحلة»، و«المصروف قبل التطبيق» (لا تدّعيه أي مرحلة).
- **الحدود:** مخصص بالمراحل فقط (لا بنود داخل المرحلة)؛ العقود (S17) بُنيت لاحقًا (القسمان 28 و29). استهلاك بند الطوارئ بالأعمال الإضافية في القسم 19.

---

## 19. الأولوية 1، ميزة 3.16 (الجزء المالي): الشريحة 2، الأعمال الإضافية والتغييرات (20 نوفمبر 2026)

القاعدة هنا (FR-FIN-10، وقرار المالك 20 نوفمبر): **المعتمد يُخصم من الطوارئ أولًا**، وما زاد عليها يرفع التكلفة المتوقعة فوق الميزانية؛
**المرفوض لا يؤثر**، و**المقترح يُعرض منفصلًا ولا يُحسب**. ولا عقد الآن (العقود أولوية 2)؛ يمكن ربط العمل بعقد لاحقًا.

```mermaid
stateDiagram-v2
  [*] --> مقترحة: إضافة
  [*] --> معتمدة: إضافة معتمدة مباشرة
  مقترحة --> معتمدة: «اعتماد» بعد تأكيد
  مقترحة --> مرفوضة: «رفض» بعد تأكيد
  معتمدة --> [*]: حذف (يبقى في سجل التدقيق)
  مرفوضة --> [*]: حذف
  مقترحة --> [*]: حذف
```

- **الأثر (contingencyUse):** متبقي الطوارئ = الطوارئ − المعتمد (لا يقل عن صفر)؛ وما زاد = المعتمد − الطوارئ؛ والتكلفة المتوقعة = الميزانية + ما زاد.
  إذا بلغ المعتمد الطوارئ أو زاد ظهر «استُهلك بند الطوارئ» في S15.1 (الجزء الثاني من FR-FIN-11)، وصف «احتياطي المشروع» في S15.2 يذكر المستخدم والمتبقي.
- **كل تغيير مسجّل:** الاعتماد والرفض تعديلان يكتبهما trigger التدقيق بالقيم قبل وبعد (0022).
- **الحدود:** العقد اختياري هنا، والربط به في القسم 31 (العقود بُنيت في القسمين 28 و29)؛ لا تصميم لهذه الشاشات؛ المعتمد لا يُسجَّل مصروفًا تلقائيًا (يُسجَّل الدفع مصروفًا حين يحدث، فلا عدّ مزدوج).

---

## 20. الأولوية 1، ميزة 3.3: الشريحة 1، حاسبات الكميات (20 نوفمبر 2026)

القاعدة هنا (master 3.3، FR-MAT-04، FR-MAT-05، وقرار المالك 20 نوفمبر): **معادلات برمجية محددة**، لا ذكاء اصطناعي، ولا رقم هندسي
مكتوب في الكود. معامل وزن الحديد **بيانات** في `calc_coefficients` (ترحيل 0023) بحالة `unreviewed` حتى يعتمده مهندس باسمه وتاريخه.
والحاسبات **لا تحفظ شيئًا**: النموذج يُرسل بـGET فتبقى المدخلات في العنوان، و«تعديل المدخلات» يعيدها.

```mermaid
sequenceDiagram
  actor O as المالك
  participant P as صفحة /materials/rebar
  participant A as materials/application
  participant D as materials/domain
  participant DB as calc_coefficients (RLS: قراءة فقط)
  O->>P: القطر والطول والعدد (من جدول تفريد المهندس)، وهدر وسعر اختياريان
  P->>A: getRebarCalculator(المدخلات)
  A->>DB: المعامل وحالته
  DB-->>A: 162، unreviewed
  A->>D: calculateRebar
  alt مدخلات خاطئة
    D-->>P: أخطاء الحقول (تبقى المدخلات)
  else لا معامل في القاعدة
    D-->>P: تنبيه بدل رقم
  else
    D-->>P: وزن السيخ، والأطوال، والوزن (مع الهدر)، والطن، والتكلفة
    P-->>O: S22.2 مع «المعامل غير مراجَع من مهندس بعد»
  end
```

- **الحديد (FR-MAT-04):** الوزن لكل متر = القطر² ÷ المعامل. الحساب دقيق (Decimal) والعرض مقرّب: وزن السيخ لخانتين، والإجمالي لأقرب كيلوغرام
  («قيمة تقريبية» كما في التصميم)، والطن والتكلفة من الوزن الدقيق. الهدر وسعر الطن **يدخلهما المالك**؛ النظام لا يقترح نسبة هدر.
- **الهندسية (FR-MAT-05):** حجم الخرسانة (ط × ع × س)، ومساحة التشطيب (ط × ع)، وعدد البلاط (المساحة ÷ مساحة البلاطة، مقرّبًا لأعلى). هندسة فقط
  «دون إضافات».
- **الحدود:** قطر واحد في كل حساب (جدول التفريد متعدد الأقطار تعميق لاحق)؛ لا حفظ؛ الطوب والأسمنت والرمل والدهان تنتظر نسب المهندس؛
  جدول الكميات وتسجيل الشراء (S20.1 «بنود المواد»، S21) في الشريحة 2 (القسم 21).

---

## 21. الأولوية 1، ميزة 3.3: الشريحة 2، جدول الكميات والشراء (20 نوفمبر 2026)

القاعدة هنا (FR-MAT-01..03، FR-FIN-03، وقرار المالك 20 نوفمبر): **الشراء مصروف واحد**. المواد لا تعرف جدول المصروفات، والمالية لا تعرف
جدول المشتريات (المعمارية §4.3): المواد تكتب الشراء وحدث `purchase.recorded` في معاملة واحدة، و**طبقة التطبيق تسلّم الحدث للمالية فورًا**
لأن عامل الأحداث (3.21) لم يُبنَ ويحتاج مفتاح الخدمة. معالج المالية يجعل `client_op_id` للمصروف هو رقم الشراء، فتكرار المعالجة لا يضاعفه.

```mermaid
sequenceDiagram
  actor O as المالك
  participant A as إجراء التطبيق (src/app)
  participant M as materials
  participant DB as قاعدة البيانات
  participant F as finance
  O->>A: الكمية والسعر والمورد والتاريخ (S21.1)
  A->>M: recordPurchase
  M->>M: التحقق، وهل يتجاوز المسموح؟
  alt يتجاوز ولم يؤكد المالك
    M-->>O: تنبيه بالأرقام وخانة تأكيد (لا شيء يُحفظ)
  else
    M->>DB: record_purchase: الشراء + purchase.recorded (معاملة واحدة) + تسجيل التأكيد إن وُجد
    DB-->>M: رقم الشراء
    A->>F: handlePurchaseRecorded(الحدث)
    F->>DB: create_expense بمفتاح = رقم الشراء
    alt نجح
      A->>M: linkExpense (المرجع يُكتب مرة واحدة)
      A-->>O: «حُفظ الشراء وسُجّل مصروفه»
    else فشل
      A-->>O: «حُفظ الشراء، وتعذّر تسجيل مصروفه» + زر «تسجيل المصروف» (آمن للتكرار)
    end
  end
```

- **البند (FR-MAT-01):** المادة والوحدة والكمية والمرحلة والمصدر واسم المراجع ونسبة الهدر. النسبة **من المهندس**؛ فارغة = صفر، والنظام لا يقترح نسبة
  (القرار D10 مفتوح). لا تكرار لـ(مادة، وحدة، مرحلة) حتى بلا مرحلة. البند الذي عليه مشتريات لا يُحذف.
- **التقدم (FR-MAT-02، 03):** المسموح = المخطط × (1 + الهدر)، والمتبقي للشراء = المخطط − المشترى (لا يقل عن صفر)، والتجاوز = المشترى − المسموح.
- **الحدود:** لا تعديل للبند ولا حذف للشراء بعد؛ لا «المتبقي بالموقع» في شاشة البند (الجرد بُني في شاشته، §38)؛ لا رسم لتكلفة المواد؛ الحدث لا يُعلَّم «معالَجًا»
  لأن صندوق الأحداث مغلق دون مفتاح الخدمة، وعند بناء العامل يتخطى كل شراء له مرجع مصروف.

---

## 22. الأولوية 2، ميزة 3.12: الشريحة 1، نقاط التفتيش قبل الصب (20 نوفمبر 2026)

القاعدة هنا (FR-QLT-01، FR-QLT-02، FR-SYS-05، وقرار المالك 20 نوفمبر): **النظام يوثّق ولا يعتمد**. بنود القائمة محتوى هندسي، فهي **بيانات**
في `checklist_templates` بحالة `unreviewed` حتى يعتمدها مهندس (القرار D4 مفتوح). البند السليم يُسمّى «سليم» لا «معتمد»، وكل شاشة تقول
«يوثّق النظام الفحص ولا يحل محل المهندس المسؤول». والمشكلة لا تمنع اكتمال القائمة: تُسجَّل وتُعرض (القرار D2).

```mermaid
stateDiagram-v2
  [*] --> مفتوحة: create_checklist (نسخة من القالب، بحالة مراجعته)
  مفتوحة --> مفتوحة: نتيجة بند (سليم، توجد ملاحظة، لا ينطبق)
  مفتوحة --> مكتملة: آخر بند بلا نتيجة يُفحص\nحدث checklist.completed
  مكتملة --> مكتملة: تعديل نتيجة أو ملاحظة (يُسجَّل في التدقيق)
```

- **من أين تأتي القائمة:** `create_checklist` تنسخ بنود القالب في معاملة واحدة. القائمة أو البند المضاف بغيرها يُرفض (علم داخل المعاملة)، فكل قائمة نسخة
  حقيقية من قالب، وتحفظ حالة مراجعته وقت النسخ.
- **من يغيّر الحالة:** لا يكتب العميل حالة القائمة؛ trigger البنود يكملها حين يأخذ آخر بند نتيجة، ويصدر `checklist.completed` في المعاملة نفسها.
  ومن فحص ومتى يكتبهما الخادم. والنتيجة لا تُمحى بعد تسجيلها.
- **لا دوال `SECURITY DEFINER` في `public`** (قاعدة 0004 و0006): كل شيء بصلاحيات المستخدم تحت RLS، والحماية بالـtriggers.
- **الحدود:** صورة البند وقاعدة «الصورة الإلزامية» في الشريحة 2 (القسم 23)؛ لا حذف للقائمة (مغلق للمستخدمين)؛ «تسجيل عيب مرتبط» ينتظر سجل العيوب (3.17)؛
  قالب واحد (قبل الصب)، وقبل التغطية تُضاف قوالبه حين يكتبها المهندس.

---

## 23. الأولوية 2، ميزة 3.12: الشريحة 2، صورة بند الفحص (20 نوفمبر 2026)

القاعدة هنا (FR-QLT-01): «بند إلزامي الصورة لا يُعلَّم سليمًا دون صورة». **أي البنود تشترط صورة بيانات في القالب، لا كود.** واشتراطها لبند «فحص التسليح»
**قرار المالك** في 20 نوفمبر (عُرض عليه أن ينتظر المهندس، فاختار التحديد الآن)؛ ولذلك يبقى القالب `unreviewed` ويذكر مصدره أن الاشتراط قرار المالك لا اعتماد هندسي.
والقاعدة تمسّ «سليم» وحده: «توجد ملاحظة» و«لا ينطبق» تُسجَّل دون صورة (القرار D2: النظام لا يمنع تسجيل مشكلة).

```mermaid
sequenceDiagram
  actor O as المالك
  participant P as صفحة البند (المتصفح)
  participant S as الخادم (recordCheck)
  participant B as التخزين الخاص
  participant DB as قاعدة البيانات
  O->>P: النتيجة وصورة (تُضغط عند الاختيار)
  P->>P: «سليم» لبند يشترط صورة ولا صورة؟ رفض هنا، وتبقى الإجابات
  P->>S: طلب رمز رفع لمرة واحدة
  S-->>P: مسار جديد في مجلد checklists للمشروع + رمز
  P->>B: رفع الصورة بالرمز
  P->>S: الفحص + مسار الصورة
  S->>B: هل وصل الملف؟ JPEG وضمن الحجم؟
  S->>DB: تحديث البند (الحارس يتحقق من المجلد ومن القاعدة نفسها)
  alt نجح
    S->>B: حذف الصورة القديمة إن استُبدلت
  else فشل
    S->>B: حذف الصورة الجديدة (لا ملف بلا بند)
  end
```

- **صورة واحدة لكل بند** قابلة للاستبدال؛ الملف القديم يُحذف ويبقى مساره في سجل التدقيق. وتعرضها الصفحة برابط موقّع قصير العمر (NFR-SEC-03).
- **ثلاث طبقات للقاعدة:** الصفحة (قبل الرفع، فلا يُرفع شيء لفحص سيُرفض)، والخادم، وحارس قاعدة البيانات. والمسار يجب أن يكون في مجلد `checklists`
  لهذا المشروع، ولبند واحد فقط.
- **خلل وُجد وأُصلح:** React يمسح حقول النموذج بعد انتهاء دالة الإجراء، فرفضٌ في الصفحة كان يمسح النتيجة المختارة. صار التحقق والرفع في معالج
  الإرسال قبل الإجراء، واختبار الرحلة يتأكد أن الإجابة تبقى.

---

## 24. الأولوية 2، ميزة 3.15: بوابة الجاهزية قبل البدء (20 نوفمبر 2026)

القاعدة هنا (FR-PRJ-05، FR-PRJ-02، القرار D2، وقرار المالك 20 نوفمبر): **قائمة جاهزية واحدة للمشروع** (فحص التربة، المخططات المعتمدة، الترخيص، المهندس المشرف، عقد المقاول،
وفي مشروع إضافة طابق: التقييم الإنشائي للمبنى القائم)، من قالب `unreviewed` بالمحرك نفسه لقوائم الفحص (3.12)، وإجاباتها «متوفر / ناقص / لا ينطبق».
و**البوابة تنبّه ولا تمنع**: بدء مرحلة مع نقص يعرض الناقص ويطلب تأكيدًا صريحًا يُسجَّل.

```mermaid
sequenceDiagram
  actor O as المالك
  participant A as إجراء التطبيق (src/app)
  participant P as projects (L1)
  participant Q as quality (L2)
  participant DB as قاعدة البيانات
  O->>A: حالة المرحلة «قيد التنفيذ» (كانت «لم تبدأ»)
  A->>P: isPhaseStart؟
  A->>Q: getReadinessGapsAr (الناقص ولم يُراجَع)
  alt نقص ولم يؤكد
    A-->>O: قائمة الناقص + «أؤكد بدء المرحلة رغم النقص» (لا شيء يُحفظ)
  else نقص وأكّد
    A->>P: savePhaseSchedule(..., الناقص)
    P->>DB: update_phase_schedule + سجل التدقيق start_confirmed_with_gaps (معاملة واحدة)
  else لا نقص
    A->>P: savePhaseSchedule(..., null)
  end
```

- **لماذا في طبقة التطبيق:** `projects` (L1) لا يستورد `quality` (L2). فالتطبيق يحسب الناقص من `quality` ويمرّر لـ`projects` نص ما أُكّد، و`projects` لا يعرف ما الجاهزية.
- **قائمة واحدة للمشروع:** `create_readiness_checklist` تُنشئها أو تعيدها، وفهرس فريد يمنع الثانية؛ وقائمة الجاهزية بلا مرحلة، وقائمة ما قبل الصب لها مرحلة دائمًا.
- **التقييم الإنشائي** يُنسخ لمشروع إضافة طابق فقط (`only_for` في القالب)، ويبقى تنبيه FR-PRJ-02 في اللوحة كما هو.
- **الحدود:** تصميم S11.1 قائمة لكل مرحلة (استلام المرحلة السابقة، توفر المواد والتمويل) لم يُبنَ: بنوده ليست في المتطلبات. ولا «إرسال للمراجعة» ولا «اعتماد المهندس»:
  لا حسابات للمهندس (رابط مشاركة للقراءة بدلها، 3.11).

---

## 25. الأولوية 2، ميزة 3.14: نقاط التوقف الآمنة (20 نوفمبر 2026)

القاعدة هنا (FR-DEC-04، المرجع 3.14، تصميم S19.1، وقرار المالك 20 نوفمبر): **التطبيق لا يقرر سلامة التوقف**؛ يحدد المهندس نقطة التوقف (نص التصميم ظاهر على الشاشة).
لكل مرحلة **خطة توقف** واحدة بمحرك القوائم نفسه، من قالب `unreviewed`: بنود التصميم S19.1 وإجراءات الحماية الأربعة في المرجع (الحديد المكشوف، عزل الأسطح، التدعيم المؤقت،
تصريف المياه). وإجراءات الحماية **تأخذ تقدير المالك** لتكلفتها، ومجموعها يملأ «الحماية» في سيناريو التوقف (3.7).

```mermaid
flowchart LR
  T[قالب خطة التوقف<br/>غير مراجَع] -->|create_stop_plan| P[خطة توقف المرحلة<br/>واحدة لكل مرحلة]
  P --> M[إجراءات الحماية<br/>takes_cost]
  M -->|تقدير المالك cost_lyd| S[planProtectionCost<br/>المجموع دون «لا ينطبق»]
  S -->|المرحلة الحالية| F[«الحماية» في نموذج السيناريوهات<br/>تُملأ إن لم تُحفظ قيمة، وتبقى قابلة للتعديل]
```

- **إجابات البنود:** «جاهز / يحتاج عمل / لا ينطبق». والتكلفة صفر أو أكثر، على إجراءات الحماية وحدها (الحارس يرفضها على غيرها)، وتغييرها يُسجَّل في التدقيق.
- **المجموع** يحسبه نطاق `quality` (القاعدة R5)، ويركّب التطبيق الصلة: صفحة أرقام السيناريوهات تقرأ خطة المرحلة الحالية من `quality` وتمرّرها لنموذج `decisions`.
  لا رقم يُقترح: بلا تقدير لا يُملأ شيء (لا صفر لم يقدّره أحد).
- **الحدود:** «طلب مراجعة المهندس» في التصميم يحتاج حسابات المهندس (خارج النطاق)؛ التخزين وإعادة التشغيل ما زالا رقمين يكتبهما المالك في السيناريو؛ لا تسلسل للتوقف
  والاستئناف (يقرره المهندس).

---

## 26. الأولوية 2، ميزة 3.17: قائمة العيوب (20 نوفمبر 2026)

القاعدة هنا (FR-QLT-06، FR-QLT-07، القرار D2، وقرار المالك 20 نوفمبر): عيب بعنوان وموقع ومسؤول وأولوية وموعد معالجة وصورة **اختيارية** واحدة قابلة للاستبدال،
وحالاته «مفتوح / قيد المعالجة / مغلق» (ويُعاد فتحه). تواريخ الحالات **تضعها قاعدة البيانات**. والأولوية **توضيحية يحددها المهندس** (نص التصميم ظاهر). والعيوب المفتوحة
تظهر في اللوحة، و**إنهاء مرحلة فيها عيوب مفتوحة يُحذّر ويطلب تأكيدًا يُسجَّل** ولا يمنع.

```mermaid
stateDiagram-v2
  [*] --> مفتوح: تسجيل (من القائمة أو المرحلة أو بند فحص فيه مشكلة)
  مفتوح --> قيد_المعالجة: «بدء المعالجة» (started_at)
  مفتوح --> مغلق: «إغلاق العيب» بعد تأكيد (closed_at)
  قيد_المعالجة --> مغلق: «إغلاق العيب» بعد تأكيد
  مغلق --> مفتوح: «إعادة فتح العيب» (يُمسح closed_at)
```

- **التحذير عند إنهاء مرحلة:** في طبقة التطبيق، كبوابة الجاهزية: `quality` يحسب العيوب المفتوحة للمرحلة، و`projects` يتلقى نص ما أُكّد، وقاعدة البيانات تسجّل
  `close_confirmed_with_open_issues` في معاملة الإنهاء نفسها (`update_phase_schedule` بمعامل ثامن، 0029).
- **من بند الفحص:** بند سُجّل «توجد ملاحظة» يعرض «تسجيل عيب مرتبط»، فيُفتح النموذج بالمرحلة ونص البند وملاحظته والمسؤول، ويُحفظ ربط القائمة (`checklist_id`).
- **الحدود:** لا «طلب إعادة الفحص» ولا «اعتماد المهندس» للإغلاق (لا حسابات للمهندس؛ تظهر نصيحة بالإغلاق بعد مراجعته)؛ لا صور متعددة؛ لا ربط بقائمة تسليم المرحلة (3.23).

---

## 27. الأولوية 2، ميزة 3.13: سجل الخرسانة (20 نوفمبر 2026)

القاعدة هنا (FR-QLT-04، FR-QLT-05، وقرار المالك 20 نوفمبر): كل صبة بعنصرها وتاريخها ومورّدها وكميتها وعينات المكعبات ومرجع الخلطة ورقم إذن التوريد. ومدة المعالجة وموعد فك
الشدات **قرار المهندس**: **لا يحمل النظام أي عدد أيام**، بل ينسخ المالك تاريخَي المهندس لكل صبة، والنظام يذكّر بهما فقط.

```mermaid
flowchart LR
  E[تعليمات المهندس] -->|ينسخها المالك| P[الصبة: آخر يوم للمعالجة<br/>وموعد فك الشدات]
  P --> R{dueReminders<br/>اليوم ≥ الموعد − يومين؟}
  R -->|نعم ولم يُعلَّم| S[تذكير في السجل واللوحة<br/>«غدًا» أو «اليوم» أو «متأخر»]
  S -->|«تمّ» يختمه الخادم| D[لا تذكير<br/>ويمكن إلغاء «تمّ»]
  R -->|لا| N[لا شيء بعد]
```

- **اليومان** نافذة عرض لا قيمة هندسية. والتذكير المتأخر يبقى حتى «تمّ»، فلا يضيع موعد فات.
- **الحساب في النطاق** (R5): `pourTotals` لمجموع الكمية بدقة Decimal، و`dueReminders` للتذكيرات وترتيبها.
- **الحماية:** الصبة لا تكون بعد اليوم، والموعدان لا يسبقانها، و«تمّ» يختمه الخادم، ولا نقل لمشروع آخر، وكل تغيير وحذف مسجّل. والإرسال المكرر لا يسجّل صبتين (`client_op_id`).
- **الحدود:** لا تعديل للصبة بعد حفظها (الحذف وإعادة التسجيل)؛ الصور والمستندات في وثائق المرحلة (3.4) لا داخل الصبة؛ لا إشعار خارج التطبيق (ينتظر 3.21).

## 28. الأولوية 2، ميزة 3.16 (الجزء التعاقدي): العقود وجدول الدفعات، الشريحة 1 (21 نوفمبر 2026)

القاعدة هنا (FR-FIN-08، FR-FIN-09، FR-FIN-12، وقرارات المالك 21 نوفمبر): العقد بمقاوله وقيمته ونطاقه وبند النظافة، وجدوله دفعات؛ كل دفعة باسمها وقيمتها والمرحلة التي تستحق بعدها
والجزء المحتجز الذي يكتبه المالك (D9: لا نسبة مقترحة). الشريحة 2 تضيف الاستحقاق والسداد والمصروف.

```mermaid
flowchart LR
  C[عقد: المقاول والعنوان والقيمة<br/>والنطاق وبند النظافة] --> S[جدول الدفعات]
  S --> P[دفعة: الاسم والقيمة<br/>والمرحلة والمحتجز]
  P --> X{contractSummary<br/>مجموع الجدول > قيمة العقد؟}
  X -->|نعم| W[تنبيه ولا منع<br/>القرار D2]
  X -->|لا| R[المدفوع · المتبقي · غير المجدول]
  D[(وثيقة نوعها «عقد»)] -.->|مرجع ضعيف document_id<br/>يركّبه src/app| C
```

- **الحساب في النطاق** (R5): `validateContract` و`validatePayment` (المحتجز بين صفر وقيمة الدفعة)، و`contractSummary` للمدفوع والمتبقي وغير المجدول وتجاوز الجدول. الواجهة تعرض فقط.
- **نسخة العقد** وثيقة من وحدة الوثائق (L2)؛ لا يستوردها المال (R2)، فيربطها `src/app/contracts` ويتحقق من أنها من وثائق المشروع ونوعها «عقد».
- **الحماية:** القيمة والمبلغ موجبان، والعقد والمرحلة من المشروع نفسه، ولا نقل لمشروع أو عقد آخر، ولا تاريخ سداد مستقبلي، و`updated_at` من الخادم، وكل تغيير وحذف مسجّل. حذف العقد يحذف دفعاته ويبقى أثرها في التدقيق.
- **الحدود:** تعديل العقد والدفعة في القسم 31؛ تأكيد السداد والاستحقاق والمصروف في الشريحة 2 (القسم 29)؛ ربط الأعمال الإضافية بالعقود في القسم 31؛ لا رقم عقد ولا اعتماد مهندس داخل النظام.

## 29. الأولوية 2، ميزة 3.16 (الجزء التعاقدي): استحقاق الدفعة وسدادها، الشريحة 2 (21 نوفمبر 2026)

القاعدة هنا (FR-FIN-09 وقرارات المالك 21 نوفمبر): الدفعة المرتبطة بمرحلة **مستحقة** حين تكون المرحلة «منجزة» وعليها صورة واحدة على الأقل؛ وغير المرتبطة بمرحلة بلا شرط. السداد قبل الاستحقاق
**مسموح** مع تحذير وتأكيد صريح يُسجَّل (D2). يصنع السداد مصروفًا واحدًا بقيمة الدفعة ناقص المحتجز، ويصنع الإفراج عن المحتجز مصروفًا ثانيًا.

```mermaid
flowchart LR
  P[دفعة مجدولة] --> D{paymentDue<br/>المرحلة منجزة وعليها صورة؟}
  D -->|نعم أو غير مرتبطة| OK[تأكيد السداد]
  D -->|لا| W[يُذكر ما ينقص<br/>وخانة تأكيد]
  W -->|المالك يؤكد| OK
  OK --> E1[مصروف واحد: الدفعة − المحتجز<br/>مفتاحه معرّف الدفعة]
  E1 --> M[confirm_payment_paid<br/>وتسجيل التأكيد المبكر في التدقيق]
  M --> H{محتجز؟}
  H -->|نعم| R[الإفراج بتاريخ المالك<br/>تنبيه إن لم تنتهِ المراحل]
  R --> E2[مصروف ثانٍ: المحتجز<br/>مفتاحه release_op_id]
  H -->|لا| Z[انتهت]
  OK -.->|تراجع عن السداد| U[يحذف المصروف<br/>وتعود غير مدفوعة]
```

- **الحساب في النطاق** (R5): `paymentDue` للاستحقاق وما ينقص، و`decidePayment` و`decideRelease` للتواريخ والنوع والتأكيد، و`expenseFromPayment` و`expenseFromRelease` للمصروفين، و`paidAmount` للمدفوع الفعلي (لا يحسب المحتجز قبل الإفراج).
- **التركيب في `src/app`:** حالة المرحلة في `projects` والصور في `documents`، فتحسب `due.ts` حالة الاستحقاق وتمرّرها؛ والمال لا يستوردهما (R2).
- **ترتيب الكتابة:** المصروف أولًا (`create_expense` مفتاحه ثابت)، ثم تُعلَّم الدفعة؛ فإن فشلت الثانية فإعادة المحاولة تجد المصروف نفسه ولا تصنع آخر.
- **الحماية:** مبلغ الدفعة المدفوعة لا يتغير، ولا مصروف لدفعة غير مدفوعة، ولا إفراج إلا لدفعة مدفوعة ذات محتجز ولا قبل تاريخ دفعها، ومصروفا الدفعة من مشروعها، ولا تاريخ مستقبلي، وكل تغيير مسجّل.
- **الحدود:** تعديل الدفعة غير المدفوعة وربط الأعمال الإضافية بالعقود في القسم 31؛ لا اعتماد مهندس داخل النظام؛ حذف المصروف من قائمة المصروفات يترك الدفعة «مدفوعة» بلا مصروف.

## 30. تقرير المصروفات حسب المرحلة والنوع (FR-FIN-05، 21 نوفمبر 2026)

صفحة `/expenses/report` من رابط تحت قائمة المصروفات. لا شاشة لها في التصميم، فبُنيت من مكوّناته وتُراجَع مع الزميل. الفترة في العنوان (`?period=`) فتعمل بلا JavaScript.

```mermaid
flowchart LR
  U[المالك يختار الفترة] --> P[الصفحة: parseExpenseFilter<br/>فترة مجهولة = كل الفترات]
  P --> UC[getExpenseReport]
  UC --> R[(expenses في الفترة<br/>كلها أو خطأ)]
  UC -->|كل الفترات فقط| B[(budget_categories)]
  R --> D[expenseReport في النطاق]
  B --> D
  D --> S[المجموع والعدد<br/>حسب النوع<br/>صف لكل مرحلة + بلا مرحلة]
  D -->|كل الفترات| PL[المخصص والنسبة<br/>وتنبيه تجاوز 10% - phaseUse]
```

- **الحساب في النطاق** (R5): `expenseReport` يضع كل مصروف في صف واحد ونوع واحد، فالمجموع = مجموع الصفوف = مجموع الأنواع (معيار القبول، مختبَر). المرحلة غير المعروفة تذهب إلى «بلا مرحلة»، والمصروف بلا نوع إلى «غير محدد».
- **المخطط مقابل الفعلي:** مع «كل الفترات» فقط (قرار المالك)، بالدالة `phaseUse` نفسها التي تستعملها شاشة توزيع الميزانية S15.2، فالشاشتان تقولان الشيء نفسه.
- **الوحدات:** القراءة من جدولَي المالية (`expenses`، `budget_categories`) تحت RLS؛ أسماء المراحل وترتيبها من `projects` عبر الصفحة (القاعدة 4). لا ترحيل.
- **الحدود:** المصروف قبل التطبيق خارج التقرير (جملة تقول ذلك)؛ الفترة بتاريخين والطباعة وCSV في آخر هذا القسم؛ لا تفصيل حسب بنود جدول الكميات؛ أكثر من 1,000 مصروف في الفترة يوقف التقرير بدل أن يخطئ.

## 31. الأولوية 2، ميزة 3.16: تعميق العقود، تعديل العقد والدفعة وربط الأعمال الإضافية (21 نوفمبر 2026)

القاعدة هنا (قرارات المالك 21 نوفمبر): يُعدَّل **كل حقل** في العقد؛ وتُعدَّل **الدفعة غير المدفوعة فقط** (اسمها ومبلغها ومحتجزها ومرحلتها)، لأن ما دُفع حقيقة والحارس في القاعدة
(0032) يمنع تغيير مبلغه؛ ويُربط العمل الإضافي بعقد اختيارًا عند تسجيله أو من صفه، ويظهر في صفحة العقد **بلا أثر على أرقامه**: الأعمال المعتمدة تُحسب أصلًا في الميزانية من بند
الطوارئ (القسم 19)، فلا عدّ مزدوج. لا ترحيل جديد: القاعدة تسمح بالتحديث وفيها الحارس والتدقيق (0022 و0031 و0032).

```mermaid
flowchart LR
  C[عقد] -->|تعديل أي حقل| A[التدقيق يحفظ القيمة القديمة]
  A --> W{مجموع الجدول أكبر من القيمة الجديدة؟}
  W -->|نعم| T[تنبيه ولا منع - القرار D2]
  P{الدفعة مدفوعة؟} -->|لا| E[تعديل الاسم والمبلغ والمحتجز والمرحلة]
  P -->|نعم| R[مرفوض: تراجع عن السداد أولًا]
  X[عمل إضافي] -->|اختيار عقد أو زر الربط| L[change_orders.contract_id]
  L --> V[يظهر في صفحة العقد: معتمدة ومقترحة<br/>بلا أثر على قيمته أو المتبقي]
```

- **الحساب في النطاق** (R5): `contractExtras` لمجموع الأعمال المرتبطة (المعتمدة والمقترحة كلٌّ على حدة، والمرفوضة لا تظهر)؛ والتحقق نفسه الذي عند الإضافة (`validateContract` و`validatePayment`).
- **الحماية:** العقد من المشروع نفسه (حارس 0022)؛ ومبلغ الدفعة المدفوعة لا يتغير (حارس 0032)؛ وتحديث الدفعة في المخزن يشترط `paid_on is null` فلا تُعدَّل دفعة سُدّدت أثناء التعديل؛ وكل تعديل مسجّل بقيمته القديمة.
- **الحدود:** لا تعديل للعمل الإضافي نفسه (وصفه وقيمته) بل ربطه فقط؛ لتعديل دفعة مدفوعة يتراجع المالك عن سدادها ثم يعدّلها ثم يسدّدها من جديد؛ نسخة العقد تُختار من وثائق نوعها «عقد» كما عند الإضافة.

**تعميق التقرير (21 نوفمبر 2026، بلا ترحيل).** بقرارات المالك: **فترة بتاريخين** (من تاريخ إلى تاريخ، البداية والنهاية شاملتان) في التقرير **وفي تصفية قائمة المصروفات** معًا، فمجموع
التقرير يطابق القائمة لأي فترة؛ و**الطباعة** (طباعة المتصفح، ومنها حفظ PDF) و**ملف CSV** معًا؛ و«المخطط مقابل الفعلي» يظهر على الشاشة والمطبوع والملف لـ«كل الفترات» فقط.
- **النطاق:** المرشّح المشترك `ExpenseFilter` صار يحمل `from` و`to` و`periodError`؛ `periodRange('custom')` نصف مفتوح ينتهي **اليوم التالي** للنهاية، فالنهاية داخلة؛ و`nextDay` يعبر نهاية الشهر والسنة وشباط.
- **التواريخ الخاطئة** (ناقصة، أو غير تاريخ، أو النهاية قبل البداية): لا تُستعمل ولا يصمت عنها: تعود الفترة «كل الفترات» **مع سبب يظهر في الشاشة**، والملف يرفضها بـ400 فلا يُنتَج ملف يحمل كل الفترات خفيةً.
- **الملف:** `reportCsv` في النطاق (علامة UTF-8 لتفتحه إكسل بالعربية، والأموال بثلاث خانات نصًا لا عبر `number`، وأعمدة المخطط للتقرير الكامل فقط، وصف الإجمالي). أسماء المراحل التي يكتبها المالك قد تبدأ بـ`=` أو `+` أو `-` أو `@`
  فيُسبق النص بفاصلة عليا حتى لا تُنفَّذ صيغة. المسار `GET /expenses/report/export` لأعضاء مسجَّلين فقط، ويقرأ مشروع الجلسة نفسه.
- **الطباعة:** أنماط `@media print` تخفي الأزرار والنماذج والشريط السفلي، وتطبع بالأسود على الأبيض بإعادة تعريف الألوان نفسها، وتضيف سطر «الفترة · طُبع في».
- **الحدود:** الفاصل في CSV فاصلة (قد يحتاج إكسل بإعدادات إقليمية أخرى «نص إلى أعمدة»)؛ لا تصدير PDF من الخادم (يحفظه المتصفح)؛ الفترة المحددة بلا مقارنة بالمخصص لأن المخصص يغطي المشروع كله.

## 32. الأولوية 3، ميزة 3.11: رابط المشاركة للمهندس بالقراءة فقط (FR-ID-04، UC-28؛ 21 نوفمبر 2026)

القاعدة هنا (قرارات المالك 21 نوفمبر): **لا حساب للمهندس**. المالك ينشئ رابطًا يفتحه المهندس فيرى **ما اختاره المالك فقط**، للقراءة فقط، حتى ينتهي الرابط أو يُلغى. الأقسام: المراحل والتقدم،
وقوائم الفحص ونتائجها، والعيوب، وسجل الخرسانة؛ ولكل رابط اختيار أي منها، ومدة 7 أو 14 أو 30 يومًا (الافتراضي 7)، واسم يراه المالك وحده، وإلغاء فوري، وروابط متعددة. **لا مال أبدًا** (لا ميزانية
ولا مصروفات ولا عقود ولا أسعار)، ولا اسم المالك ولا هاتفه ولا هويته، **ولا الصور والوثائق** في هذه النسخة.

```mermaid
flowchart LR
  O[المالك: /share] -->|اسم + أقسام + مدة| K[الخادم يصنع رمزًا عشوائيًا 32 بايت<br/>ويحفظ بصمته sha-256 فقط]
  K --> U[الرابط يُعرض مرة واحدة للنسخ]
  U -->|يرسله المالك| E[المهندس: /share/الرمز بلا حساب]
  E -->|رأس x-share-token| D[(قاعدة البيانات)]
  D --> L{share_link: بصمة الرمز<br/>غير ملغى وغير منتهٍ؟}
  L -->|لا أو لا رمز| N[عروض فارغة<br/>وصفحة واحدة لكل رابط غير صالح]
  L -->|نعم| V[عروض share_*_v بأعمدة محددة<br/>وبالأقسام المختارة فقط]
  O -->|إلغاء| X[revoked: يتوقف فورًا ولا يعود]
```

- **لا مفتاح خدمة ولا جدول مفتوح للزائر.** الزائر هو الدور `anon`، ويُعرَف بالرمز في رأس الطلب فقط (يعرضه PostgREST إعدادًا اسمه `request.headers`). لا يقرأ إلا **سبعة عروض** (`share_info_v` و`share_phases_v` و`share_tasks_v`
  و`share_checklists_v` و`share_checklist_items_v` و`share_issues_v` و`share_pours_v`)، كل منها بأعمدة مختارة، ومشروط صفّه برمز الرابط وبالقسم في نطاقه، و`security_barrier` يمنع شروط الزائر من العمل قبل البوابة. قوائم الجاهزية وخطة التوقف
  **خارج** العروض (فيها تمويل وتكاليف). لا جدول أساسي يُمنح لـ`anon`.
- **الرمز لا يُخزَّن.** القاعدة تجزّئ الرمز الوارد (`sha256` داخل SQL) وتقارنه بالبصمة المخزنة، فلا يصل الرمز نفسه إلى القاعدة ولا إلى سجل التدقيق، ولا يظهر في قائمة المالك بعد إنشائه.
- **مكان القرار الوحيد:** دالة `private.share_link()` (SECURITY DEFINER في مخطط `private`، ليست نقطة API)؛ وأربع دوال صغيرة تجيب منها وتستدعيها العروض (يُفحص حق التنفيذ في الدالة التي يستدعيها العرض على **المستدعي**، فمُنح `anon` تنفيذ هذه الأربع فقط).
- **الحماية على الجدول:** `shared_reports` للمالك وحده (RLS)؛ الحارس يمنع تغيير المشروع والبصمة والنطاق والانتهاء والمنشئ ووقت الإنشاء، ووقت الإلغاء يختمه الخادم، والرابط الملغى لا يعود؛ والتدقيق يسجل الإنشاء والإلغاء والحذف **بلا البصمة**.
- **الصفحة العامة:** `noindex` و`no-referrer` وبلا تخزين مؤقت، وصفحة واحدة بالكلمات نفسها لكل رابط غير صالح (مجهول أو ملغى أو منتهٍ أو مكتوب خطأ) فلا تدل على السبب. لا أزرار ولا نماذج ولا شريط تنقل.
- **الحساب في النطاق:** التقدم العام ونسب المراحل من نطاق `projects`، وإجمالي الخرسانة من نطاق `quality`، يركّبهما `src/app/share/[token]` لأن `identity` لا يستورد وحدتين من المستوى نفسه أو أعلى (R2).
- **الحدود:** لا صور ولا وثائق (الزائر بلا حساب لا يصل إلى التخزين الخاص، وتحتاج سياسة تخزين جديدة لم تُجرَّب)؛ لا تعديل لنطاق الرابط أو مدته بعد إنشائه (يُلغى ويُنشأ غيره)؛ لا سجل لمن فتح الرابط (الكتابة من الزائر مغلقة)؛
  ما يكتبه المالك في الملاحظات وأسماء المسؤولين داخل الأقسام المشاركة يراه المهندس (تقول ذلك شاشة المالك)؛ لا حدّ لعدد الطلبات على الرمز، والأمان من عشوائية 256 بتًا؛ والرابط يصل بنص عادي إلى من يرسله إليه المالك (واتساب مثلًا)، وكل من يملكه يقرأ.

## 33. الأولوية 3، ميزة 3.2: مشاريع متعددة لكل مالك، «مشاريعي» والأرشفة (FR-ID-05، FR-ID-07؛ تصميم S08.1؛ 21 نوفمبر 2026)

عاد هذا بقرار المالك (D11، سجل التغييرات): لم يعد «مشروع واحد لكل مالك». يملك المالك حتى **خمسة مشاريع نشطة**، ويختار أحدها فيعمل
عليه كل الشاشات، ويؤرشف ما انتهى بدل حذفه. (أعضاء المشروع ودعوتهم شريحة لاحقة منفصلة من القرار نفسه.)

```mermaid
flowchart TD
  S[تسجيل الدخول] --> K{عدد المشاريع النشطة}
  K -->|صفر| W[معالج المشروع الأول]
  K -->|واحد| H[لوحة ذلك المشروع]
  K -->|أكثر من واحد ولا اختيار محفوظ| L[«مشاريعي» S08.1]
  L -->|فتح| C[كوكي rk_project: المشروع النشط]
  C --> H
  L -->|إضافة مشروع جديد| Q{أقل من خمسة نشطة؟}
  Q -->|نعم| W
  Q -->|لا| L
  L -->|أرشفة بتأكيد| A[(status = archived)]
  A -->|استعادة| R{أقل من خمسة نشطة؟}
  R -->|نعم| L
  R -->|لا| F[رفض برسالة: أرشف مشروعًا أولًا]
  O[تسجيل الخروج] -->|يمسح الكوكي| S
```

- **الكوكي تفضيل لا صلاحية.** `rk_project` (HttpOnly، SameSite=lax) يحمل معرّف المشروع فقط، وتتحقق منه `resolveMyProject` مقابل المشاريع
  التي يقرؤها المستخدم فعلًا (RLS)؛ معرّف ليس uuid أو لمشروع لا يقرؤه يُتجاهل. ويُمسح عند الخروج، فيبدأ كل دخول جديد من «مشاريعي»
  لمن عنده أكثر من مشروع.
- **الحد في قاعدة البيانات (ترحيل 0034).** حارس `private.projects_limit_guard` (security invoker) يمنع أن يصير مشروع نشطًا (جديد أو
  مستعاد) إن كان للمالك خمسة نشطة، بقفل استشاري لكل مالك حتى لا يعبر طلبان معًا. الرقم نفسه `MAX_ACTIVE_PROJECTS` في نطاق المشاريع
  (تعرضه الواجهة)؛ والمؤرشف لا يُحسب. خطأ الحد `54000` يتحول في الواجهة إلى رسالة عربية.
- **الأرشفة بدل الحذف (FR-ID-05):** تغيير `status` فقط، للمالك وحده (RLS)، ويُسجَّل في `audit_log` بـ`archived` و`restored` (اسم
  المشروع بلا غيره). المؤرشف لا يُفتح ولا يدخل التقرير الأسبوعي (العرض يقرأ النشطة منذ 0001). **حدّ معروف:** لا تمنع قاعدة البيانات
  الكتابة في مشروع مؤرشف عبر الواجهة المباشرة لأنه ملك المالك نفسه؛ التطبيق لا يفتحه فقط.
- `create_first_project` بقي اسمه (الترحيل لا يُعدَّل) وصار يُنشئ أي مشروع للمالك؛ فحص «لديك مشروع» انتقل إلى الحارس، وسبب
  `already_has_project` صار `too_many_projects`.

## 34. الأولوية 3، ميزة 3.11: أعضاء المشروع وأدوارهم وحجب المال (FR-ID-03، FR-ID-08؛ تصميم S03.1 وS03.2؛ قرار D11، 22 نوفمبر 2026)

الشريحة 2 من قرار D11: **طبقة قاعدة البيانات كاملة** مع شاشتي المالك. (تجربة العضو نفسه، أي ما يراه المهندس والمقاول في التطبيق من
شاشات ولوحة، هي الشريحة 3؛ إلى أن تُبنى لا يفتح العضو الذي بلا إذن المال المشروع.) يدعو المالك **حسابًا مسجَّلًا برقم هاتفه** بدور
**مهندس** أو **مقاول**، فيُضاف فورًا، بلا بريد ولا رسائل.

```mermaid
flowchart TD
  O[المالك: أعضاء المشروع] -->|رقم هاتف + دور + هل يرى المال| F[add_project_member]
  F --> L{private.member_user_id<br/>للمالك وحده، ولحسابات الهاتف فقط}
  L -->|لا حساب أو لست المالك| N[الجواب نفسه: لا يوجد حساب بهذا الرقم]
  L -->|حساب| G{الحارس: لا المالك نفسه ولا مكرر<br/>وأقل من عشرة أعضاء}
  G -->|رُفض| R[رسالة عربية]
  G -->|مقبول| M[(project_members: role + can_see_money)]
  M --> A[تدقيق: member_added بلا هاتف ولا اسم]
  M --> Q{سياسات RLS}
  Q -->|قراءة غير المال| T[الفحص والعيوب والخرسانة والصور والوثائق والمهام والمراحل]
  Q -->|قراءة المال| Y{can_read_money: المالك أو من سمح له}
  Q -->|كتابة| W{can_write_area: المنطقة × الدور}
```

**جدول الصلاحيات** (القاعدة هي الحَكَم: `private.can_write_area` و`private.can_read_money`؛ و`identity/domain/member-role.ts` مرآة له تُختبر):

| | المالك | مهندس | مقاول |
|---|---|---|---|
| قراءة المراحل والمهام والفحص (الفني) والعيوب والخرسانة والصور والوثائق والكميات | نعم | نعم | نعم |
| قراءة المال (مصروفات، عقود، دفعات، أعمال إضافية، ميزانية وصف المشروع، أسعار، دخل متوقع، التزامات، مشتريات، سيناريوهات، سجل التدقيق، قائمتا الجاهزية وخطة التوقف، صور الإيصالات) | نعم | فقط إن سمح المالك | فقط إن سمح المالك |
| كتابة قوائم الفحص (غير الجاهزية والتوقف) وبنودها | نعم | نعم | لا |
| كتابة العيوب والمهام والصور | نعم | نعم | نعم |
| كتابة الخرسانة والوثائق | نعم | نعم | لا |
| كتابة المال والمراحل (حالة وتواريخ) والكميات والمشروع نفسه وقائمتي الجاهزية والتوقف | نعم | لا | لا |
| إدارة الأعضاء | نعم | لا | لا |

- **المال يُحجب في قاعدة البيانات لا في الواجهة.** سياسات القراءة للجداول المالية (11 جدولًا) وصف المشروع (فيه الميزانية) وسجل التدقيق
  وقائمتي الجاهزية والتوقف وملفات الإيصالات في التخزين صارت `private.can_read_money`: المالك، أو عضو `can_see_money` (والقديمان
  `editor` و`viewer` يرون كما كانا). السماح بقراءة المال **لا يمنح كتابته** أبدًا. العضو بلا مال يقرأ المشروع من عرض `project_header_v`
  (الاسم والمدينة والنوع والحالة ودوره وعلم المال، بلا ميزانية).
- **التخزين:** المجلد في المسار يحدد المنطقة (`private.area_of_path`): `photos` و`documents` و`checklists` و`issues` بحسب المنطقة، و`receipts`
  وكل ما سواها مال. السياسات الثلاث على `storage.objects` تستدعي `can_read_file` و`can_write_file`.
- **التدقيق لا يتوقف عند العضو:** `log_audit` و`emit_event` صارا يقبلان أي **كاتب** (المالك، `editor`، مهندس، مقاول)؛ وكشفت الاختبارات خطأً
  قديمًا: مُشغِّل التدقيق العام `cashflow_audit` كان يسأل «هل المشروع موجود؟» بصلاحيات المستدعي، وعضو بلا مال لا يقرأ صف المشروع فكان
  يُتخطّى تدقيقه **بصمت**. صار يسأل `private.project_exists` (SECURITY DEFINER).
- **الحارس والتدقيق في `project_members`:** المدعو ليس المالك، و`invited_by` هو المستدعي، وأقصى عشرة، ولا يتغير إلا الدور وعلم المال؛
  وتُدقَّق الإضافة والتعديل (ما كان وما صار) والإزالة بمعرّف المستخدم والدور والعلم فقط. ولا يُدقَّق إلا فعل المالك (فعل نص برمجي لا يُسجَّل).
- **الخصوصية:** `project_members_v` للمالك وحده، وبها الاسم من `profiles` بلا رقم هوية؛ ولا يُعرض هاتف العضو في أي شاشة. البحث بالهاتف
  يجيب المالك وحده، والجواب نفسه لـ«لا حساب» و«ليس حساب هاتف» و«لست المالك». (يعرف مالك المشروع إن كان رقم ما مسجَّلًا: مقبول.)
- **حدود معروفة:** المقاول يحدّث **كل** مهام المشروع وعيوبه لا المسندة إليه وحدها (لا عمود إسناد لمستخدم في الجدولين، `responsible` نص)؛
  والوثائق التي يرفعها المالك قد تحوي عقودًا (مسؤوليته أن لا يرفع ما لا يريد أن يراه المهندس). لا مغادرة ذاتية للعضو بعد.

## 35. الأولوية 3، ميزة 3.11: تجربة العضو في التطبيق ومغادرة المشروع (FR-ID-03، FR-ID-08، FR-ID-09؛ قرار D11، 22 نوفمبر 2026)

الشريحة 3 والأخيرة من قرار D11: ما يراه المهندس والمقاول **داخل التطبيق**. قاعدة البيانات (القسم 34) هي الحَكَم دائمًا؛ هذه الشريحة تجعل
الشاشات تقول الحقيقة بدل أن تعرض صفحة فارغة أو رفضًا غامضًا.

```mermaid
flowchart TD
  S[العضو يسجّل الدخول] --> R{getMyProject: الكوكي أو مشروعه الوحيد}
  R --> H[project_header_v: دوره وعلم المال]
  H --> M{يرى المال؟}
  M -->|لا| D1[لوحة فنية: التقدم، الخطوة التالية، المراحل، العيوب، الخرسانة، الكميات<br/>بلا مبلغ ولا تبويب المصروفات]
  M -->|نعم قراءة فقط| D2[لوحة المالك الكاملة<br/>بلا زر إضافة مصروف]
  D1 --> G{RequireAccess في layout كل مسار}
  D2 --> G
  G -->|شاشة مال بلا سماح| N1[هذه الشاشة ليست لك: فيها المال]
  G -->|تعديل المال أو المراحل أو الكميات| N2[للمالك وحده]
  G -->|شاشة منطقة لا يكتبها دوره| N3[ليس من صلاحيات دورك]
  G -->|مسموح| P[الشاشة]
  D2 --> W[عناصر data-write مخفية: إضافة وتعديل]
  P -->|مغادرة في «مشاريعي»| L[حذف صفه هو فقط + تدقيق member_left]
```

- **كيف يُقرأ المشروع للعضو:** `projectById` يقرأ عرض الرأس أولًا (الدور وعلم المال). من لا يرى المال لا يقرأ صف المشروع، فيُبنى `MyProject`
  له من الرأس والمراحل **وحقول المال فيه قيم فارغة** (`'0.000'`، `null`) وكل شاشة تعرضها مغلقة دونه؛ ومن يراه يقرأ الصف الكامل. و`access`
  (الدور، `isOwner`، `canSeeMoney`، `canWriteMoney`) جزء من `MyProject` يحسبه نطاق `projectAccess` النقي.
- **الحارس لكل مسار لا لكل صفحة:** `RequireAccess` في ملف `layout.tsx` لكل مجلد: **مال** (المصروفات، الميزانية، العقود، التدفق النقدي، الأسعار، أسعار
  الصرف، القرار، الجاهزية، التوقف)؛ **تعديل** (الإضافة والتعديل في شاشات المال، ودفعات العقد الجديدة والمعدَّلة، وبنود الكميات والشراء)؛
  **مالك** (الأعضاء، المشاركة، حالة المرحلة وتواريخها)؛ **منطقة** (وثيقة جديدة، صبة، قائمة فحص وبنودها، عيب، صورة) لمن يكتبها دوره.
  والحجب الحقيقي في قاعدة البيانات، فلا يعطي layout قديم أكثر مما تعطي.
- **عناصر `data-write`:** كل زر «إضافة» أو «تعديل» في شاشات المال والكميات يحمل `data-write`، وعلى الصفحة `data-readonly` لمن لا يكتب المال،
  وقاعدة CSS واحدة في `globals.css` تخفيه. فمن سمح له المالك بالمال يقرأ ولا يرى أزرار الكتابة.
- **تبويبات التنقل و«المزيد»:** بلا «المصروفات» لمن لا يرى المال؛ و«المزيد» بلا الميزانية والقرار والتدفق والأسعار والأسعار الصرف لمن لا يرى المال،
  وبلا «أعضاء المشروع» و«المشاركة» لغير المالك؛ وصفحة المرحلة بلا رابط تعديل التواريخ (الصف يُعرض دون رابط) وبلا «نقاط التوقف الآمنة».
- **مغادرة المشروع (FR-ID-09، ترحيل 0036):** زر «مغادرة» في «مشاريعي» لغير المالك، بتأكيد. سياسة `member_leaves` تتيح للعضو حذف **صفه هو** فقط،
  ومُشغِّل BEFORE DELETE يسجّل `member_left` (معرّف المستخدم والدور وعلم المال، بلا هاتف ولا اسم) والصف ما زال موجودًا والعضو ما زال «كاتبًا».
  والقارئ القديم (`viewer`) يغادر بلا تسجيل ولا خطأ. إزالة المالك للعضو تبقى `member_removed`. وإن كان المشروع المفتوح يُمسح الاختيار.
- **حدود معروفة:** صف المصروف في قائمة المصروفات يفتح شاشة تعديل هي للمالك فقط، فمن يضغطه من الأعضاء الذين يرون المال يرى «للمالك وحده»؛ وشاشة
  الجاهزية وشاشة التوقف تُعرضان لمن يرى المال كما هما (أزرار إنشاء القائمة فيهما ترفضها قاعدة البيانات)؛ والمقاول يرى أزرار إضافة المهام
  والعيوب ولو لمهام لم تُسنَد إليه.

## 36. الأولوية 3، ميزة 3.21: التقرير الأسبوعي بالبريد عبر n8n (FR-NTF-01..05، UC-27؛ 22 نوفمبر 2026)

قرارات المالك (22 نوفمبر): **n8n جاهز لدى الفريق**، والمستودع يحمل مخطط العمل ودليل الإعداد بلا أسرار؛ **نتيجة الإرسال تُسجَّل بدالة
واحدة ضيقة** (استثناء موثّق لـR7)؛ المحتوى **أساسي بلا حساب مالي معقد**؛ والإعداد **شاشة للمالك** («المزيد» → «التقرير الأسبوعي»).

```mermaid
flowchart TD
  O[المالك: /weekly-report] -->|تفعيل + بريد + يوم| S[(notification_settings)]
  T[n8n: كل يوم 09:00 و13:00 و17:00 بتوقيت ليبيا] --> V[weekly_report_v بدور reporting_reader]
  S --> V
  V -->|المستحق اليوم فقط ولم يُرسل اليوم| M[إرسال البريد: 3 محاولات]
  M -->|نجح| L1[reporting.log_weekly_report: sent]
  M -->|فشل| L2[reporting.log_weekly_report: failed + الخطأ]
  L1 --> G[(notification_log)]
  L2 --> G
  G -->|sent اليوم| X[يخرج من العرض حتى الأسبوع التالي]
  G -->|failed| V
  G --> O2[المالك يرى «آخر الرسائل»]
```

- **الأرقام في قاعدة البيانات لا في n8n.** العرض يعطي لكل مشروع مستحق: عدد مصروفات آخر سبعة أيام (اليوم وستة قبله) ومجموعها، والمراحل قيد الإغلاق،
  والمراحل التي تجاوزت تاريخ نهايتها المخطط ولم تنتهِ، والعيوب غير المغلقة، والمواد فوق المسموح (القاعدة نفسها لعرض `quantity_progress`)،
  وعروض الأسعار التي تنتهي خلال أسبوع، وهل يُذكَّر المالك بالإدخال (لا مصروف هذا الأسبوع). n8n يضعها في نص الرسالة فقط.
- **مستحق اليوم:** المشروع نشط، والتقرير مفعّل وله بريد، واليوم (بتوقيت طرابلس، `private.weekday_code`) هو يوم المالك، ولم يُسجَّل له
  `sent` اليوم. فالفاشل يبقى مستحقًا ويُعاد في الجولة التالية من اليوم نفسه، والمرسَل لا يتكرر (FR-NTF-05).
- **ما يملكه دور n8n:** قراءة العرض، وتنفيذ `private.today_tripoli` و`private.weekday_code` (الدوال التي يستدعيها العرض تُفحص صلاحيتها على
  المستدعي)، واستخدام مخطط `reporting` وحده لدالة التسجيل. لا جدول ولا دالة مساعدة أخرى (لا صلاحية على مخطط `private`).
- **خطأ قديم اكتُشف وأُصلح:** عرض 0007 كان يستخدم داخله العرضين `quantity_progress` و`expiring_quotes`، وهما security **invoker**، فيعملان
  بصلاحيات `reporting_reader` ويُرفضان على جداولهما **بمجرد وجود مشروع مستحق** (اختبار 0007 قرأ عرضًا فارغًا فقط). صار العرض يقرأ الجداول مباشرة.
- **الإعدادات في مكان واحد:** `notification_settings` (جدول وحدة الإشعارات) يحمل البريد والقيود (بريد بحروف صغيرة وبصيغة صحيحة، بريد عند
  التفعيل، يوم من السبعة، البريد قناة وحيدة)، للمالك وحده قراءة وكتابة؛ والعمودان القديمان في `projects` حُذفا. والسجل يقرؤه المالك وحده.
- **رابط الإدخال السريع في كل رسالة** (تعديل 22 نوفمبر بطلب المالك بعد أول رسالة حقيقية: كان يظهر فقط مع التذكير حين لا مصروف في الأسبوع).
- **حدود معروفة:** القناة البريد فقط (لا تيليجرام)؛ وتذكير FR-NTF-02 يصل ضمن التقرير الأسبوعي نفسه لا رسالة منفصلة؛ وتشغيل n8n واتصاله
  بالبريد وبقاعدة البيانات يُضبط مرة على خادم الفريق بحسب `n8n/README.md` ولم يُجرَّب من جلسة التطوير.

## 37. شاشة «الإعدادات» (S04.1) وتعديل العمل الإضافي (FR-FIN-10؛ 22 نوفمبر 2026)

- **الإعدادات (`/settings`):** صفوف التصميم كلها بقرار المالك. اللغة والعملة والمظهر تصف ما عليه التطبيق (العربية، د.ل، داكن) ولا تُغيَّر؛
  وإشعارات المهام والدفعات والمزامنة بوسم «قريبًا» لأنها غير مبنية؛ وصف «التقرير الأسبوعي» للمالك وحده يفتح شاشته ويقول مفعّل/متوقف؛ ثم
  تسجيل الخروج و«العودة». تفتح لكل مستخدم مسجّل (العضو يرى الصفوف بلا صف التقرير). صفحتا الشروط والخصوصية لم تُبنيا بقرار المالك.
- **تعديل العمل الإضافي (`/budget/extras/[id]/edit`):** النموذج نفسه بالقيم الحالية والحالات الثلاث. القاعدة في النطاق
  `extraEditNeedsConfirmation`: عمل **معتمد** تتغيّر قيمته (بمقارنة Decimal، فـ1000 و1000.000 واحدة) أو يخرج من «معتمد» يحتاج تأكيدًا، لأنه
  يغيّر ما يُخصم من بند الطوارئ وما يُتوقع للمشروع (D2: تنبيه وتأكيد بلا منع). بلا تأكيد لا يُحفظ شيء وتبقى الإجابات في النموذج. ومُشغِّل
  التدقيق (0022) يسجّل كل تعديل بالقيم السابقة واللاحقة. شاشة التعديل للمالك (والمحرر القديم) وحدهم (`RequireAccess need="write"`)، وأزرار
  الكتابة في القائمة مُعلَّمة `data-write` فلا تظهر لمن يقرأ المال فقط.


## 38. الأولوية 3، ميزة 3.23 (شريحة 1 من 2): جرد المتبقي (FR-MAT-07، UC-21؛ تصميم S25.1؛ 22 نوفمبر 2026)

- **السياق:** 3.23 كانت «مصمَّمة وموثقة» (قرار 18 نوفمبر). اكتملت الأولويات 0–2 تقريبًا، فطلب المالك بناءها على شريحتين: الجرد هنا، ثم
  قائمة التسليم وتحذير إنهاء المرحلة وسطر التقرير الأسبوعي. لا ربط بالدفعات ولا استلام مواد. كلها خلف المفتاح `handover`.
- **القواعد (قرارات المالك):** الجرد **في أي وقت** وكل جرد سجل بتاريخه، والأحدث هو المعتمد؛ وربطه بمرحلة اختياري (يبدأ بمرحلة البند).
  **يسجّله المالك والمهندس**؛ والمقاول يقرؤه فقط. الجرد لا يُعدَّل: يُحذف ويُعاد، والمالك يحذف أي جرد والمهندس جرده فقط، وكل حذف مُدقَّق.
- **الحساب (`materials/domain/stock-count.ts`):** المستهلك = المشترى − المتبقي (لا يقل عن صفر)، ويُقارن بالمسموح مع الهدر (الرقم نفسه في
  FR-MAT-03). فوق المسموح: تحذير لا يمنع (D2). متبقٍ أكثر من المشترى: تنبيه بخطأ في الجرد أو المشتريات. ما بقي فائض **يُقترح** ترحيله إلى
  المرحلة التالية دون نقل شيء. القراءة تقبل صفرًا والأرقام العربية وثلاث خانات عشرية.
- **المال:** المشتريات مال (0035)، فالمقارنة تظهر لمن يرى المال فقط، ولا تُقرأ المشتريات أصلًا لغيره كي لا يظهر رقم خاطئ.
- **قاعدة البيانات (0038):** المجال `stock` للمهندس في `private.can_write_area`؛ و`counted_by` وفهرس `client_op_id`؛ وحارس يثبّت البند والمرحلة
  في المشروع ويضع الوقت والعادّ من الخادم ويمنع التعديل؛ والدالة `record_stock_count` تحفظ الجرد وحدث `stock.counted` في معاملة واحدة.
  حدث `stock.over_allowance` المرسوم في §9 لم يُصدر بعد (المهندس لا يقرأ المشتريات، ولا مستهلك للحدث)؛ يحسبه عرض التقرير الأسبوعي في الشريحة 2.

```mermaid
flowchart TD
  A[المالك أو المهندس يفتح «جرد المتبقي» من «المواد»] --> B{المفتاح handover مفعّل؟}
  B -- لا --> X[لا رابط، والصفحة 404]
  B -- نعم --> C[يختار بندًا ويكتب المتبقي ومرحلة اختيارية]
  C --> D{القيمة صحيحة؟}
  D -- لا --> C
  D -- نعم --> E[record_stock_count: الجرد وحدث stock.counted في معاملة واحدة]
  E --> F{يرى المال؟}
  F -- لا --> G[المتبقي وتاريخه واقتراح ترحيل الفائض]
  F -- نعم --> H[المستهلك = المشترى − المتبقي مقابل المسموح]
  H --> I{فوق المسموح؟}
  I -- نعم --> J[تحذير لا يمنع]
  I -- لا --> G
  J --> G
```

- **الحدود:** لا قائمة تسليم ولا تحذير عند إنهاء المرحلة بعد (الشريحة 2)؛ ولا اسم العادّ في السجل (يظهر «أنت» لجردك فقط)؛ ولا عمل بلا اتصال
  (الجدول جاهز له بـ`client_op_id`).

## 39. الأولوية 3، ميزة 3.23 (شريحة 2 من 2): قائمة التسليم وتحذير إنهاء المرحلة (FR-PRJ-06، FR-NTF-01، UC-21؛ 22 نوفمبر 2026)

- **قائمة التسليم:** قالب واحد «تسليم المرحلة» من المرجع الرئيسي 3.23 (أ): إزالة المخلفات، وتنظيف الأرضيات والأسطح، وتجميع المواد المتبقية في
  مكان آمن، وحماية الأعمال المنجزة، وصور «بعد». البنود «غير مراجَعة» حتى يعتمدها مهندس باسمه، وبند الصور وحده يتطلب صورة لـ«تم». قائمة واحدة لكل
  مرحلة، تُنشأ من صف «قائمة التسليم» في صفحة المرحلة، وتُكمل بشاشة الفحص المعتادة (نتائج: تم، توجد ملاحظة، لا ينطبق). ينشئها ويكملها المالك والمهندس،
  والمقاول يقرأ.
- **إنهاء المرحلة (D2):** عند اختيار «مكتملة» يجمع التطبيق ما ينقص: من `quality` «قائمة التسليم لم تُنشأ» أو «لم تكتمل (x من y)» (الملاحظة لا تُعد نقصًا)،
  ومن `materials` «لم يُجرد: <المادة>» لكل بند مرتبط بالمرحلة لم يُجرد قط. يظهر تحذير واحد بالأسطر ومربع تأكيد، ومعه تحذير العيوب المفتوحة إن وُجد.
  بعد التأكيد تُحفظ المرحلة ونتيجة التسليم (`complete` أو `incomplete_confirmed` مع النقص) في معاملة واحدة، ويُدقَّق التأكيد. المفتاح `handover` مطفأ:
  لا فحص ولا تسجيل.
- **التقرير الأسبوعي:** سطران جديدان يحسبهما العرض: المراحل المنتهية في آخر سبعة أيام دون تسليم كامل، والبنود التي يتجاوز مستهلكها حسب آخر جرد
  المسموح مع الهدر. n8n يعرض فقط (R5).
- **انحراف عن §9:** لا يصدر `phase.closing_requested` ولا ينشئ حدثٌ القائمةَ تلقائيًا؛ ينشئها المالك أو المهندس من صفحة المرحلة، ويجمع التطبيق الوحدتين
  عند الإنهاء كما في بوابة الجاهزية (3.15) والعيوب (3.17).

```mermaid
flowchart TD
  A[المالك يختار «مكتملة» للمرحلة] --> B{المفتاح handover مفعّل؟}
  B -- لا --> S[حفظ المرحلة كما قبل، دون تسجيل تسليم]
  B -- نعم --> C[quality: قائمة التسليم؟ materials: بنود لم تُجرد؟]
  C --> D{نقص؟}
  D -- لا --> E[حفظ المرحلة + phase_closing_checks = complete]
  D -- نعم --> F[تحذير بالأسطر ومربع تأكيد]
  F --> G{أكّد المالك؟}
  G -- لا --> H[لا يُحفظ شيء وتبقى الإجابات]
  G -- نعم --> I[حفظ المرحلة + incomplete_confirmed مع النقص + تدقيق]
```

- **الحدود:** لا ربط بالدفعات ولا استلام مواد (قرار المالك)؛ ولا «مكان التخزين» في الجرد؛ ولا اعتماد مهندس لبنود القائمة بعد.

## 40. الأولوية 3، ميزة 3.20 (شريحة 1): مصروف سريع بلا اتصال وحالة المزامنة (FR-FIN-02، FR-SYS-01، NFR-REL-01؛ تصميم S33.1؛ 23 نوفمبر 2026)

- **الفكرة:** المالك في موقع بلا إشارة يفتح «مصروف سريع» من الجهاز، ويكتب المصروف، فيُحفظ على الجهاز بالقواعد نفسها التي يطبّقها
  الخادم، ثم يُرسل وحده عند عودة الاتصال. لا ترحيل: الجدول `expenses` يرفض تكرار `client_op_id` منذ 0008، والمصروف يحمل معرّفه من لحظة كتابته.
- **أين يعيش كل جزء:** القواعد في `finance/domain/offline-expense.ts` (نقية ومختبرة)؛ والإرسال على الخادم `sendQueuedExpense` (حالة الاستخدام نفسها
  `createExpense` تحت RLS)؛ ومخزن الجهاز IndexedDB في `platform`؛ ومحرك المزامنة وشاشة S33.1 في `finance/ui`؛ وعامل الخدمة `public/sw.js`
  يحفظ الصفحتين وملفات التطبيق فقط، ولا يحفظ ما يكتبه المالك.
- **الأمان والخصوصية:** كل مصروف معلق مربوط بالمستخدم والمشروع اللذين كُتب لهما، ولا يُرسل إلا بجلسة ذلك المستخدم، والخادم يتحقق من كل حقل
  ومن الصلاحية من جديد. الصفحات المحفوظة (فيها أسماء المراحل) تُمسح عند تسجيل الخروج أو دخول مستخدم آخر. المفتاح `offline` مطفأ: يُزال العامل
  وصفحاته.
- **الشريحة 2 (23 نوفمبر): صورة الفاتورة بلا اتصال.** تُحفظ الصورة المضغوطة على الجهاز مع المصروف (مخزن `receipts`)، وعند عودة الاتصال تُرفع أولًا
  إلى مجلد مشروع المصروف ثم يُرسل المصروف بمسارها؛ يُرسلان معًا دائمًا، وإن لم يتسع الجهاز للصورة يُحفظ المصروف دونها مع رسالة صريحة.
- **الحدود:** لا إضافة لصورة فاتورة إلى مصروف محفوظ (تعديل المصروف لا يدعمها)؛ ولا تعديل لمصروف معلق (المرفوض يُحذف ويُعاد إدخاله)؛ وتاريخ النموذج الافتراضي هو تاريخ آخر
  تحميل للصفحة مع اتصال؛ وتحت `next dev` لا تعمل الصفحة المحفوظة، فتُجرَّب على بناء إنتاج.

```mermaid
sequenceDiagram
  participant O as المالك
  participant F as نموذج المصروف
  participant Q as الجهاز (IndexedDB)
  participant S as المزامنة
  participant A as الخادم (sendQueuedExpense)
  participant DB as قاعدة البيانات
  O->>F: حفظ المصروف بلا اتصال
  F->>F: queueExpense (القواعد نفسها)
  F->>Q: حفظ مع client_op_id والمستخدم والمشروع
  F-->>O: «حُفظ على الجهاز»
  Note over S: عند عودة الاتصال أو فتح التطبيق
  S->>Q: toSend (هذا المستخدم، الأقدم أولًا)
  S->>A: إرسال مصروف واحد
  A->>DB: create_expense (RLS، client_op_id فريد)
  alt محفوظ أو مكرر
    A-->>S: stored
    S->>Q: حذفه من الجهاز
  else مرفوض
    A-->>S: refused مع السبب
    S->>Q: «مرفوض» حتى يحذفه المالك
  else لا اتصال
    A-->>S: unreachable
    S->>S: توقف ويعيد لاحقًا
  end
```

## 41. تقرير المشاركة S05.1 وS06.1 (FR-ID-04، UC-28؛ 23 نوفمبر 2026)

- **ما أضيف إلى رابط المشاركة (3.11):** قسم «المواد والكميات» (كميات بلا أسعار ولا موردين) وقسم «الملخص المالي» (مجاميع فقط، مطفأ افتراضيًا
  ويحتاج تأكيد المالك؛ تراجع عن قرار 21 نوفمبر)، وفترة شهر تحدد النشاط المعروض. الصور ما زالت خارج الرابط.
- **أين تُحسب الأرقام:** العروض تعطي أرقامًا خامًا فقط؛ والصفحة (`src/app/share/[token]`) تجمع المصروف بتعريف اللوحة (`totalSpent`) وتحسب
  النسبة (`spentShareOfBudget`) والمتبقي للتوريد (`itemProgress`)، ثم تعرضها `SharedReport` (القاعدة R5؛ identity لا تستورد finance ولا materials).
- **الأمان:** الزائر `anon` يقرأ العروض وحدها، وكل عرض مقيّد بقسمه وبرمز الرابط؛ عرض المال بلا عمود سعر أو مورد أو عنوان مصروف (مختبر)،
  والفترة لا تتغير بعد إنشاء الرابط، وتُسجَّل في التدقيق.

```mermaid
flowchart TD
  A[المالك: «مشاركة تقرير» S05.1] --> B[يختار الأقسام والفترة والمدة]
  B --> C{الملخص المالي مختار؟}
  C -- نعم --> D{أكّد المالك؟}
  D -- لا --> E[رفض مع بقاء الاختيارات]
  E --> B
  D -- نعم --> F[إنشاء الرابط: بصمة الرمز والأقسام والفترة]
  C -- لا --> F
  F --> G[الزائر بلا حساب يفتح الرابط S06.1]
  G --> H[عروض share_*_v: الحالة الآن + نشاط الفترة]
  H --> I[الصفحة تحسب المجاميع والنسب بالنطاقات وتعرضها]
```

## 42. الإدخال بالصوت للمصروف السريع «قل المصروف» (FR-FIN-13؛ 27 نوفمبر 2026)

- **الفكرة:** المالك يقول «اشتريت حديد بأربع آلاف وخمسمية من مورد الأمل اليوم»، فتُقترح قيم الحقول الفارغة: الاسم والمبلغ والنوع والمورد
  والتاريخ (والمرحلة إن ذُكرت باسمها). لا يُحفظ شيء حتى يضغط المالك «حفظ المصروف»، وما كتبه بيده لا يتغير.
- **الطبقات:** الكلام إلى نص في المتصفح (أو Whisper احتياطًا على الخادم)؛ ثم سلسلة نماذج مجانية على الخادم (المفاتيح متغيرات خادم، R8)؛ فإن لم
  يجب أحدها يقرأ الفاهم المحلي الجملة بقواعد؛ ثم يتحقق النطاق من كل قيمة (`checkVoiceProposal`) ويملأ ما لم يُلمس (`fillUntouched`).
- **لماذا هذا آمن:** الذكاء الاصطناعي يقترح ولا يكتب (R7)، ولا يحسب (R5: المبلغ بالدينار في العملة الأجنبية حاصل النظام)، والمرحلة لا تكون إلا من
  مراحل المشروع، والمال لا يُحفظ دون تأكيد إنسان.

```mermaid
flowchart TD
  A[المالك يضغط «قل المصروف» ويتكلم] --> B{المتصفح يفهم الكلام؟}
  B -- نعم --> C[نص الجملة]
  B -- لا --> W[تسجيل قصير ← Whisper على الخادم] --> C
  C --> M{نموذج من السلسلة يرد بـ JSON صالح؟}
  M -- نعم --> P[اقتراح من النموذج]
  M -- لا، كلها فشلت --> L[الفاهم المحلي بالقواعد] --> P
  P --> V[checkVoiceProposal: قواعد الحقول نفسها]
  V --> F[fillUntouched: الحقول التي لم يلمسها المالك فقط]
  F --> R[النموذج يُعاد بناؤه ويقول ما مُلئ وما لم يُفهم]
  R --> S[المالك يراجع ويضغط «حفظ المصروف»]
```

## 43. توقع الإكمال: الدولار وأسعار السوق والوكيل وبطاقة «هل يكفي المال؟» (FR-FIN-14، FR-MAT-11..14، FR-DEC-06..10؛ القراران D12 وD13؛ 3–5 ديسمبر 2026)

يصف هذا القسم ما بُني في الشرائح 1–4 من `docs/forecast_plan.md`، والترحيلات 0051–0054، وما جُرّب على التجربة حتى 5 ديسمبر.
القاعدة في هذا العمل كله: **الأرقام تُحسب في الدومين** (`decisions/domain/completion.ts`، `materials/domain/bulletin.ts`، `shared-kernel`).
**ولا يصير أي سعر سعرًا إلا باعتماد مراجع بشري.**

### 43.1 الفاعلون الجدد

| الفاعل | الوصف | الصلاحية |
|---|---|---|
| **مراجِع أسعار السوق** | المالكة وزميلتها (ق17)، يُضافان يدويًا من محرر SQL لا من التطبيق | يرى قائمة الاقتراحات، ويعتمد أو يصحح أو يرفض، ويضيف مادة إلى قائمة السوق (`private.is_market_reviewer`) |
| **مهمة الدولار الأسبوعية** | مسار Vercel Cron `/api/cron/market-rates`، كل خميس 20:00 UTC | دور `market_writer`: استدعاء `market.record_rate` فقط |
| **وكيل الأسعار الأسبوعي** | مسار Vercel Cron `/api/cron/market-prices`، كل خميس 21:00 UTC | الدور نفسه: `market.agent_materials` و`market.suggest_price` فقط؛ يقترح ولا يكتب سعرًا (استثناء R7، ق20) |
| **مصدر الدولار الخارجي** | Fulus (`fulus.ly`) بمفتاح في بيئة الخادم | لا يصل إلى قاعدة البيانات؛ بياناته لا تُحفظ في المستودع (شروطه 3.1(h)) |
| **صفحات النشرات المسموح بها** | حاليًا قائمة «أسعار اليوم» عند القماطي (طرابلس)، ونسخة hardware1000 من «البورصة الرسمية» (يحجبها Cloudflare عن Vercel) | تُقرأ بعد فحص `robots.txt`، بهوية معلنة، مرة في الأسبوع |

### 43.2 حالات الاستخدام

أبقينا أرقام حالات الاستخدام كما هي في `requirements_specification.md`: متطلبات الأسعار على UC-11، ومتطلبات القرار على UC-13.
فما بُني هنا مسارات جديدة داخلهما، لا حالات جديدة بأرقام جديدة.

| الحالة | المسار | الفاعل | المتطلبات |
|---|---|---|---|
| UC-11 | تسجيل سعر الدولار الأسبوعي (بلا إدخال بشري) | مهمة الدولار | FR-FIN-14 |
| UC-11 | اقتراح سعر مادة من نشرة (برابطها) أو من السوق مباشرة (بالمحل) | المراجِع | FR-MAT-12 |
| UC-11 | قراءة النشرات المسموح بها واقتراح آخر سعر لكل مادة | وكيل الأسعار | FR-MAT-13 |
| UC-11 | مراجعة الاقتراح: اعتماد، أو اعتماد بسعر مصحح، أو رفض | المراجِع | FR-MAT-14 |
| UC-09 | ربط بند جدول الكميات بمادة من قائمة السوق ورؤية سعرها | المالك | FR-MAT-11 |
| UC-13 | قراءة توقع الدولار بمداه | المالك | FR-DEC-06 |
| UC-13 | «هل يكفي المال لإكمال المشروع؟» مرحلة بعد مرحلة، بالألوان | المالك | FR-DEC-07، FR-DEC-08 |
| UC-13 | «ماذا لو» سعر دولار آخر | المالك | FR-DEC-10 |
| UC-13 | نقل التكلفة المتوقعة إلى «الأعمال المتبقية» في المقارنة | المالك | FR-DEC-09 |

```mermaid
flowchart LR
  O((المالك))
  R((مراجِع السوق))
  J((مهمة الدولار))
  A((وكيل الأسعار))
  F[[Fulus]]
  W[[صفحات النشرات]]

  subgraph الأسعار
    U11a[UC-11 تسجيل الدولار]
    U11b[UC-11 اقتراح سعر]
    U11c[UC-11 الوكيل يقترح]
    U11d[UC-11 مراجعة الاقتراح]
    U09[UC-09 ربط البند بمادة السوق]
  end
  subgraph القرار S18
    U13a[UC-13 توقع الدولار]
    U13b[UC-13 هل يكفي المال؟]
    U13c[UC-13 ماذا لو الدولار]
    U13d[UC-13 نقل إلى المقارنة]
  end

  J --> U11a --> F
  R --> U11b
  A --> U11c --> W
  R --> U11d
  O --> U09
  O --> U13a
  O --> U13b
  O --> U13c
  O --> U13d
  U11c -. يضيف إلى قائمة .-> U11d
  U11b -. يضيف إلى قائمة .-> U11d
  U11d -. السعر المعتمد .-> U13b
  U11a -. سجل الدولار .-> U13a
  U13a -. حالات الدولار .-> U13b
```

### 43.3 مخطط التسلسل: مهمة الدولار الأسبوعية (FR-FIN-14، ترحيل 0051)

```mermaid
sequenceDiagram
  autonumber
  participant C as Vercel Cron
  participant R as /api/cron/market-rates
  participant U as recordTodaysRate (finance)
  participant S as Fulus
  participant DB as قاعدة البيانات (market_writer)

  C->>R: GET + Authorization: Bearer CRON_SECRET
  alt السر غير مطابق
    R-->>C: 401
  else مطابق
    R->>U: تشغيل
    U->>DB: هل علم 'forecast' مفعّل؟
    alt مطفأ
      U-->>R: switched_off
    else مفعّل
      U->>S: سعر الدولار النقدي لليوم (بتوقيت طرابلس)
      alt لا قراءة لذلك اليوم
        U-->>R: no_data (لا يتغير شيء)
      else قراءة
        U->>U: marketDayFrom: آخر قراءة في اليوم، والأدنى والأعلى، وعدد القراءات
        U->>DB: market.record_rate(...)
        Note over DB: اليوم نفسه مرة ثانية يحدّث الصف ولا يضيف صفًا
        U-->>R: recorded
      end
    end
    R-->>C: 200 (أو 503 إن تعذر المصدر أو القاعدة)
  end
```

- **لماذا دور خاص لا مفتاح الخدمة (ق13):** `market_writer` بلا دخول (NOLOGIN)، ولا يملك إلا استدعاء دالة واحدة في مخطط `market`.
  ومخطط `market` لا تعرضه واجهة Supabase. والدخول الذي تستعمله المهمة (`rakeeza_market_job`) أُنشئ يدويًا، وكلمة مروره في بيئة Vercel فقط (R8).
- **التاريخ:** 224 أسبوعًا حُمّلت بالدالة نفسها من ملف خارج المستودع.
- **جُرّب على Vercel:** سُجّل سعر 5 ديسمبر 2026 بتشغيل يدوي.

### 43.4 مخطط التسلسل: الوكيل والمراجعة (FR-MAT-12..14، ترحيلا 0052 و0054)

```mermaid
sequenceDiagram
  autonumber
  participant C as Vercel Cron
  participant G as suggestMarketPrices (materials)
  participant P as bulletinPageSource
  participant W as صفحة النشرة
  participant B as القارئ النصي (domain/bulletin.ts)
  participant DB as قاعدة البيانات
  actor R as المراجِع
  participant T as trigger الاعتماد

  C->>G: GET /api/cron/market-prices + CRON_SECRET
  G->>DB: علم 'forecast'، ثم market.agent_materials() (أسماء قائمة السوق)
  loop كل صفحة مسموح بها
    G->>P: fetchPosts(الصفحة، اليوم)
    P->>W: GET /robots.txt
    alt لا جواب أو الصفحة ممنوعة
      P-->>G: null (صفحة فاشلة، يكمل الباقي)
    else مسموحة
      P->>W: GET الصفحة بهوية RakeezaPriceAgent
      alt 403 أو خطأ
        P-->>G: null
      else نوع posts
        P-->>G: منشورات بتواريخها
      else نوع price-list
        P-->>G: قائمة واحدة بتاريخ اليوم، سطر لكل صف «الاسم | الوحدة | السعر»
      end
      G->>B: readBulletins (آخر 8 أيام) ثم latestPerMaterial
      Note over B: يُقرأ السطر إذا طابقته مادة واحدة بكل كلماتها وأرقامها، وبقي رقم واحد هو السعر، ولم يقل «غير متوفر»
      loop كل قراءة
        G->>DB: market.suggest_price(المادة، السعر، اليوم، المدينة، الرابط، الملاحظة)
        Note over DB: مادة مجهولة أو اقتراح مكرر: false ولا يُضاف شيء
      end
    end
  end
  G-->>C: done (الصفحات المقروءة والفاشلة، القراءات، المضاف)

  R->>DB: يفتح /market-review (للمراجِعين فقط)
  alt اعتماد (بالسعر أو مصححًا)
    R->>DB: status = approved
    DB->>T: market_price_from_approval
    T->>DB: صف في market_material_prices بالرابط والتاريخ والمعتمِد
  else رفض
    R->>DB: status = rejected (لا سعر)
  end
```

- **الوكيل لا يكتب سعرًا أبدًا:** الكاتب الوحيد لجدول `market_material_prices` هو trigger الاعتماد. ومحتوى الاقتراح لا يتغير، والاقتراح المراجَع لا يُراجع ثانية
  (`market_suggestions_guard`).
- **لا نموذج لغوي:** القارئ مطابقة نصية تُشرح سطرًا سطرًا، ولا يخترع رقمًا. وعند الشك يترك السطر.
- **احترام المصادر (ق18):** يقرأ الوكيل الصفحة مرة في الأسبوع، بعد فحص `robots.txt`، وبهوية معلنة. ولا يتجاوز أي حجب.
  حجب Cloudflare لنسخة hardware1000 يُسجَّل صفحةً فاشلة، والوكيل يكمل بالصفحات الأخرى.
- **جُرّب على Vercel (5 ديسمبر):** أُضيفت 6 اقتراحات من القماطي إلى القائمة، بموادها ووحداتها الصحيحة.

### 43.5 مخطط التسلسل: بطاقة «هل يكفي المال لإكمال المشروع؟» (FR-DEC-06..10، S18)

```mermaid
sequenceDiagram
  autonumber
  actor O as المالك
  participant PG as صفحة /decision
  participant Q as getCompletion (decisions)
  participant FIN as finance
  participant MAT as materials
  participant D as completionForecast (الدومين)

  O->>PG: يفتح S18 (أو ?usd=سعر لـ«ماذا لو»)
  PG->>Q: المشروع، واليوم في ليبيا، وسعر «ماذا لو» إن وُجد
  par بصلاحيات المالك (RLS)
    Q->>FIN: السيولة والدخل والالتزامات المتوقعة
    Q->>FIN: دفعات العقود المتبقية (بالدينار)
    Q->>MAT: ما بقي للشراء في كل مرحلة وآخر سعر معروف له
    Q->>FIN: سجل الدولار
  end
  opt بلا «ماذا لو»
    Q->>Q: توقع الدولار (أدنى، متوقع، أعلى) ليوم كل مرحلة، محفوظ يومًا
  end
  Q->>D: كل ما سبق
  D->>D: سعر البند يوم شرائه = آخر سعر × max(1، دولار ذلك اليوم ÷ دولار يوم السعر)
  D->>D: مرحلة بعد مرحلة: المال المتاح في يومها مقابل كل ما يُدفع حتى نهايتها، في الحالات الثلاث
  D-->>PG: أخضر أو كهرماني أو أحمر، وأول مرحلة ينقص عندها المال، وعدد البنود المحسوبة
  PG-->>O: البطاقة، ونص الافتراض، ورابط «انقل التكلفة المتوقعة» إلى /decision/inputs?from=completion
```

- **السعر يرتفع مع الدولار ولا ينخفض معه:** هذا قرار المالك في 5 ديسمبر، بعد فحص الأسعار المجمّعة. والشاشة تقول إن المواد المحلية قد لا تتبع الدولار.
- **لا حكم بلا بيانات:** إن بقيت بنود للشراء وليس لأي منها سعر معروف، لا تقول البطاقة «يكفي».
- **النقل لا يحفظ شيئًا:** رابط النقل لا يحمل مبلغًا في عنوانه. المالك يرى الأرقام في نموذج المقارنة ويؤكدها بنفسه (FR-DEC-09).
- **جُرّب:** `completion.spec.ts` على التجربة (الأخضر، و«ماذا لو» بدولار أقل ثم بضعفه، والأحمر بنقص 2,500، والنقل).

### 43.6 تحديث ERD (الإصدار 2.3، الترحيلات 0051–0054)

جداول السوق **عامة**: ليس فيها `project_id`، كما في `kb_entries`، وهذا مسموح لجداول المرجع العامة بقرار 14 نوفمبر.
تقرؤها المستخدمون المسجّلون. ولا يكتب فيها أحد عبر الواجهة، إلا المراجِعون في قائمة الاقتراحات وقائمة المواد.
والرابط الوحيد بين بيانات المشروع والسوق هو `quantity_items.market_material_id`، وهو مفتاح أجنبي داخل وحدة `materials` نفسها.

```mermaid
erDiagram
  MARKET_RATES {
    uuid id PK
    text currency "USD EUR TRY CNY"
    text rate_type "parallel official"
    date observed_on
    numeric lyd_per_unit "12,4"
    numeric low
    numeric high
    int readings
    text source
    timestamptz fetched_at
  }
  MARKET_REVIEWERS {
    uuid user_id PK "auth.users"
    timestamptz added_at
  }
  MARKET_MATERIALS {
    uuid id PK
    text name "كما تكتبه النشرات"
    text unit "وحدة البيع في السوق"
    uuid created_by "null للقائمة المعتمدة"
  }
  MARKET_PRICE_SUGGESTIONS {
    uuid id PK
    uuid material_id FK
    numeric price_lyd "14,3"
    text city "من مناطق المعالج أو null"
    date observed_on
    text source_kind "web market"
    text source_url "للويب"
    text source_place "للسوق"
    text price_basis "at_supplier loaded delivered"
    text note
    uuid suggested_by "null = الوكيل"
    text status "pending approved rejected"
    numeric approved_price_lyd
    uuid reviewed_by
  }
  MARKET_MATERIAL_PRICES {
    uuid id PK
    uuid suggestion_id FK
    uuid material_id FK
    numeric price_lyd "14,3"
    text city
    date observed_on
    text source_kind
    text source_url
    uuid approved_by
  }
  QUANTITY_ITEMS {
    uuid id PK
    uuid project_id FK
    uuid market_material_id FK "اختياري"
  }

  MARKET_MATERIALS ||--o{ MARKET_PRICE_SUGGESTIONS : "يُقترح لها"
  MARKET_PRICE_SUGGESTIONS ||--o| MARKET_MATERIAL_PRICES : "اعتماده يصنع سعرًا"
  MARKET_MATERIALS ||--o{ MARKET_MATERIAL_PRICES : "أسعارها"
  MARKET_MATERIALS |o--o{ QUANTITY_ITEMS : "يختارها البند"
```

| الترحيل | ما أُضيف | لماذا |
|---|---|---|
| 0051 | `market_rates`، والدور `market_writer`، و`market.record_rate`، وعلم الميزة `forecast` | FR-FIN-14، FR-DEC-06 |
| 0052 | `market_reviewers` و`market_materials` و`market_price_suggestions` و`market_material_prices`، وtriggers الحماية والاعتماد، و`quantity_items.market_material_id` | FR-MAT-11، 12، 14 |
| 0053 | قائمة السوق بـ48 مادة بأسمائها ووحداتها الليبية؛ و`source_kind` و`source_place` و`price_basis` | FR-MAT-11، 12 |
| 0054 | `market.agent_materials` و`market.suggest_price` لدور `market_writer` | FR-MAT-13 |

**اختبارات RLS:** `rls_0051` إلى `rls_0054`. تثبت أن الزائر لا يقرأ شيئًا، وأن غير المراجِع لا يرى القائمة ولا يكتب سعرًا،
وأن `market_writer` لا يقرأ الأسعار ولا المشاريع، وأن الاعتماد وحده يصنع السعر.

### 43.7 مصفوفة التتبع لهذا القسم

| الميزة | حالة الاستخدام | الجداول | الوحدة |
|---|---|---|---|
| 3.18 الدولار (D12) | UC-11، UC-13 | market_rates | finance |
| 3.10 أسعار السوق ومراجعتها | UC-11 | market_materials، market_price_suggestions، market_material_prices، market_reviewers | materials |
| 3.10 الوكيل الأسبوعي | UC-11 | market_price_suggestions (عبر `market.suggest_price`) | materials |
| 3.9 ربط البند بالسوق | UC-09 | quantity_items.market_material_id | materials |
| 3.7 هل يكفي المال؟ (D13) | UC-13 | لا جدول جديد: يقرأ ما سبق | decisions (L3، يقرأ finance وmaterials) |

### 43.8 الحدود المعروفة

- **تاريخ أسعار المواد قصير.** الدولار له 224 أسبوعًا، أما المواد فلكل منها سعر واحد أو بضعة أسعار. لذلك تُحسب كلها بمعامل الدولار نفسه،
  ومعاملات كل مجموعة مواد مؤجلة حتى تتجمع الأسعار.
- **الوحدة لا تُقارن آليًا.** الوكيل لا يقارن وحدة سطر النشرة بوحدة السوق؛ الوحدة تظهر في الملاحظة ليراها المراجِع. والمقارنة الآلية تحتاج ترحيلًا.
- **لا تحويل بين الوحدات.** البند بوحدة غير وحدة السوق يظهر «لا مقارنة» ولا سعر له. التحويل ينتظر رأي المهندس (ق6).
- **مصدر واحد يعمل الآن،** وهو القماطي، وهو سعر تاجر واحد في طرابلس. والمصادر الأخرى إما تحجب الوكلاء، أو تنشر على فيسبوك فقط.

## 44. التقرير الأسبوعي يلحق بالتطبيق (FR-NTF-01، UC-27؛ 5 ديسمبر 2026)

بعد القسم 36 بُنيت ميزات لا يذكرها التقرير: المشاركة، والصبّات، والدولار، وأسعار السوق، وتوقع الإكمال. فأضاف ترحيل 0055 تسعة أعمدة في آخر
`weekly_report_v` (فالعرض يُستبدل في مكانه، والأعمدة القديمة وقاعدة «المستحق اليوم» كما هي). n8n يعرضها فقط (R5).

| العمود | المعنى | المصدر |
|---|---|---|
| `budget_total_lyd` | الميزانية الكلية | `projects.total_budget_lyd` |
| `spent_total_lyd` | المصروف حتى الآن = ما صُرف قبل التطبيق + كل المصروفات (دفعات العقود مصروفات أصلًا، 0032) | `projects`، `expenses` |
| `budget_remaining_lyd` | المتبقي (سالب إذا تجاوز الميزانية) | كما في اللوحة (`budgetSummary`) |
| `spent_pct` | نسبة المصروف بأعداد صحيحة مقرّبة للأسفل؛ فارغ لميزانية صفر | كما في `spentShareOfBudget` |
| `pours_count` | صبّات بتاريخ في هذا الأسبوع (عدد فقط، بلا قيم هندسية) | `concrete_pours` |
| `market_prices_new` | بنود جدول الكميات التي وصل مادتَها سعر سوق معتمد هذا الأسبوع | `quantity_items.market_material_id`، `market_material_prices` |
| `usd_rate_on`، `usd_rate_lyd` | آخر دولار سوق موازٍ سجّلته المهمة الأسبوعية ويومه | `market_rates` |
| `usd_rate_change_lyd` | تغيّره عن آخر قراءة قبله بسبعة أيام على الأقل؛ فارغ إن لم توجد | `market_rates` |

- **علم `forecast` (R6):** الأعمدة الأربعة الأخيرة فارغة إذا أُطفئ العلم، والرسالة لا تذكر أسطرها حينها. والميزانية لا تظهر إن كانت صفرًا.
- **رقم التوقع لا يُنسخ.** توقع الإكمال يحسبه `decisions/domain/completion.ts` بأسعار كل يوم من أيام المراحل؛ نسخه إلى SQL يجعل له تعريفين.
  فالرسالة تحمل رابط البطاقة `/decision` بدل الرقم.
- **الصلاحيات كما هي:** `reporting_reader` يقرأ هذا العرض وحده؛ لا جدول ولا دور جديد. اختبار `rls_0055` يبني مشروعًا مستحقًا ويتحقق من كل عمود،
  ومن تجاوز الميزانية، وميزانية الصفر، وغياب قراءة قبل أسبوع، وإطفاء العلم.
- **حدود معروفة:** التقرير ما زال للمالك وحده (إرساله للأعضاء مع إخفاء المال قرار نطاق لم يُتخذ)؛ والمبالغ تُعرض كما تعطيها قاعدة البيانات
  (ثلاث خانات عشرية للدينار وأربع للدولار) بلا تنسيق آلاف.

## 45. الإدخال بالصوت في نماذج أخرى (FR-MAT-08، FR-QLT-04، FR-QLT-06؛ 6 ديسمبر 2026)

طلبت المالكة أن يصل الإدخال بالصوت (FR-FIN-13، «قل المصروف») إلى شاشات الإدخال الأخرى. بُدئ بثلاثة نماذج يُكتب فيها كثيرًا في الموقع:

| النموذج | الزر | الحقول التي يقترحها الصوت | من يراه |
|---|---|---|---|
| سعر مادة `/prices/new` (S24.3) | «قل السعر» | المادة، الوحدة، السعر، النوع (مدفوع/عرض)، المورد، التاريخ، النقل | من يرى المال ويكتبه (`canWriteMoney`) |
| عيب `/issues/new` (S28.2) | «قل العيب» | العنوان، الموقع، الوصف، المسؤول، الأولوية، المرحلة، موعد الإصلاح | كل عضو ما عدا المشاهد |
| صبة `/concrete/new` (S27.2) | «قل الصبة» | العنصر ونوعه، تاريخ الصب، المورد، الكمية م³، عدد المكعبات، المرحلة | كل عضو ما عدا المشاهد |

**التصميم: جزء مشترك وجزء لكل وحدة.** الخطوات نفسها في النماذج الأربعة، فنُقلت إلى طبقات أدنى بدل نسخها:

- `shared-kernel/spoken-arabic.ts` (L0، نقي): توحيد الحروف، تقطيع الجملة، الأعداد المنطوقة («خمسمية وثلاثين» = 530)، «اليوم/أمس»، المرحلة بكلمة مميزة، وملء الحقول غير الملموسة فقط.
- `platform/ai/voice-proposal.ts`: الخط العام: نص أو تسجيل ← النموذج (مهمة `voice`، حد في الساعة لكل مستخدم) ← إن لم يجب أي مزوّد فالقارئ المحلي ← فحص النطاق ← نتيجة للنموذج.
- `platform/voice/VoiceCapture.tsx` و`use-voice-fill.ts`: الزر العام (التعرف في المتصفح، أو التسجيل وتفريغه في الخادم احتياطًا) والخطّاف الذي يملأ الحقول الفارغة ويعرض الملاحظة.
- لكل وحدة ملكها: فحص النطاق (`price-voice.ts`، `issue-voice.ts`، `pour-voice.ts`) بقواعد النموذج نفسها، والقارئ المحلي، ونص التعليمات للنموذج، وإجراءات الخادم، والنصوص العربية. لا تستورد وحدة من L2 وحدة أخرى (R2).

**ما لم يتغير:** لا يُحفظ شيء قبل أن يضغط المستخدم «حفظ»؛ ما كتبه لا يُستبدل؛ كل قيمة تمر بالقواعد نفسها كالمكتوبة وما يُرفض يُذكر؛ التاريخ بعد اليوم لا يُملأ في السعر والصبة (موعد الإصلاح في العيب يجوز أن يكون بعد اليوم)؛ النموذج لا يحسب (R5) ولا يكتب (R7)؛ علم `voice` يطفئ الأزرار كلها.

**قيم المهندس لا تُملأ بالصوت:** في الصبة لا يقترح الصوت الرتبة ولا تاريخ نهاية المعالجة ولا فك الشدة ولا الفحص ولا النتائج حتى لو أعادها النموذج (اختبار في `pour-voice.test.ts`)، لأنها محتوى هندسي ينقله المالك من المهندس.

**حدود معروفة:** القارئ المحلي قواعد بسيطة (كلمات مثل «عند/من» للمورد، «في» للموقع، «على» للمسؤول) وليس فهمًا كاملًا؛ يقصد ألا تتوقف الميزة إذا تعطلت المزوّدات. باقي النماذج (الشراء، العقود، الفحص...) لم تُضف بعد.

### 45.1 باقي نماذج الإدخال (6 ديسمبر 2026، طلب المالكة «أضف الصوت إلى باقي نماذج الإدخال»)

اختارت المالكة من قائمة النماذج الباقية: **المال** (شراء مادة، حركة متوقعة، دفعة عقد، عمل إضافي)، و**العقد**، و**المهام**. واستُبعد عمدًا: قوائم الفحص ومتابعة الصبة وبند الكميات (قيم هندسية)، والمستندات والصور (رفع ملف)، والجرد وسعر الصرف (رقم واحد)، والأعضاء والدخول والإعدادات.

| النموذج | الزر | الحقول | من يراه |
|---|---|---|---|
| شراء مادة (S21.1، FR-MAT-02) | «قل الشراء» | الكمية، سعر الوحدة، المورد، التاريخ (المادة والمرحلة من البند) | `canWriteMoney` |
| حركة متوقعة (S16.2، FR-FIN-07) | «قل الحركة» | النوع، الوصف، المبلغ، التاريخ (قد يكون بعد اليوم)، الجهة | `canWriteMoney` |
| عقد (FR-FIN-08) | «قل العقد» | الاسم، المقاول، القيمة، النطاق | `canWriteMoney` |
| دفعة عقد (FR-FIN-09) | «قل الدفعة» | الاسم، المبلغ، المحجوز، المرحلة | `canWriteMoney` |
| عمل إضافي (FR-FIN-10) | «قل العمل الإضافي» | العمل، التكلفة، الحالة، المرحلة، التاريخ، الملاحظة | `canWriteMoney` |
| مهمة (FR-PRJ-04) | «قل المهمة» | العنوان، الموعد | كل عضو ما عدا المشاهد |

الزر في صفحات **الإضافة** فقط؛ صفحات التعديل كما هي.

**تصميم أبسط من الأول.** النماذج الثلاثة الأولى (القسم 45) لكل منها فحص وقارئ محلي مكتوبان يدويًا. هنا جزءان عامّان في `shared-kernel/spoken-form.ts`:

- `checkWithValidator`: يمرّر القيم المقترحة على **مدقّق النموذج نفسه** (`validateMovement`، `validatePurchase`...) ويحذف كل حقل يرفضه. فالقيمة المنطوقة تمر بالقواعد نفسها حرفيًا دون نسخها. المرحلة يجب أن تكون من مراحل المشروع، والتاريخ بعد اليوم (حيث يُرفض) يُذكر منفصلًا.
- `readSpokenForm`: القارئ المحلي يأخذ **وصفًا قصيرًا** لكل نموذج: أي حقل هو المبلغ (الرقم مع «دينار» أو «بـ»)، وأي رقم يأتي بعد كلمة («محجوز ألفين»)، والكمية، واليوم، والمرحلة، والكلمات بعد «من/عند/مع»، والاختيارات بكلماتها («وافقنا» = معتمد)، والعنوان. الكلمات في الوصف تُوحَّد داخليًا، فلا تتكرر مشكلة «على/حصى/حتى» (#114).

كل وحدة تضيف فقط: قائمة الحقول، والوصف، والفحص (بضعة أسطر)، ونص التعليمات، والإجراءات، والنصوص العربية. وفي `platform/voice/` أُضيف `useShownValues` و`VoiceNote` بدل تكرار الكود نفسه في كل نموذج.

**قرارات:** الشراء لا يحسب المجموع: يقترح سعر الوحدة كما قيل، ويُطلب من النموذج ترك السعر فارغًا إن قيل المجموع وحده. «على» ليست كلمة توقف عامة لأنها بعد التوحيد «علي»، وهو اسم شائع لمقاول.

**حدود معروفة:** القارئ المحلي لا يميّز سعر الوحدة من المجموع في الشراء؛ المالك يراجع. نموذجا الدفعة والشراء جُرّبا في المتصفح بعد الدمج، بعد إضافة عقد وبند مواد للتجربة (سجل التغييرات، 6 ديسمبر).

### 45.2 تكاليف السيناريوهات (6 ديسمبر 2026، طلب المالكة «قسم تكاليف السيناريوهات من المفترض أن ندعمه بالميزة الصوت»)

زر «قل التكاليف» فوق نموذج `/decision/inputs`. يقول المالك الأرقام التي عنده، كل رقم بعد اسمه، ويراجعها ثم يضغط «حفظ الأرقام».

| ما يقوله المالك | الحقل |
|---|---|
| «المتبقي / الباقي مئتين ألف» | تكلفة الأعمال المتبقية |
| «المواد الموجودة في الموقع تلاتين ألف» | قيمة المواد في الموقع |
| «نكمل الهيكل الخرساني، تكلفة المرحلة خمسين ألف» | المرحلة وتكلفة إكمالها |
| «الحماية خمسة آلاف» | الحماية |
| «التخزين / الحراسة ألفين» | التخزين |
| «إعادة التشغيل تلات آلاف» | إعادة التشغيل |
| «الأسعار ترتفع عشرة بالمية» / «تنزل خمسة» | تغير الأسعار (10 / ‎-5) |

**كالنماذج السابقة:** الفحص هو مدقّق النموذج نفسه (`validateComparison`)، فالرقم المنطوق يمر بالقواعد نفسها: النسبة بين ‎-50 و100، وتكلفة المرحلة لا تزيد على المتبقي، والمرحلة من مراحل المشروع. القارئ المحلي يأخذ الرقم الذي يأتي بعد كلمته بكلمة أو كلمتين (`cuedNumbers`)، ثم يجعل النسبة سالبة إن قيل «تنزل» أو «انخفاض».

**لا يقترح النظام تكلفة** (قرار 20 نوفمبر 2026): ما لم يُقل يبقى كما هو، والنموذج اللغوي ينسخ ولا يقدّر.

**استثناء واحد:** هذا النموذج للإضافة والتعديل معًا، فالزر فيه رغم قاعدة «الصوت في صفحات الإضافة فقط». ولا يغيّر الصوت حقلًا غيّره المالك بيده.

**حدود معروفة:** إن قال المالك رقمين بلا اسميهما، لا يعرف القارئ المحلي لأي حقل هما، فلا يملأ شيئًا منهما.

**جُرّب على الإنتاج** بعد دمج #118: فهم النموذج اللغوي جملة بستة أرقام (والنسبة ‎-5 لـ«تنزل»)، وجملة ثانية بالمرحلة وتكلفتها، دون حفظ (سجل التغييرات، 6 ديسمبر).

## 46. دمج أسعار الصرف المرجعية في سعر الدولار الموازي (FR-FIN-04، FR-FIN-14؛ قرار D14، 6 ديسمبر 2026)

**المشكلة.** منذ 20 نوفمبر كانت للمالك شاشة «أسعار الصرف المرجعية» يسجّل فيها سعره لكل عملة، ويبدأ منها حقل السعر في المصروف. ومنذ 3 ديسمبر (D12) يُجلب سعر الدولار في السوق الموازي أسبوعيًا (`market_rates`). فصار للدولار مصدران، ورأت المالكة أن الشاشة زائدة.

**القرار.** لا شاشة للأسعار. في نموذج المصروف:

| العملة | يبدأ حقل السعر بـ | من يحدد السعر المحفوظ |
|---|---|---|
| الدولار | آخر سعر موازٍ في `market_rates`، مع تاريخه ومصدره (fulus.ly) | المالك: يعدّله إلى ما دفع |
| اليورو، الليرة التركية، اليوان | فارغ | المالك: يكتبه |

**التصميم.** الدالة النقية `startRates(dollarRows)` في `finance/domain/currency.ts` تأخذ صفوف الدولار وتعيد سعر آخر يوم بأربع خانات، أو لا شيء. والاستعلام `getStartRates()` يقرأ الصفوف بجلسة المستخدم (RLS) ويمرّرها لها. المكوّن `ExpenseFields` لم يتغير إلا في النص: يعرض «سعر الدولار في السوق الموازي: … بتاريخ … (المصدر: fulus.ly)». الصوت في المصروف السريع يبدأ السعر بالطريقة نفسها، ولا يأخذ سعرًا من النموذج اللغوي.

**ما بقي كما هو.** كل مصروف يحفظ عملته ومبلغه الأصلي وسعره، والمكافئ بالدينار تحسبه النطاق والخادم والقاعدة (0020). تغيّر سعر السوق لا يغيّر مصروفًا مسجلًا. جدول `exchange_rates` باقٍ بلا شاشة لأن الترحيلات لا تُعدَّل، ويبقى مغلقًا على الغرباء (اختبار في `currency.spec.ts`).

**حدود معروفة.** إن توقف الجلب الأسبوعي يبقى السعر الأخير بتاريخه ظاهرًا، فيرى المالك عمره. ولا سعر سوق لغير الدولار.

## 47. محتوى الحزم من مصادر عامة، والجبس حزمتان (FR-TRD-01، FR-TRD-02؛ قرار D15، 6 ديسمبر 2026)

**المشكلة.** أربعة أقسام يحتاجها المالك في التشطيب كانت ضعيفة: الأرضيات (لا ذكر للكولة)، الكهرباء، السباكة، والجبس (لا شيء). ومحتوى ملف البحث الهندسي (29 نوفمبر) كان ينتظر مهندسًا لن يراجعه قبل التسليم.

**القرار (D15).** يُدخل المحتوى من المصادر العامة كما هو، ويبقى **غير مراجَع** ظاهرًا للمالك مع مصدره. لا أرقام هندسية. والجبس **حزمتان**، كما في السوق الليبي:

| الحزمة | أين | ما يميز قائمتها |
|---|---|---|
| الجبس العربي | الأسقف والكرانيش | التنسيق مع الإضاءة والتكييف قبل الإغلاق، وجبس الحمام بعد بلاط الجدران، وصورة للتمديدات فوق السقف |
| الجبسن بورد | الألواح، ومنها المقاومة للرطوبة في المطبخ والحمام | فحص ما خلف الألواح بصورة، ولوح مقاوم للرطوبة حيث البخار، ولا جبسن بورد داخل الدش |

**التصميم.** ترحيل بيانات واحد (0056) بلا جدول جديد: يضيف بنودًا إلى قوالب السباكة والكهرباء والأرضيات، وقالبين وحزمتين للجبس. `apply_trade_pack` ينسخ القالب عند التطبيق، فالقوائم المطبّقة سابقًا لا تتغير. في الكود تغيّر نوع `TradeKey` فقط؛ العناوين والبنود من القاعدة.

**حدود معروفة.** المصادر ليست كودًا ليبيًا، وأغلبها أجنبي؛ والجبس لا يدخل تحذير «فحص التمديدات قبل التغطية» الذي يظهر قبل اللياسة (يمكن إضافته لاحقًا بقرار).

## 48. حاسبتا كولة البلاط وألواح الجبسن بورد (FR-MAT-05؛ 6 ديسمبر 2026)

**الطلب.** «حاسبة خاصة بالأرضيات وحاسبة خاصة بالجبس والجبسن بورد». للأرضيات كانت حاسبة عدد البلاط فقط.

| الحاسبة | المعادلة | ما يكتبه المالك | النتيجة |
|---|---|---|---|
| كولة البلاط | المساحة × الاستهلاك ÷ وزن الكيس | المساحة، الاستهلاك (كجم/م²) من الكيس، وزن الكيس | أكياس كاملة، والكيلوغرامات |
| ألواح الجبسن بورد | (المساحة − الفتحات) ÷ (طول اللوح × عرضه) | المساحة، الفتحات (اختياري)، مقاس اللوح | ألواح كاملة |

**كبقية الحاسبات:** دوال نقية في `materials/domain/calculators.ts` (`adhesiveQuantity`، `boardCount`)، والنتيجة نص جاهز للعرض (R5)، ولا يُحفظ شيء إلا إن أضافها المالك إلى جدول الكميات. لا رقم هندسي مخزّن ولا نسبة هدر: استهلاك الكولة يختلف بالبلاط والمسطرين، فيقرؤه المالك من الكيس.

**الجبس العربي بلا حاسبة:** كميته تتبع تصميم السقف والكرانيش؛ حاسبة «مساحة التشطيب» تعطي مساحة السقف.

## 49. المساعد يعرف المشروع كله، والمحتوى غير المراجَع بوسمه (FR-KNW-03؛ قرار D16، 6 ديسمبر 2026)

**المشكلة:** كان «مساعد ركيزة» يقرأ المعتمد فقط، ولا معتمد في القاعدة (D15)، فلا يجيب عن أي سؤال هندسي، وورقة الوقائع لا تعرف العقود ولا المهام ولا الصبات.

**التصميم (للقراءة فقط، R7):**

| المصدر | من يركّبه | الوسم |
|---|---|---|
| مدخلات `kb_entries` المعتمدة | وحدة knowledge (RLS) | «معتمدة» مع المراجِع والتاريخ والمصدر |
| مسودات `kb_entries` ذات المصدر (الترحيل 0058) | وحدة knowledge (RLS) | «غير مراجَعة» مع المصدر |
| قوائم الفحص النموذجية وأخطاء الحزم | طبقة التطبيق (`src/app/assistant/references.ts`) من quality وtrades | «غير مراجَعة» مع المصدر |
| وقائع المشروع: المراحل ومهامها وقوائمها، العيوب، المهام المتأخرة، الصبات والتذكيرات، ومع المال: الميزانية والمواد والعقود والتزامات 30 يومًا | وحدة dashboard (L3) | بيانات المشروع |
| شاشات التطبيق (30) | `screen-registry.ts` | روابط «افتح» |

**الضمانات:** المجال لا النموذج يضيف «هذه المعلومة من مصادر عامة، غير مراجَعة من مهندس.» متى استُشهد بمعلومة غير مراجَعة؛ حارس الأرقام يرفض أي رقم ليس في الوقائع أو المعلومات أو السؤال؛ العقود بعناوينها لا بأسماء المقاولين؛ لا أرقام هوية؛ المسودة بلا مصدر لا تُقرأ؛ «دليل المرحلة» يبقى للمعتمد وحده.
---

## 50. ما بُني من 28 نوفمبر إلى 10 ديسمبر ولم يكن له قسم هنا (تحضير التسليم، 11 ديسمبر 2026)

الأقسام 42 إلى 49 وثّقت بعض ما بُني بعد 23 نوفمبر: الصوت، وتوقع الإكمال، والتقرير الأسبوعي، والمساعد بعد قرار D16.
وبقيت ميزات أخرى بُنيت في الفترة نفسها، ولها صفوف في سجل التغييرات واختبارات، لكن لا قسم لها هنا. هذا القسم يجمعها،
لتكتمل المخططات أمام اللجنة. المصدر لكل فقرة هو صف سجل التغييرات بتاريخه، والترحيل المذكور.

### 50.0 خريطة القسم

| القسم | الميزة | المتطلبات | الترحيل |
|---|---|---|---|
| 50.1 | «دليل المرحلة» ودردشة «مساعد ركيزة» ودليل التطبيق والجولة المرشدة | FR-KNW-01..05 | 0042، 0043 |
| 50.2 | فيديوهات الشرح | FR-KNW-01، FR-KNW-02 | 0046 |
| 50.3 | حزم التشطيب: القوائم، وقاعدة اللياسة، والميزانية والعقد | FR-TRD-01..04 | 0045، 0050، 0056 |
| 50.4 | تنبيه التعديلات الإنشائية، وبيانات التصميم والمخططات | المراجعة الهندسية §5.3 و§5.4 | 0048 |
| 50.5 | سجل الصب حسب المراجعة الهندسية | FR-QLT-04 | 0049 |
| 50.6 | تنبيهات المهام والدفعات اليومية بالبريد | FR-NTF-06، FR-NTF-07 | 0059 |
| 50.7 | «حسابي»، و«موقع الأرض»، و«الدعم والتواصل» | FR-ID-10، FR-PRJ-07، FR-NTF-08 | 0060، 0061، 0062 |
| 50.8 | الرسوم البيانية والفحص المستقل للحسابات | FR-FIN-05..11، FR-MAT-02/03/09، FR-PRJ-03، FR-QLT-02، FR-DEC-01..10 | لا ترحيل |
| 50.9 | تحديث ERD (الإصدار 2.4) | | 0042–0050، 0055–0062 |
| 50.10 | حالات الاستخدام الجديدة ومصفوفة التتبع | | |
| 50.11 | الحدود المعروفة | | |

### 50.1 «دليل المرحلة» ودردشة «مساعد ركيزة» (FR-KNW-01..05؛ ترحيلا 0042 و0043؛ 28 نوفمبر و2 ديسمبر)

**دليل المرحلة (الشريحة 1):** سطر في صفحة كل مرحلة يفتح `/guide?phase=`. المدخلات من `kb_entries`، مصنفة بثلاثة أنواع:
ماذا تفحص، والأخطاء الشائعة، وأسئلة للمقاول. لا يكتب أحد في هذا الجدول عبر الواجهة: المشرف يضيف المدخلات ويعتمدها (UC-30).
ولم يُدرج أي محتوى هندسي من الذاكرة. منذ قرار D16 (القسم 49) تظهر المسودات التي لها مصدر أيضًا، بوسم «غير مراجَعة».

**الدردشة (الشريحة 2):** سؤال واحد وإجابة واحدة، بلا ذاكرة محادثة (S32.2). لا يستدعي النموذج أدوات. بدلها يكتب الخادم
«ورقة وقائع» بأرقام حسبتها الوحدات مسبقًا، والنموذج يجيب منها فقط. السبب أن النماذج المجانية لا تستدعي الأدوات بثبات.

```mermaid
sequenceDiagram
  autonumber
  actor U as المالك أو العضو
  participant P as صفحة المساعد
  participant K as وحدة knowledge
  participant D as الوحدات (بصلاحية المستخدم)
  participant C as سلسلة النماذج platform/ai
  participant L as assistant_logs
  U->>P: سؤال
  P->>K: ask(question)
  K->>D: وقائع المشروع، المجاميع فقط (RLS)
  Note over K,D: لا أسماء ولا هواتف ولا موردون ولا ملاحظات.<br/>العضو الذي لا يرى المال لا يصله سطر مال.
  K->>C: الورقة + المدخلات + الشاشات المسموح بها + السؤال
  C-->>K: إجابة من أول مزوّد يجيب
  K->>K: حارس الأرقام: كل رقم يجب أن يكون في الورقة أو المدخلات أو السؤال
  alt رقم غير موجود
    K->>C: النموذج التالي
  else لا نموذج يجيب
    K-->>P: «المساعد غير متاح مؤقتًا» + ورقة الوقائع نفسها
  end
  K->>L: السؤال والإجابة والنتيجة (answered، refused، unavailable، limited…)
  K-->>P: الإجابة + أزرار «افتح الشاشة»
```

- **حد الاستعمال:** حد لكل مستخدم في الساعة، مشترك بين كل ميزات الذكاء الاصطناعي (`AI_USER_HOURLY_LIMIT`)، ومفتاح إيقاف `assistant`.
- **دليل التطبيق (المرحلة أ، 2 ديسمبر):** `knowledge/domain/app-guide.ts` يعطي النموذج قائمة الشاشات التي يحق للمستخدم فتحها،
  ويُسقط ما ليس له (D11) وما مفتاحه مطفأ (R6). النموذج يكتب علامة نصية، والصفحة تحوّلها إلى زر «افتح الشاشة». المساعد يبقى للقراءة فقط (R7).
- **الجولة المرشدة (المرحلة ب):** ثماني خطوات على الشاشة الرئيسية، بلا مكتبة. تُفتح وحدها مرة واحدة للمستخدم الجديد، ويمكن تخطيها،
  ولا حركة فيها مع `prefers-reduced-motion`.

### 50.2 فيديوهات الشرح (توسعة 3.6؛ ترحيل 0046؛ 30 نوفمبر)

30 فيديو عربيًا من بحث يوتيوب. **لم يشاهدها أحد من الفريق:** قُرئ عنوان كل فيديو وقناته من يوتيوب فقط. 10 روابط للمراحل الخمس،
و45 رابطًا لبنود قوائم ما قبل الصب وحزم التشطيب. كلها «غير مراجَعة» حتى يعتمد المهندس كل فيديو باسمه وتاريخه.

- يُحفظ **معرّف يوتيوب فقط** (11 حرفًا)، والرابط يبنيه النظام. فلا يستطيع صف في القاعدة أن يقود إلى موقع آخر.
- الصفحة لا تضمّن الفيديو: تفتحه في يوتيوب في نافذة جديدة. فلا كوكيز تتبع، ولا بيانات تُستهلك قبل أن يختار المالك.
- الربط في `kb_video_links`: إما بمرحلة (`phase_position`)، وإما ببند قالب (`checklist_template_id` + `item_position`)، لا الاثنان معًا.

### 50.3 حزم التشطيب (3.22؛ FR-TRD-01..04؛ ترحيلات 0045 و0050 و0056)

**الشريحة 1 (29 نوفمبر):** الحزمة قالب بيانات على محرك قوائم الفحص الموجود (القرار A10)، لا محرك جديد. تطبيقها على مرحلة ينشئ
قائمة «قبل التغطية». بدأت بخمس حزم من المراجعة الهندسية (سباكة، كهرباء، عزل مائي، لياسة، أرضيات). ثم أضاف 0056 محتوى من مصادر عامة
(قرار D15)، وصار الجبس حزمتين: الجبس العادي والجبسن بورد. كلها «غير مراجَعة». ولا نسبة هدر في الحزمة (FR-TRD-04، D10).

**قاعدة اللياسة (FR-TRD-03):** تحذير لا منع (D2).

```mermaid
flowchart TD
  A[المالك يطبّق حزمة اللياسة على مرحلة] --> B{قوائم السباكة والكهرباء<br/>في كل مراحل المشروع مكتملة؟}
  B -- نعم --> S[تُنشأ القائمة]
  B -- لا --> W["يُعرض النقص كما هو<br/>ولا يُحفظ شيء"]
  W --> Q{المالك يؤكد؟}
  Q -- لا --> X[لا تغيير]
  Q -- نعم --> L["تُنشأ القائمة + private.log_audit<br/>بالنقص كما رآه المالك"]
```

**الشريحة 2 (2 ديسمبر):** لكل حزمة في كل مرحلة ميزانية تقديرية يكتبها المالك، وعقد يختاره من عقود المشروع. التقدير لا يُضاف إلى
ميزانية المشروع ولا يغيّر تنبيهاتها، فوحدة المالية لم تُمس. يراه من يرى المال، ويعدّله من يكتب المال. والعقد **مرجع ضعيف**
(`contract_id` بلا مفتاح أجنبي)، لأن العقود جدول وحدة المالية (القاعدة 4).

### 50.4 تنبيه التعديلات الإنشائية، وبيانات التصميم والمخططات (المراجعة الهندسية §5.3 و§5.4؛ ترحيل 0048؛ 1 ديسمبر)

**التنبيه:** نص المراجعة كما هو: لا تعديل ولا إزالة ولا تخريم لأي عنصر إنشائي دون موافقة مكتوبة من المهندس الإنشائي. يظهر ولا يمنع (D2)،
في ثلاثة مواضع: صفحات المراحل الثلاث الأولى (`isStructuralPhase`)، ومعالج المشروع حين يُختار «إضافة طابق»، ونموذج الأعمال الإضافية.
النص من مراجعة أُعدّت بمساعدة الذكاء الاصطناعي ولم يؤكدها المهندس كتابيًا بعد.

**بيانات التصميم:** صف واحد لكل مشروع في `project_design_refs`: الكود المعتمد وإصداره، والمهندس المصمم، والمكتب، ومرجع المخططات،
وتاريخ آخر مراجعة لها. كلها اختيارية، ولا يقترح النظام قيمة. جُعلت جدولًا مستقلًا لأن العضو الذي لا يرى المال لا يقرأ جدول `projects`
منذ 0035، وهذه البيانات يقرؤها كل الأعضاء. يكتبها المالك وحده (`is_project_owner`).

### 50.5 سجل الصب حسب المراجعة الهندسية §5.2 (FR-QLT-04؛ ترحيل 0049؛ 2 ديسمبر)

أُضيفت إلى `concrete_pours` خمسة أعمدة، كلها اختيارية: نوع العنصر، ودرجة الخرسانة المطلوبة في التصميم (بلا قيمة افتراضية)،
ونتائج الاختبارات كنص، واسم المهندس الذي عاين التسليح والشدة، وتاريخ المعاينة (لا يكون بعد اليوم). نتائج المختبر تصل بعد أيام،
فصار في صفحة الصبة نموذج «تحديث النتائج والمعاينة». الصور قبل الصب وأثناءه وبعده تبقى في صور الموقع.

### 50.6 تنبيهات المهام والدفعات اليومية (3.21؛ FR-NTF-06، FR-NTF-07؛ قرار D18؛ ترحيل 0059؛ 6 ديسمبر)

بريد واحد في اليوم لكل مشروع، فقط حين يوجد ما يستحق. النافذة 3 أيام: المهام غير المنجزة التي يحين موعدها أو تأخرت،
والالتزامات غير المدفوعة التي تستحق أو فات موعدها. المالك وحده يفعّلها، وهي متوقفة افتراضيًا.

```mermaid
sequenceDiagram
  autonumber
  participant C as Vercel Cron (07:00 و11:00 و15:00 UTC)
  participant R as /api/cron/weekly-report
  participant V as daily_alerts_v (دور reporting_reader)
  participant M as Gmail SMTP
  participant F as reporting.log_daily_alerts
  C->>R: GET + Authorization: Bearer CRON_SECRET
  R->>R: سر خاطئ؟ 401
  R->>V: المشاريع التي لها ما يستحق اليوم ولم يُرسل لها
  V-->>R: القوائم (20 بندًا لكل قائمة مع المجموع، والمبالغ نصًا)
  loop كل مشروع
    R->>M: رسالة إلى بريد المالك
    R->>F: sent أو failed (alert_log)
  end
  R-->>C: أعداد فقط، بلا عنوان ولا مفتاح ولا نص خطأ
```

- المهمة نفسها ترسل التقرير الأسبوعي (القسم 44، D17). التشغيلان الثاني والثالث محاولتان إضافيتان لما فشل.
- `alert_log` منفصل عن `notification_log`، حتى لا تتغير قاعدة «أُرسل اليوم» للتقرير الأسبوعي.
- التطبيق لا يحسب الأرقام هنا: العرض يقرأ ما في القاعدة، والمبالغ تصل نصًا جاهزًا (R5).

### 50.7 «حسابي»، و«موقع الأرض»، و«الدعم والتواصل» (6 و7 ديسمبر)

**«حسابي» (FR-ID-10، بلا ترحيل):** الاسم قابل للتعديل. رقم الهاتف للقراءة فقط، لأنه اسم الدخول وتغييره يحتاج رسائل SMS غير متاحة.
تغيير كلمة المرور يطلب الحالية أولًا، ثم تُسجَّل الأجهزة الأخرى خارجًا. لا تُقرأ أعمدة الهوية (FR-ID-06).

**«موقع الأرض» (FR-PRJ-07، ترحيل 0060):** خانة اختيارية لموقع قطعة الأرض على خارطة OpenStreetMap (مكتبة Leaflet، تُحمَّل في هذه الشاشة فقط).
يحدّده المالك بلمس الخارطة أو سحب الدبوس، أو بزر «موقعي الحالي» (يُطلب الإذن عند الضغط فقط)، أو بكتابة الإحداثيات.
يقرؤه الأعضاء، ويكتبه ويحذفه المالك وحده. **لا يظهر أبدًا** في رابط المشاركة ولا في التقرير الأسبوعي، لأن الإحداثيات تكشف مكان بيت المالك.

**«الدعم والتواصل» (FR-NTF-08، ترحيلا 0061 و0062):**

```mermaid
sequenceDiagram
  autonumber
  actor U as عضو المشروع
  participant A as نموذج الدعم
  participant DB as support_requests (RLS)
  participant M as Gmail SMTP
  U->>A: النوع (مشكلة، اقتراح، سؤال) + النص
  A->>DB: insert (المرسل والوقت تختمهما القاعدة)
  alt أكثر من 5 رسائل في الساعة
    DB-->>A: RK429، «أرسلت رسائل كثيرة…»
  else
    DB-->>A: حُفظت
    A->>M: إلى SUPPORT_EMAIL: النوع والنص والاسم والهاتف والمشروع والدور والنسخة
    Note over A,M: بلا رقم وطني (FR-ID-06).<br/>فشل البريد لا يُفشل الحفظ.
  end
```

- كل مستخدم يقرأ رسائله فقط، ولا تعديل ولا حذف عبر الواجهة. الفريق يقرؤها من لوحة Supabase.
- الحد في قاعدة البيانات لا في الواجهة، فلا يتجاوزه أي عميل. وقفل لكل مستخدم يرتّب رسالتين في اللحظة نفسها.

### 50.8 الرسوم البيانية والفحص المستقل للحسابات (8 إلى 10 ديسمبر؛ بلا ترحيل)

ثمانية رسوم بلا مكتبة (HTML وCSS وSVG). **كل رقم وطول فيها يحسبه المجال، والواجهة ترسم فقط (R5).**

| الشاشة | الرسم | المتطلب | دالة المجال |
|---|---|---|---|
| S15.1 ميزانية المشروع | الصرف شهرًا بشهر ومتوسطه | FR-FIN-05 | `finance/domain` `monthlySpending` |
| S15.2 توزيع الميزانية | المخصص مقابل المصروف لكل مرحلة | FR-FIN-11 | `finance/domain` `budgetPlan` |
| S16.1 الالتزامات والدخل | رصيدك خلال 30 يومًا وأدنى نقطة | FR-FIN-06، FR-FIN-07 | `finance/domain` `balancePath` |
| S20.1 المواد والكميات | المطلوب مقابل المشترى | FR-MAT-02، FR-MAT-03 | `materials/domain` `quantityBar` |
| S24.2 تاريخ سعر مادة | ما دفعه المالك عبر الزمن | FR-MAT-09 | `materials/domain` `priceHistory` |
| S09.1 مراحل المشروع | خط الوقت تحت كل مرحلة | FR-PRJ-03 | `projects/domain` `phaseTimeBar` |
| قوائم الفحص في المرحلة | خط الإنجاز تحت كل قائمة | FR-QLT-02 | `quality/domain` `checklistBar` |
| S18.1 الاستمرار أو التوقف | تكلفة كل طريق، و«الأرخص» بين الطرق المكتملة فقط | FR-DEC-01، FR-DEC-05 | `decisions/domain` `scenarioBars` |

**الفحص المستقل (9 و10 ديسمبر):** لكل حساب مالي حساب ثانٍ مكتوب من الصفر بالدرهم الصحيح (BigInt)، بلا Decimal ولا دوال النظام،
يُقارن بالنظام في نحو 48,000 حالة مولّدة ثابتة البذرة. ملفات الاختبار تنتهي بـ `.oracle.test.ts`، وتعمل مع `npm run check` في كل تغيير.

```mermaid
flowchart LR
  G[مولّد حالات ثابت البذرة] --> S[دالة النظام<br/>Decimal]
  G --> O[الحساب الثاني<br/>BigInt بالدرهم]
  S --> E{متطابقان؟}
  O --> E
  E -- لا --> F[يفشل الاختبار ويطبع الحالة]
  E -- نعم --> N[الحالة التالية]
```

وللتأكد أن الفحص يكشف الأخطاء، زُرعت أخطاء متعمدة في الشيفرة واحدًا واحدًا ثم أُعيدت: كُشف كل خطأ يغيّر نتيجة.
ثلاثة منها كانت على الحد بالضبط فلم يصلها التوليد العشوائي، فأُضيفت لها اختبارات حدية (التفاصيل في سجل التغييرات، 9 و10 ديسمبر).

### 50.9 تحديث ERD (الإصدار 2.4، الترحيلات 0042–0050 و0055–0062)

الجداول العامة بلا `project_id`: `kb_entries`، و`kb_videos`، و`kb_video_links`، و`trade_templates`. هي جداول مرجع يقرؤها المستخدم
ولا يكتبها، والمحتوى الهندسي فيها «غير مراجَع» حتى يُعتمد (قرار 14 نوفمبر). كل جدول آخر هنا فيه `project_id` وRLS واختبار
`rls_00NN` يثبت أن الغريب لا يقرأ ولا يكتب.

```mermaid
erDiagram
  PROJECTS ||--o{ ASSISTANT_LOGS : "أسئلة المساعد"
  PROJECTS ||--o{ TRADE_PACK_PLANS : "تقدير الحزم"
  PHASES ||--o{ TRADE_PACK_PLANS : ""
  TRADE_TEMPLATES ||--o{ TRADE_PACK_PLANS : "trade"
  PROJECTS ||--o| PROJECT_DESIGN_REFS : "صف واحد"
  PROJECTS ||--o| PROJECT_SITE : "صف واحد"
  PROJECTS ||--o{ ALERT_LOG : "التنبيهات اليومية"
  PROJECTS ||--o{ SUPPORT_REQUESTS : "رسائل الدعم"
  KB_VIDEOS ||--o{ KB_VIDEO_LINKS : ""
  KB_ENTRIES {
    uuid id PK
    int phase_position "مرجع ضعيف لموضع المرحلة"
    text kind "what_to_check common_mistakes ask_contractor"
    text title
    int position
    text source "إلزامي للمعتمد"
    text status "draft approved"
    text reviewed_by
    date reviewed_on
  }
  ASSISTANT_LOGS {
    uuid id PK
    uuid project_id FK
    uuid user_id
    text question
    text answer
    uuid_array kb_entry_ids "مراجع ضعيفة"
    text outcome "answered no_approved_info refused unavailable limited"
    timestamptz created_at
  }
  KB_VIDEOS {
    uuid id PK
    text youtube_id "11 حرفًا"
    text title
    text channel
    text language "ar en"
    date checked_on
    text status "unreviewed approved"
    text reviewed_by
    date reviewed_on
  }
  KB_VIDEO_LINKS {
    uuid id PK
    uuid video_id FK
    int phase_position "أو"
    uuid checklist_template_id "مرجع ضعيف + item_position"
    int position
  }
  TRADE_TEMPLATES {
    uuid id PK
    text trade "فريد"
    text title
    int position
    text source
    uuid checklist_template_id "مرجع ضعيف إلى quality"
    text status "unreviewed approved"
  }
  TRADE_PACK_PLANS {
    uuid id PK
    uuid project_id FK
    uuid phase_id FK
    text trade FK
    numeric budget_lyd "14,3"
    uuid contract_id "مرجع ضعيف إلى finance"
    timestamptz updated_at
    uuid updated_by
  }
  PROJECT_DESIGN_REFS {
    uuid project_id PK
    text design_code
    text code_version
    text design_engineer
    text design_office
    text drawings_ref
    date drawings_revised_on
  }
  PROJECT_SITE {
    uuid project_id PK
    numeric latitude "8,6"
    numeric longitude "9,6"
    timestamptz updated_at
    uuid updated_by
  }
  ALERT_LOG {
    uuid id PK
    uuid project_id FK
    timestamptz sent_at
    text status "sent failed"
    text error
  }
  SUPPORT_REQUESTS {
    uuid id PK
    uuid project_id FK
    uuid sender_id
    text kind "problem suggestion question"
    text message "10 إلى 2000 حرف"
    timestamptz created_at
  }
```

**تعديلات على جداول قائمة:**

| الترحيل | الجدول | التعديل |
|---|---|---|
| 0042، 0043 | `kb_entries` | الأعمدة أعلاه، وحُذف `topic` (حل محله `title`) |
| 0045 | `checklist_templates` | نوع جديد للحزم، وقوالب الحزم الخمس |
| 0047 | `calc_coefficients` | معاملا حاسبة الأسمنت والرمل، «غير مراجَعين» بمصدرهما |
| 0049 | `concrete_pours` | `element_type`، `design_grade`، `test_results`، `inspected_by`، `inspected_on` |
| 0055 | `weekly_report_v` (عرض) | تسعة أعمدة جديدة في آخره: الميزانية والمصروف والمتبقي والنسبة وغيرها |
| 0056، 0057 | قوالب الحزم، `market_materials` | محتوى الأرضيات والكهرباء والسباكة والجبس، والجبس في قائمة السوق |
| 0058 | سياسة `kb_entries` | المستخدم المسجّل يقرأ المسودة التي لها مصدر (D16) |
| 0059 | `notification_settings` | `task_alerts` و`payment_alerts`، متوقفان افتراضيًا، والعرض `daily_alerts_v` |
| 0062 | `private.support_requests_stamp` | حد 5 رسائل في الساعة لكل مرسل |

### 50.10 حالات الاستخدام الجديدة ومصفوفة التتبع

كما في 43.2، ما كان مسارًا داخل حالة موجودة بقي برقمها. وأُضيفت أربع حالات لا تقع تحت أي حالة قائمة:

| الحالة | الاسم | الفاعل | الميزة | الأولوية |
|---|---|---|---|---|
| UC-33 | تفعيل تنبيهات المهام والدفعات اليومية | المالك | 3.21 | 3 |
| UC-34 | تعديل الاسم وتغيير كلمة المرور | كل مستخدم | 3.11 | 3 |
| UC-35 | تحديد موقع الأرض على الخارطة | المالك (ويقرؤه الأعضاء) | 3.1 | 4 |
| UC-36 | إرسال رسالة إلى فريق الدعم | عضو المشروع | 3.21 | 4 |

| الميزة | حالة الاستخدام | الجداول | الوحدة |
|---|---|---|---|
| 3.6 دليل المرحلة والمساعد | UC-25، UC-30 | kb_entries، assistant_logs | knowledge |
| 3.6 فيديوهات الشرح | UC-25 | kb_videos، kb_video_links | knowledge |
| 3.22 حزم التشطيب | UC-24 | trade_templates، checklist_templates، trade_pack_plans | trades (L3)، quality |
| المراجعة §5.3 تنبيه إنشائي | UC-02، UC-03، UC-17 | لا جدول | projects، finance |
| المراجعة §5.4 بيانات التصميم | UC-02 | project_design_refs | projects |
| 3.13 سجل الصب | UC-19 | concrete_pours | quality |
| 3.21 التنبيهات اليومية | UC-33 | notification_settings، alert_log، daily_alerts_v | notifications |
| 3.11 حسابي | UC-34 | profiles (الاسم فقط) | identity |
| 3.1 موقع الأرض | UC-35 | project_site | projects |
| 3.21 الدعم والتواصل | UC-36 | support_requests | notifications |

### 50.11 الحدود المعروفة

- **المحتوى الهندسي كله غير مراجَع:** مدخلات المعرفة، والفيديوهات، والحزم، وتنبيه التعديلات الإنشائية، ومعاملا الأسمنت والرمل.
  تظهر بوسمها حتى يعتمدها مهندس باسمه وتاريخه (`docs/engineer_review_request.md`).
- **الفيديوهات لم يشاهدها أحد من الفريق.** قُرئ عنوانها وقناتها فقط.
- **حد المساعد في ذاكرة الخادم:** على Vercel قد تعمل عدة نسخ، فالحد تقريبي لا دقيق.
- **لا إشعارات على الهاتف:** التنبيهات بالبريد فقط (D18).
- **رقم الهاتف لا يتغير** من «حسابي»، لأن ذلك يحتاج رسائل SMS.
- **رسائل الدعم لا رد عليها داخل التطبيق:** الفريق يقرؤها من لوحة Supabase ويرد بالهاتف أو البريد.
- **الرسوم تنتظر مراجعة المصممة:** بعضها بُني دون شاشة مرسومة له، وكلها مسجلة للمراجعة في سجل التغييرات.
