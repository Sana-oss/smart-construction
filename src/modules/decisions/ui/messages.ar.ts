import type { ScenarioVoiceField } from '../domain/scenario-voice';
import type { DecisionFailure } from '../application/comparison';
import type { ReviewStep } from '../domain/review';
import type { ComparisonErrorCode, MissingInput, Scenario } from '../domain/scenarios';

// Arabic text for the continue-or-pause comparison. Wording from the design: S18.1 «الاستمرار أو التوقف», S18.2
// «مراجعة السيناريو». Scenario 3 follows FR-DEC-01 («إكمال مرحلة ثم التوقف»), not the design's «تأجيل الأعمال التالية»
// (owner's decision of 19 Nov 2026). FR-DEC-05: the disclaimer is shown with every result.

export const decisionTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',

  overview: {
    pageTitle: 'الاستمرار أو التوقف',
    title: 'الاستمرار أو التوقف',
    subtitle: 'مراجعة مالية تقديرية للمشروع',
    balance: 'الرصيد المتوقع بعد 30 يومًا',
    balanceUnknown: 'غير معروف',
    balanceUnknownNote: 'لم يُدخل «المتاح الآن» عند إنشاء المشروع، فلا يُحسب رصيد.',
    scenarios: 'السيناريوهات',
    scenario: {
      continue: 'الاستمرار حسب الخطة',
      pause: 'التوقف المؤقت الآن',
      finish_phase: (phase: string | null) => (phase ? `إكمال «${phase}» ثم التوقف` : 'إكمال مرحلة ثم التوقف'),
    },
    nowLater: (now: string, later: string) => `الآن ${now} د.ل · لاحقًا ${later} د.ل`,
    // The chart states facts only (FR-DEC-05): which way costs least, whether the money lasts; never which to choose.
    barLegend: 'التكلفة حتى الإكمال لكل طريق: الخط الأطول هو الأغلى. الطريق الناقص لا يدخل المقارنة.',
    barsNeedComplete: 'تظهر المقارنة بالخطوط عندما تكتمل أرقام طريقين على الأقل.',
    cheapest: 'الأرخص',
    moreThanCheapest: 'عن الأرخص',
    enoughCash: 'الرصيد بعد 30 يومًا:',
    shortfallFrom: (date: string) => `عجز من ${date}: ينزل الرصيد إلى`,
    missing: (items: string) => `ناقص: ${items}`,
    incomplete: 'ناقص',
    priceChange: (pct: string) => `تغير الأسعار المفترض لما يُشترى لاحقًا: ${pct}%`,
    noFigures: 'أدخل تكلفة الأعمال المتبقية لتظهر المقارنة.',
    priceWarnings: 'بيانات أسعار تحتاج مراجعة',
    stale: (material: string, unit: string, date: string) => `${material} (${unit}): آخر سعر بتاريخ ${date}، أقدم من 30 يومًا`,
    expired: (material: string, unit: string, date: string) => `${material} (${unit}): عرض منتهي منذ ${date}`,
    openPrices: 'فتح سجل الأسعار',
    // Design S18.1's context line, then the engineering note (master 3.7) and FR-DEC-05.
    disclaimer: 'الحساب تقديري ويعتمد على البيانات المدخلة، وليس قرارًا آليًا بالاستمرار أو سلامة التوقف.',
    engineer: 'سلامة التوقف وتسلسله والاستئناف يقررها مهندس مؤهل. هذه أداة مساعدة، وليست نصيحة مالية أو هندسية نهائية.',
    editFigures: 'إدخال تكاليف السيناريوهات',
    review: 'مراجعة السيناريو',
    saved: 'حُفظت الأرقام.',
    reviewSaved: 'حُفظت المراجعة.',
    chosen: (name: string) => `الطريقة المختارة في المراجعة: ${name}`,
  },

  // The dollar's market rate and its forecast (FR-FIN-14, FR-DEC-06; D12, D13). Wording decided with the owner: a range, never one
  // number; how often the past fell inside such a range («9 مرات من 10», q21); and a statistical estimate, not a guarantee.
  dollar: {
    title: 'سعر الدولار في السوق الموازي',
    today: (date: string) => `آخر سعر، ${date}`,
    source: 'المصدر: fulus.ly',
    stale: (days: number) => `آخر سعر عمره ${days} يومًا: قد يكون الجلب الأسبوعي متوقفًا.`,
    forecasts: 'توقع سعر الدولار',
    after: (months: number) => (months === 1 ? 'بعد شهر' : months === 2 ? 'بعد شهرين' : months <= 10 ? `بعد ${months} أشهر` : `بعد ${months} شهرًا`),
    on: (date: string) => `(${date})`,
    range: 'بين',
    and: 'و',
    up: (pct: string) => `ارتفاع ${pct}%`,
    down: (pct: string) => `انخفاض ${pct}%`,
    flat: 'بلا تغيير تقريبًا',
    // q21: the share of past values that fell inside a range built the same way, in tenths.
    pastInside: (tenths: number) => `في الماضي وقع السعر الفعلي داخل مدى كهذا ${tenths} مرات من 10`,
    pastError: (pct: string) => `متوسط الخطأ في الماضي ${pct}%`,
    formulaRange: 'المدى من المعادلة: التاريخ أقصر من أن يُختبر',
    // q22, q23: what the forecast rests on.
    method: { line: 'من خط الاتجاه', last_trend: 'من آخر سعر مع ميل الاتجاه' },
    window: (days: number | null) => (days === null ? 'كل التاريخ' : days === 365 ? 'آخر سنة' : days === 180 ? 'آخر 6 أشهر' : `آخر ${days} يومًا`),
    notEnough: 'البيانات لا تكفي للتنبؤ بهذا البعد',
    basis: (weeks: number, from: string) => `تقدير إحصائي من ${weeks} سعرًا أسبوعيًا منذ ${from}. ليس ضمانًا، ولا يقرر عنك.`,
  },

  // Can the money finish the project? (FR-DEC-07..10; slice 3; the dollar is the engine: owner's decision of 5 Dec 2026)
  completion: {
    title: 'هل يكفي المال لإكمال المشروع؟',
    assumption:
      'على افتراض أن الأسعار ترتفع مع الدولار ولا تنخفض معه: آخر سعر معروف لكل مادة يرتفع بقدر ارتفاع الدولار حتى يوم شرائها، ويبقى كما هو إن انخفض. المواد المحلية (الإسمنت والحصى والطوب) قد لا تتبع الدولار؛ راجع أسعارها بنفسك.',
    tone: {
      green: 'يكفي حتى لو ارتفع الدولار إلى أعلى المتوقع',
      amber: 'يكفي في الحالة المتوقعة فقط؛ لا يكفي إن ارتفع الدولار إلى أعلى المتوقع',
      red: 'لا يكفي في الحالة المتوقعة',
    },
    partial: (priced: number, total: number) =>
      `لما حُسب فقط: ${priced} من ${total} بنود مواد لها سعر معروف، فقد لا يكفي المال مع الباقي.`,
    shortAt: (phase: string, amount: string) => `ينقص المال عند «${phase}» بمقدار ${amount} د.ل`,
    lastCovered: (phase: string) => `يكفي حتى نهاية «${phase}»`,
    noneCovered: 'لا يكفي لأول مرحلة متبقية',
    unassigned: 'بلا مرحلة',
    cases: 'تكلفة ما تبقى في الحالات الثلاث',
    caseName: { low: 'إن انخفض الدولار', expected: 'المتوقع', high: 'إن ارتفع الدولار' },
    phases: 'مرحلة بعد مرحلة (الحالة المتوقعة)',
    phaseLine: (date: string, dollar: string | null) => (dollar ? `يوم الشراء ${date} · الدولار ${dollar}` : `يوم الشراء ${date}`),
    estimatedDay: '(تقديري: لا تاريخ بداية مخطط)',
    cumulative: (cost: string, money: string) => `المطلوب حتى هنا ${cost} · المتاح يومها ${money}`,
    coverage: (priced: number, total: number) => `حُسبت ${priced} من ${total} بنود مواد متبقية بآخر سعر معروف.`,
    unpriced: (list: string) => `بلا سعر معروف (لم تُحسب): ${list}`,
    included: 'يشمل: المواد المتبقية من جدول الكميات (مع نسبة الهدر) ودفعات العقود غير المدفوعة. لا يشمل عمالة بلا عقد.',
    noDollar: 'لا يوجد سعر دولار مخزّن: حُسبت الأسعار كما هي دون تحريك.',
    forecastMissing: 'تاريخ الدولار لا يكفي للتنبؤ بأبعد المراحل: حُسبت بأسعارها كما هي.',
    noLiquidity: 'أدخل «المتاح الآن» في بيانات المشروع ليُحسب هل يكفي المال.',
    nothingLeft: 'لا شيء متبقٍ للحساب: أضف بنود جدول الكميات أو دفعات العقود.',
    noPrices: 'لا توجد أسعار كافية للحكم: لا بند متبقٍ له سعر معروف. أضف سعرًا في سجل الأسعار أو اربط البند بمادة من السوق.',
    whatIf: 'ماذا لو صار الدولار…',
    whatIfLabel: 'سعر دولار آخر · د.ل',
    whatIfTry: 'احسب',
    whatIfActive: (rate: string) => `تجربة: الدولار ${rate} د.ل لكل الأيام القادمة.`,
    whatIfReset: 'رجوع إلى التوقع',
    transfer: 'انقل التكلفة المتوقعة إلى «الأعمال المتبقية»',
    transferHint: 'ترى الرقم في نموذج التكاليف، ولا يُحفظ إلا إذا ضغطت «حفظ».',
  },

  missingInput: {
    remainingWorks: 'تكلفة الأعمال المتبقية',
    phase: 'المرحلة وتكلفة إكمالها',
    protection: 'الحماية',
    storage: 'التخزين',
    restart: 'إعادة التشغيل',
  } satisfies Record<MissingInput, string>,

  form: {
    pageTitle: 'تكاليف السيناريوهات',
    title: 'تكاليف السيناريوهات',
    subtitle: 'أرقامك أنت؛ ما تتركه فارغًا يظهر «ناقص»',
    remainingWorks: 'تكلفة الأعمال المتبقية حتى الإكمال · د.ل',
    remainingWorksHint: 'المواد والعمالة وغيرها لكل ما بقي من المشروع.',
    fromCompletion: (amount: string) =>
      `نُقل من توقع الإكمال: ${amount} د.ل (المواد المتبقية ودفعات العقود فقط). راجعه وأضف ما لم يُحسب، ثم احفظ.`,
    materialsOnHand: 'قيمة المواد الموجودة في الموقع · د.ل',
    materialsOnHandHint: 'مدفوعة من قبل، فتُخصم مرة واحدة.',
    phase: 'المرحلة التي تُكمل قبل التوقف',
    noPhase: 'لم تُحدَّد',
    phaseCost: 'تكلفة إكمال هذه المرحلة · د.ل',
    pauseGroup: 'تكاليف التوقف',
    protection: 'الحماية (تغطية الحديد، عزل الأسطح، التدعيم) · د.ل',
    storage: 'تخزين المواد وحراستها · د.ل',
    restart: 'إعادة تشغيل العمل · د.ل',
    pauseHint: 'مبالغ تقدّرها أنت أو مهندسك؛ لا يقترح النظام أرقامًا لها.',
    protectionFromPlan: (phase: string, amount: string) => `من خطة التوقف لمرحلة «${phase}»: ${amount} د.ل (مجموع تقديراتك للإجراءات). يمكنك تغييره.`,
    openPlan: 'فتح خطة التوقف',
    priceChangePct: 'تغير الأسعار لما يُشترى لاحقًا · %',
    priceChangeHint: 'مثل 10 لارتفاع 10% أو -5 لانخفاض 5%، أو 0 لثباتها. من -50 إلى 100. افتراضك أنت، لا توقع.',
    submit: 'حفظ الأرقام',
    submitting: 'جارٍ الحفظ…',
  },

  review: {
    pageTitle: 'مراجعة السيناريو',
    title: 'مراجعة السيناريو',
    subtitle: 'اعتماد خطة الأعمال والتمويل',
    note: 'ملاحظة المراجعة',
    stepsTitle: 'خطوات المراجعة',
    steps: {
      fundingConfirmed: 'تأكيد مصادر التمويل',
      contractsReviewed: 'مراجعة الالتزامات التعاقدية',
      siteAssessed: 'تقييم الأعمال بالموقع',
      planDecided: 'تحديد خطة التنفيذ أو التوقف',
    } satisfies Record<ReviewStep, string>,
    who: { owner: 'مالك المشروع', manager: 'مسؤول المشروع', engineer: 'المهندس المسؤول', joint: 'اعتماد مشترك' },
    ownerTicks: 'تعلّم أنت البنود بعد أن تتم في الواقع؛ النظام يسجّلها ولا يعتمدها.',
    choice: 'الطريقة المختارة',
    noChoice: 'لم تُحدَّد بعد',
    submit: 'حفظ المراجعة',
    submitting: 'جارٍ الحفظ…',
    backToComparison: 'العودة للمقارنة',
  },
} as const;

export const scenarioName = (s: Scenario, phase: string | null) =>
  s === 'finish_phase' ? decisionTextAr.overview.scenario.finish_phase(phase) : decisionTextAr.overview.scenario[s];

export const comparisonErrorsAr: Record<ComparisonErrorCode | 'too_long', string> = {
  required: 'هذا الحقل مطلوب.',
  invalid_number: 'اكتب رقمًا صحيحًا بثلاث خانات عشرية على الأكثر، مثل 200,000',
  must_be_positive: 'يجب أن يكون المبلغ أكبر من صفر.',
  too_large: 'الرقم كبير جدًا.',
  invalid_percent: 'اكتب نسبة مثل 10 أو -5 أو 12.5',
  percent_out_of_range: 'النسبة بين -50 و100.',
  unknown_choice: 'اختر من القائمة.',
  phase_more_than_remaining: 'تكلفة المرحلة لا تزيد على تكلفة الأعمال المتبقية كلها.',
  phase_cost_without_phase: 'اختر المرحلة أولًا، أو امسح تكلفتها.',
  too_long: 'النص طويل جدًا.',
};

export const decisionFailedAr: Record<DecisionFailure | 'no_project', string> = {
  not_allowed: 'لا تملك صلاحية تعديل هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  rejected: 'تعذّر الحفظ. راجع الأرقام وحاول مرة أخرى.',
  unknown_reference: 'المرحلة المختارة لا تخص هذا المشروع.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
  no_project: 'لا يوجد مشروع بعد. أنشئ مشروعك أولًا.',
};

/** Voice fill-in of «تكاليف السيناريوهات» (owner's request of 6 Dec 2026). Same wording as the other voice forms. */
export const scenarioVoiceAr = {
  button: 'قل التكاليف',
  buttonNote: 'قل كل رقم بعد اسمه، مثل: «المتبقي مئتين ألف، الحماية خمسة آلاف، التخزين ألفين، والأسعار ترتفع عشرة بالمية». نملأ ما قلته لتراجعه.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ الأرقام».',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد رقمًا أملؤه في الحقول التي لم تغيّرها. اكتب الأرقام بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الأرقام جيدًا.',
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الأرقام بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الأرقام بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الأرقام بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المال في هذا المشروع.',
  },
  fields: {
    remainingWorks: 'الأعمال المتبقية',
    materialsOnHand: 'المواد في الموقع',
    phaseId: 'المرحلة',
    phaseCost: 'تكلفة إكمال المرحلة',
    protection: 'الحماية',
    storage: 'التخزين',
    restart: 'إعادة التشغيل',
    priceChangePct: 'تغير الأسعار',
  } satisfies Record<ScenarioVoiceField, string>,
} as const;
