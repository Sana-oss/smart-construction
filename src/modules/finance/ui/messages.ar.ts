import type { ExpenseFailure } from '../application/expense-gateway';
import type { ContractErrorCode } from '../domain/contracts';
import type { ContractVoiceField, ExtraVoiceField, MovementVoiceField, PaymentVoiceField } from '../domain/money-voice';
import type { Currency } from '../domain/currency';
import type { ExpenseErrorCode, ExpenseField, ExpenseType } from '../domain/expense';
import type { ExpensePeriod } from '../domain/expense-filter';

// Arabic text for the quick-expense screens. Wording from the design file (Design/Screens, outline):
// S14.1 «مصروف سريع», S14.2 «تم حفظ المصروف», S13.1 (expense types), S07.4 (back to the dashboard).

export const expenseTextAr = {
  pageTitle: 'مصروف سريع',
  back: 'رجوع',
  requiredHint: 'الحقول المميزة بـ * مطلوبة.',
  lyd: 'د.ل',

  form: {
    title: 'مصروف سريع',
    subtitle: 'سجّل تكلفة جديدة في خطوات بسيطة',
    name: 'اسم المصروف',
    amount: 'المبلغ · د.ل',
    type: 'نوع المصروف',
    typePlaceholder: 'اختر نوع المصروف',
    phase: 'المرحلة',
    noPhase: 'غير مرتبط بمرحلة',
    payee: 'المورد أو المستفيد',
    date: 'التاريخ',
    submit: 'حفظ المصروف',
    submitting: 'جارٍ الحفظ…',
    // Receipt photo (UC-07): optional, after the six fields, so the three required answers stay at the top.
    receipt: 'صورة الفاتورة',
    receiptOptional: 'اختياري',
    receiptPick: 'التقط صورة الفاتورة أو اخترها',
    receiptChange: 'تغيير الصورة',
    receiptRemove: 'إزالة الصورة',
    receiptPreparing: 'جارٍ تجهيز الصورة…',
    receiptConverting: 'جارٍ تحويل صورة الآيفون (HEIC)…',
    receiptUploading: 'جارٍ رفع صورة الفاتورة…',
    receiptNotImage: 'هذا الملف ليس صورة.',
    receiptTooLarge: 'الصورة كبيرة جدًا (30 ميغابايت على الأكثر).',
    receiptUnreadable: 'تعذّرت قراءة الصورة. جرّب صورة أخرى.',
    receiptHeicFailed: 'تعذّر تحويل صورة HEIC في هذا المتصفح. أرسلها بصيغة JPEG أو جرّب متصفحًا آخر.',
    receiptUploadFailed: 'تعذّر رفع صورة الفاتورة. تحقق من الاتصال وحاول مرة أخرى، أو أزل الصورة واحفظ دونها.',
  },

  saved: {
    title: 'تم حفظ المصروف',
    // Shown when the same request reached the server twice (weak connection, double tap): NFR-REL-01.
    duplicate: 'هذا المصروف محفوظ من قبل، ولم يُسجَّل مرة ثانية.',
    payee: 'المورد',
    noPayee: 'غير محدد',
    status: 'حالة التسجيل',
    statusValue: 'محفوظ',
    receipt: 'صورة الفاتورة',
    receiptAttached: 'مرفقة',
    receiptNone: 'بلا صورة',
    statusNote: 'مضاف إلى مصروفات المشروع',
    toList: 'عرض المصروفات',
    another: 'إضافة مصروف آخر',
  },

  // Expenses list. Wording from the design: S13.1 (list), S13.3 (empty state).
  list: {
    pageTitle: 'المصروفات',
    title: 'المصروفات',
    monthTotal: 'مصروفات هذا الشهر',
    allTotal: 'إجمالي المصروفات',
    startHint: 'ابدأ بإضافة أول مصروف',
    emptyTitle: 'لا توجد مصروفات بعد',
    emptyBody: 'سجّل الإنفاق لتتابع تكلفة المشروع وتقارنها بالميزانية.',
    emptySubtitle: 'لا توجد عمليات مسجلة لهذا المشروع',
    addFirst: 'إضافة أول مصروف',
    add: 'مصروف سريع',
    noTitle: 'مصروف بلا اسم',
    receipt: 'الفاتورة',
    receiptLabel: (title: string) => `صورة فاتورة: ${title}`,
    /** Each row opens its expense (decision of 19 Nov 2026). */
    openLabel: (title: string) => `فتح المصروف: ${title}`,
    updated: 'حُفظ التعديل، وسُجّل في سجل التدقيق.',
    deleted: 'حُذف المصروف، وبقي أثره في سجل التدقيق.',
    /** Shown when the project has more expenses than the list shows (EXPENSE_LIST_LIMIT). */
    olderHidden: (shown: number, total: number) => `يُعرض آخر ${shown} مصروفًا من ${total}. استخدم «التصفية والبحث» للوصول إلى الأقدم.`,
  },

  // Filter (design S13.2 «تصفية المصروفات») and the list's quick link «التصفية والبحث» (S13.1).
  filter: {
    pageTitle: 'تصفية المصروفات',
    title: 'تصفية المصروفات',
    subtitle: 'حدد النطاق المطلوب عرضه',
    search: 'بحث باسم المصروف أو المورد',
    period: 'الفترة',
    phase: 'المرحلة',
    allPhases: 'كل المراحل',
    type: 'نوع المصروف',
    allTypes: 'كل الأنواع',
    apply: 'تطبيق التصفية',
    clear: 'مسح التصفية',
    open: 'التصفية والبحث',
    openNote: 'بالاسم أو المورد أو الفترة أو المرحلة أو النوع',
    resultsTotal: 'مجموع النتائج',
    resultsSubtitle: (project: string) => `${project} · نتائج التصفية`,
    noResults: 'لا توجد مصروفات تطابق التصفية',
    noResultsHint: 'غيّر شروط التصفية أو امسحها لعرض كل المصروفات.',
    searchFor: (text: string) => `«${text}»`,
  },

  // Edit and delete one expense (decision of 19 Nov 2026). No design screen yet: built from S14.1's fields.
  edit: {
    pageTitle: 'تعديل المصروف',
    title: 'تعديل المصروف',
    subtitle: 'كل تعديل يُحفظ في سجل التدقيق مع القيم السابقة',
    submit: 'حفظ التعديل',
    submitting: 'جارٍ الحفظ…',
    receipt: 'صورة الفاتورة',
    receiptOpen: 'عرض صورة الفاتورة',
    receiptNone: 'لا توجد صورة فاتورة لهذا المصروف.',
    receiptFixed: 'لا تتغيّر الصورة من هنا.',
  },
  remove: {
    start: 'حذف المصروف',
    title: 'حذف هذا المصروف؟',
    body: 'سيُحذف المصروف من القائمة والمجاميع، وتُحذف صورة فاتورته إن وُجدت. تبقى قيمه في سجل التدقيق. لا يمكن التراجع عن الحذف.',
    confirm: 'نعم، احذف المصروف',
    deleting: 'جارٍ الحذف…',
    cancel: 'إلغاء',
  },
} as const;

/** The expenses report (FR-FIN-05; no design screen, built from the design's components, decision of 21 Nov 2026). */
export const reportTextAr = {
  pageTitle: 'تقرير المصروفات',
  title: 'تقرير المصروفات',
  subtitle: 'حسب المرحلة ونوع المصروف',
  period: 'الفترة',
  show: 'عرض التقرير',
  total: (period: string) => `مجموع المصروفات · ${period}`,
  byType: 'حسب نوع المصروف',
  byPhase: 'حسب المرحلة',
  unspecified: 'غير محدد',
  noPhase: 'مصروفات بلا مرحلة',
  noPhaseNote: 'سُجّلت دون ربطها بمرحلة',
  nothing: 'لا مصروفات',
  allocated: (amount: string) => `المخصص: ${amount} د.ل`,
  noAllocation: 'بلا مخصص',
  usedPct: (pct: number) => `${pct}% من المخصص`,
  over: 'تجاوز المخصص بأكثر من 10%',
  planNote: 'المقارنة بالمخصص تظهر مع «كل الفترات» فقط، لأن مخصص المرحلة يغطي المشروع كله لا شهرًا بعينه.',
  deviationNote: 'التنبيه حين يزيد مصروف المرحلة على مخصصها بأكثر من 10%. هذه نسبة مؤقتة (القرار D5).',
  before: (amount: string) => `لا يشمل التقرير المصروف قبل التطبيق (${amount} د.ل)، لأنه غير مسجّل بمراحل ولا بتواريخ.`,
  open: 'تقرير المصروفات',
  openNote: 'حسب المرحلة والنوع، ومقارنة المخطط بالفعلي',
  backToList: 'العودة للمصروفات',
  // A period between two dates, both included (owner's decision of 21 Nov 2026).
  customFrom: 'من تاريخ',
  customTo: 'إلى تاريخ',
  customHint: 'تُستعمل التواريخ مع «فترة محددة»، وتدخل البداية والنهاية في التقرير.',
  periodError: {
    dates_required: 'اختر تاريخ البداية وتاريخ النهاية معًا. هذا التقرير لكل الفترات.',
    dates_reversed: 'تاريخ النهاية قبل تاريخ البداية. هذا التقرير لكل الفترات.',
  },
  periodErrorList: {
    dates_required: 'اختر تاريخ البداية وتاريخ النهاية معًا. القائمة لكل الفترات.',
    dates_reversed: 'تاريخ النهاية قبل تاريخ البداية. القائمة لكل الفترات.',
  },
  // Print and CSV.
  print: 'طباعة',
  csv: 'تنزيل CSV',
  printedOn: (date: string) => `طُبع في ${date}`,
  periodLine: (label: string) => `الفترة: ${label}`,
  /** The printed copy (owner's request of 11 Dec 2026): a letterhead with the logo, a summary, then two tables. */
  doc: {
    logoAlt: 'شعار منصة ركيزة',
    brand: 'منصة ركيزة',
    brandTagline: 'للإنشاءات الهندسية والمعمارية والمقاولات العامة',
    title: 'تقرير المصروفات',
    project: 'المشروع',
    period: 'الفترة',
    printedOn: 'تاريخ الطباعة',
    total: 'مجموع المصروفات',
    count: 'عدد المصروفات',
    byPhase: 'المصروفات حسب المرحلة',
    phase: 'المرحلة',
    countCol: 'العدد',
    allocated: 'المخصص',
    used: 'من المخصص',
    spent: 'المصروف',
    over: 'تجاوز',
    items: 'تفاصيل المصروفات',
    no: 'م',
    date: 'التاريخ',
    item: 'البيان',
    payee: 'الجهة',
    type: 'النوع',
    amount: 'المبلغ (د.ل)',
    untitled: 'مصروف',
    totalRow: 'الإجمالي',
    noItems: 'لا مصروفات في هذه الفترة.',
    footer: 'أُعدّ هذا التقرير من منصة ركيزة، والأرقام كما سجّلها المالك في التطبيق.',
  },
} as const;

/** The headings of the report's CSV file (a spreadsheet opens it in Arabic). Money columns are plain decimals, three places. */
export const reportCsvLabelsAr = {
  title: 'تقرير المصروفات',
  period: 'الفترة',
  phase: 'المرحلة',
  count: 'عدد المصروفات',
  total: 'المجموع',
  types: { materials: 'مواد', labor: 'عمالة', services: 'خدمات', unspecified: 'غير محدد' },
  allocated: 'المخصص',
  usedPct: 'المستخدم %',
  over: 'تجاوز المخصص بأكثر من 10%',
  yes: 'نعم',
  totalRow: 'الإجمالي',
} as const;

/** «الفترة» choices (design S13.2; list decided 19 Nov 2026). */
export const expensePeriodAr: Record<ExpensePeriod, string> = {
  all: 'كل الفترات',
  this_month: 'هذا الشهر',
  last_month: 'الشهر الماضي',
  last_3_months: 'آخر 3 أشهر',
  this_year: 'هذه السنة',
  custom: 'فترة محددة',
};

/** The three expense types of the design (S13.1). Keys are stored; these labels are shown. */
export const expenseTypeAr: Record<ExpenseType, string> = {
  materials: 'مواد',
  labor: 'عمالة',
  services: 'خدمات',
};

/**
 * "5 مصروفات مسجلة", with Arabic number agreement (Intl plural categories for Arabic):
 * 0 zero, 1 one, 2 two, 3–10 few, 11–99 many, 100+ other.
 */
const arPlural = new Intl.PluralRules('ar');
export function expenseCountAr(n: number): string {
  switch (arPlural.select(n)) {
    case 'zero':
      return 'لا مصروفات مسجلة';
    case 'one':
      return 'مصروف واحد مسجل';
    case 'two':
      return 'مصروفان مسجلان';
    case 'few':
      return `${n} مصروفات مسجلة`;
    case 'many':
      return `${n} مصروفًا مسجلًا`;
    default:
      return `${n} مصروف مسجل`;
  }
}

export const expenseErrorsAr: Record<ExpenseErrorCode, string> = {
  required: 'هذا الحقل مطلوب.',
  too_short: 'النص قصير جدًا.',
  too_long: 'النص طويل جدًا.',
  invalid_number: 'اكتب رقمًا صحيحًا بثلاث خانات عشرية على الأكثر، مثل 12,000 أو 250.5',
  must_be_positive: 'يجب أن يكون المبلغ أكبر من صفر.',
  too_large: 'الرقم كبير جدًا.',
  unknown_choice: 'اختر من القائمة.',
  invalid_id: 'اختر من القائمة.',
  invalid_date: 'التاريخ غير صحيح.',
  date_in_future: 'تاريخ المصروف لا يكون بعد اليوم.',
};

export const expenseFailedAr: Record<ExpenseFailure | 'no_project', string> = {
  not_allowed: 'لا تملك صلاحية تسجيل مصروف في هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  unknown_reference: 'المرحلة المختارة لا تخص هذا المشروع. اختر مرحلة أخرى.',
  rejected: 'تعذّر حفظ المصروف. راجع البيانات وحاول مرة أخرى.',
  receipt_missing: 'لم تصل صورة الفاتورة كاملة. اضغط «حفظ المصروف» مرة أخرى، أو احذف الصورة واحفظ دونها.',
  not_found: 'لم يُعثر على هذا المصروف. ربما حُذف من قبل.',
  unavailable: 'تعذّر حفظ المصروف الآن. تحقق من الاتصال ثم اضغط «حفظ المصروف» مرة أخرى: لن يُسجَّل مرتين.',
  no_project: 'لا يوجد مشروع بعد. أنشئ مشروعك أولًا.',
};

export type ExpenseFieldErrors = Partial<Record<ExpenseField, string>>;

/** Failures while editing or deleting: the same reasons, with words that fit (no «لن يُسجَّل مرتين» here). */
export const expenseChangeFailedAr: Record<ExpenseFailure | 'no_project', string> = {
  ...expenseFailedAr,
  not_allowed: 'لا تملك صلاحية تعديل مصروفات هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  rejected: 'تعذّر حفظ التعديل. راجع البيانات وحاول مرة أخرى.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
};

/**
 * Obligations and expected income. Wording from the design: S16.1 «الالتزامات والدخل», S16.2 «إضافة حركة متوقعة»,
 * S18.1 «الرصيد المتوقع بعد 30 يومًا». Slice 1 of 3.7 (19 Nov 2026).
 */
export const cashflowTextAr = {
  pageTitle: 'الالتزامات والدخل',
  title: 'الالتزامات والدخل',
  subtitle: 'متابعة السيولة خلال 30 يومًا',
  liquidity: 'السيولة الحالية',
  liquidityMissing: 'غير معروفة',
  liquidityMissingNote: 'لم يُدخل «المتاح الآن» عند إنشاء المشروع، فلا يُحسب رصيد متوقع.',
  liquidityNote: (date: string) => `المتاح حتى ${date} مطروحًا منه المصروفات المسجلة منذ ذلك اليوم`,
  windowTotals: (income: string, obligations: string) => `دخل متوقع: ${income} · التزامات: ${obligations}`,
  balance: 'الرصيد المتوقع بعد 30 يومًا',
  // Split around the amount, so the screen can keep its minus sign in place (<bdi dir="ltr">).
  shortfallBefore: (date: string) => `عجز متوقع من ${date}: ينزل الرصيد إلى`,
  shortfallAfter: 'د.ل. الدخل الذي يصل بعد موعد الالتزام لا يغطيه.',
  overdue: (n: number) => (n === 1 ? 'التزام واحد فات موعده ولم يُحذف بعد.' : `${n} التزامات فات موعدها ولم تُحذف بعد.`),
  income: 'دخل متوقع',
  obligation: 'التزام',
  expectedOn: (date: string) => `متوقع ${date}`,
  dueOn: (date: string) => `مستحق ${date}`,
  overdueTag: 'فات موعده',
  empty: 'لا التزامات ولا دخل متوقع بعد',
  emptyNote: 'سجّل ما ستدفعه وما تنتظر وصوله، لترى رصيدك خلال الثلاثين يومًا القادمة.',
  doneHint: 'حين تدفع التزامًا أو يصل دخل، احذفه من هنا. والدفع نفسه يُسجَّل مصروفًا.',
  add: 'إضافة التزام أو دخل',
  added: 'حُفظت الحركة.',
  deleted: 'حُذفت الحركة، وبقي أثرها في سجل التدقيق.',
  delete: 'حذف',
  deleteLabel: (title: string) => `حذف: ${title}`,
  deleteConfirm: (title: string) => `حذف «${title}»؟ تبقى قيمه في سجل التدقيق.`,
  // FR-DEC-05 (shown with every result of the outlook)
  disclaimer: 'الحساب تقديري ويعتمد على البيانات المدخلة، وليس نصيحة مالية.',
  /** The «رصيدك خلال 30 يومًا» chart (decision of 8 Dec 2026). */
  chart: {
    title: 'رصيدك خلال 30 يومًا',
    // \u2066…\u2069 keep a minus sign on the left of the digits inside Arabic text.
    low: (amount: string, day: string) => `أدنى رصيد: \u2066${amount}\u2069 د.ل في ${day}`,
    lowToday: (amount: string) => `أدنى رصيد: \u2066${amount}\u2069 د.ل اليوم، ولا ينزل بعده`,
    below: 'المنطقة المخطّطة تحت خط الصفر: عجز، أي التزام لا يغطيه المال المتاح في موعده.',
    how: 'يتغيّر الخط في يوم كل التزام (ينزل) أو دخل (يصعد) سجّلته، وفي اليوم نفسه يُدفع الالتزام قبل وصول الدخل.',
    zero: '0',
    nothing: 'لا التزامات ولا دخل في الأيام الثلاثين القادمة، فيبقى الرصيد كما هو.',
    step: (day: string, kind: 'income' | 'obligation', balance: string) =>
      `${day}: ${kind === 'income' ? 'دخل' : 'التزام'}، والرصيد بعده ${balance} د.ل`,
    start: (balance: string) => `اليوم: ${balance} د.ل`,
  },

  form: {
    pageTitle: 'إضافة حركة متوقعة',
    title: 'إضافة حركة متوقعة',
    subtitle: 'التزامات ودخل · لا تُسجل كمصروف مدفوع',
    kind: 'نوع الحركة',
    kindPlaceholder: 'اختر نوع الحركة',
    kinds: { income: 'دخل متوقع', obligation: 'التزام' },
    title_: 'الوصف',
    amount: 'المبلغ · د.ل',
    date: 'التاريخ المتوقع',
    party: 'المصدر أو المستفيد',
    submit: 'حفظ الحركة',
    submitting: 'جارٍ الحفظ…',
  },
} as const;

export const cashflowFailedAr: Record<ExpenseFailure | 'no_project', string> = {
  ...expenseFailedAr,
  not_allowed: 'لا تملك صلاحية تعديل التزامات هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  rejected: 'تعذّر حفظ الحركة. راجع البيانات وحاول مرة أخرى.',
  not_found: 'لم يُعثر على هذه الحركة. ربما حُذفت من قبل.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
};

/**
 * Foreign currency and the owner's reference rate (3.18, FR-FIN-04; decisions of 20 Nov 2026). No design screen: built
 * from S14.1's fields and styles. The wording says the rate is the owner's own, never an official or fetched one.
 */
export const currencyTextAr = {
  names: { USD: 'دولار أمريكي', EUR: 'يورو', TRY: 'ليرة تركية', CNY: 'يوان صيني' } satisfies Record<Currency, string>,
  section: 'دُفع بعملة أخرى',
  sectionOptional: 'اختياري',
  currency: 'العملة',
  currencyNone: 'بالدينار الليبي',
  originalAmount: (code: string) => `المبلغ بالعملة · ${code}`,
  rate: (code: string) => `سعر الصرف · د.ل لكل 1 ${code}`,
  rateHint: 'غيّره إلى السعر الذي دفعت به فعلًا؛ يُحفظ مع المصروف كما تكتبه.',
  latest: (rate: string, date: string) => `سعر الدولار في السوق الموازي: ${rate} د.ل بتاريخ ${date} (المصدر: fulus.ly).`,
  noLatest: 'اكتب السعر الذي دفعت به.',
  equivalent: 'المبلغ بالدينار',
  equivalentHint: 'يُحسب من المبلغ بالعملة × سعر الصرف، ويدخل في كل المجاميع.',
  amountFromForeign: 'يُحسب من العملة الأخرى في آخر النموذج',
  /** A rate keeps 4 decimals, not the 3 of money: its own message for «invalid_number». */
  rateInvalid: 'اكتب سعرًا مثل 7.25، بأربع خانات عشرية على الأكثر.',
  /** «1,000 USD بسعر 7.25» (ForeignNote). */
  at: 'بسعر',

} as const;

/**
 * The budget screens. Wording from the design: S15.1 «ميزانية المشروع», S15.2 «توزيع الميزانية». FR-FIN-11's warning
 * uses D5 (10%, temporary). 3.16 financial part, slice 1 (20 Nov 2026).
 */
export const budgetTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',
  overview: {
    pageTitle: 'ميزانية المشروع',
    title: 'ميزانية المشروع',
    subtitle: 'مقارنة الإنفاق بالمخصصات',
    remaining: 'المتبقي من الميزانية',
    approvedSpent: (approved: string, spent: string) => `المعتمد: ${approved} · المصروف: ${spent}`,
    overBudget: 'المصروف تجاوز الميزانية الإجمالية.',
    overPhases: (n: number) =>
      n === 1 ? 'مرحلة واحدة تجاوزت مخصصها بأكثر من 10%.' : `${n} مراحل تجاوزت مخصصاتها بأكثر من 10%.`,
    contingencyUsedUp: 'استُهلك بند الطوارئ بالأعمال الإضافية المعتمدة.',
    beyondBudget: (expected: string, beyond: string) => `التكلفة المتوقعة صارت ${expected} د.ل، أي فوق الميزانية بـ ${beyond} د.ل.`,
    rows: {
      phases: { title: 'تفصيل الميزانية حسب المراحل', note: 'مخصصات وإنفاق كل مرحلة', action: 'عرض' },
      extras: {
        title: 'الأعمال الإضافية والتغييرات',
        note: (approved: string, proposed: string) => `معتمدة ${approved} · مقترحة ${proposed} د.ل`,
        action: 'عرض',
      },
      cashflow: { title: 'الالتزامات والدخل', note: 'الدفعات القادمة ومصادر التمويل', action: 'عرض' },
      contracts: {
        title: 'العقود والدفعات',
        noteEmpty: 'سجّل عقد المقاول وجدول دفعاته',
        note: (count: string, total: string) => `${count} · بقيمة ${total} د.ل`,
        action: 'عرض',
      },
      decision: { title: 'الاستمرار أو التوقف', note: 'مراجعة السيناريو المالي', action: 'مراجعة' },
    },
    /** The «الصرف شهرًا بشهر» chart (owner's decision of 8 Dec 2026). */
    months: {
      title: 'الصرف شهرًا بشهر',
      thisMonth: (amount: string) => `هذا الشهر حتى الآن: ${amount} د.ل`,
      average: (amount: string, months: number) =>
        `متوسط ${months === 1 ? 'الشهر' : months === 2 ? 'الشهرين' : `الأشهر الـ${months}`} قبله: ${amount} د.ل للشهر`,
      unit: 'الأرقام فوق الأعمدة بالألف دينار؛ العمود المخطّط هو الشهر الحالي ولم ينتهِ.',
      recordedOnly: 'المصروفات المسجلة في التطبيق فقط؛ ما صُرف قبل التطبيق داخل في البطاقة أعلاه.',
      empty: (months: number) => `لا مصروفات مسجلة في آخر ${months} أشهر.`,
      column: (month: string, amount: string, current: boolean) => `${month}: ${amount} د.ل${current ? '، حتى الآن' : ''}`,
    },
  },
  phases: {
    pageTitle: 'توزيع الميزانية',
    title: 'توزيع الميزانية',
    subtitle: 'المخصصات حسب مراحل المشروع',
    allocated: (allocated: string, forPhases: string) => `الموزّع ${allocated} من ${forPhases} د.ل المتاحة للمراحل`,
    overAllocated: 'مجموع المخصصات أكبر من الميزانية بعد بند الطوارئ. هذا تنبيه، ويمكنك الإبقاء عليه.',
    noAllocation: 'بلا مخصص',
    spent: (amount: string) => `مصروف: ${amount} د.ل`,
    usedPct: (pct: number) => `${pct}% من المخصص`,
    notStarted: 'لم تبدأ',
    over: 'تجاوز المخصص بأكثر من 10%',
    contingency: 'احتياطي المشروع',
    contingencyNote: 'بند الطوارئ من الميزانية',
    contingencyUsed: (used: string, left: string) => `للأعمال الإضافية المعتمدة: ${used} د.ل · متبقٍ: ${left} د.ل`,
    unassigned: 'مصروفات بلا مرحلة',
    unassignedNote: 'سُجّلت دون ربطها بمرحلة',
    before: 'المصروف قبل التطبيق',
    beforeNote: 'لا يُوزَّع على المراحل',
    edit: 'تعديل التوزيع',
    backToBudget: 'العودة للميزانية',
    saved: 'حُفظ توزيع الميزانية.',
    deviationNote: 'التنبيه حين يزيد مصروف المرحلة على مخصصها بأكثر من 10%. هذه نسبة مؤقتة (القرار D5).',
    /** The allocated against spent chart (decision of 8 Dec 2026). The exact amounts stay in the list below it too. */
    chart: {
      title: 'المخصص مقابل المصروف',
      subtitle: 'الشريط الكامل هو مخصص المرحلة، والجزء الملوّن ما صُرف منه',
      overTag: 'تجاوز',
      ofAllocation: (allocated: string) => `من ${allocated} د.ل`,
      noAllocation: 'د.ل · بلا مخصص',
      rowLabel: (name: string, allocated: string | null, spent: string) =>
        `${name}: ${allocated === null ? 'بلا مخصص' : `المخصص ${allocated} د.ل`}، المصروف ${spent} د.ل`,
    },
  },
  form: {
    pageTitle: 'تعديل توزيع الميزانية',
    title: 'تعديل توزيع الميزانية',
    subtitle: 'مخصص كل مرحلة بالدينار',
    hint: (forPhases: string) => `المتاح للمراحل بعد بند الطوارئ: ${forPhases} د.ل. اترك الحقل فارغًا لمرحلة بلا مخصص.`,
    phaseLabel: (name: string) => `${name} · د.ل`,
    submit: 'حفظ التوزيع',
    submitting: 'جارٍ الحفظ…',
  },
} as const;

/**
 * Extra works and changes (FR-FIN-10; 3.16 financial part, slice 2; decisions of 20 Nov 2026). No design screen: built
 * from the design's list, card and form styles (change register).
 */
export const extrasTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',
  list: {
    pageTitle: 'الأعمال الإضافية والتغييرات',
    title: 'الأعمال الإضافية والتغييرات',
    subtitle: 'ما زاد على الخطة، بقيمته وحالته',
    approved: 'الأعمال الإضافية المعتمدة',
    contingencyLeft: (left: string) => `تُخصم من بند الطوارئ أولًا · متبقٍ منه: ${left} د.ل`,
    proposed: (amount: string) => `مقترحة بانتظار قرارك: ${amount} د.ل (لا تُحسب بعد)`,
    empty: 'لا أعمال إضافية مسجلة',
    emptyNote: 'سجّل كل عمل خارج الخطة بقيمته، واعتمده أو ارفضه، لترى أثره على الميزانية.',
    add: 'إضافة عمل إضافي',
    added: 'حُفظ العمل الإضافي.',
    edited: 'عُدّل العمل الإضافي، وبقيت قيمه السابقة في سجل التدقيق.',
    edit: 'تعديل',
    linked: 'رُبط العمل بالعقد.',
    unlinked: 'أُلغي ربط العمل بالعقد.',
    contract: 'العقد',
    noContract: 'غير مرتبط بعقد',
    link: 'حفظ الربط',
    linkLabel: (title: string) => `عقد العمل الإضافي: ${title}`,
    changed: 'حُدّثت حالة العمل الإضافي، وسُجّل التغيير في سجل التدقيق.',
    deleted: 'حُذف العمل الإضافي، وبقي أثره في سجل التدقيق.',
    approve: 'اعتماد',
    reject: 'رفض',
    delete: 'حذف',
    approveConfirm: (title: string, cost: string) => `اعتماد «${title}» بقيمة ${cost} د.ل؟ تُخصم من بند الطوارئ أولًا.`,
    rejectConfirm: (title: string) => `رفض «${title}»؟ لن يؤثر على الميزانية.`,
    deleteConfirm: (title: string) => `حذف «${title}»؟ تبقى قيمه في سجل التدقيق.`,
    actionLabel: (action: string, title: string) => `${action}: ${title}`,
  },
  status: { proposed: 'مقترحة', approved: 'معتمدة', rejected: 'مرفوضة' },
  form: {
    pageTitle: 'إضافة عمل إضافي',
    title: 'إضافة عمل إضافي',
    subtitle: 'عمل خارج الخطة أو تغيير فيها',
    titleLabel: 'الوصف',
    cost: 'القيمة · د.ل',
    date: 'التاريخ',
    phase: 'المرحلة',
    noPhase: 'غير مرتبط بمرحلة',
    contract: 'العقد',
    noContract: 'غير مرتبط بعقد',
    status: 'الحالة',
    note: 'ملاحظة',
    optional: 'اختياري',
    submit: 'حفظ العمل',
    submitting: 'جارٍ الحفظ…',
  },
  edit: {
    pageTitle: 'تعديل عمل إضافي',
    title: 'تعديل عمل إضافي',
    subtitle: 'تبقى القيم السابقة في سجل التدقيق',
    submit: 'حفظ التعديل',
    confirmNeeded: 'هذا عمل معتمد: تغيير قيمته أو حالته يغيّر ما يُخصم من بند الطوارئ وما يُتوقع للمشروع.',
    confirm: 'أفهم ذلك وأريد الحفظ',
  },
} as const;

/**
 * Contracts and the payment schedule (design S17.1, S17.2; FR-FIN-08, FR-FIN-09; 3.16 contractual part, slice 1).
 * The forms have no design screen: built from the design's form fields and list styles (change register). The wording
 * never imposes a retention percentage (D9) and never says a payment is approved by an engineer (not built, owner's
 * decision of 21 Nov 2026).
 */
export const contractErrorsAr = {
  ...expenseErrorsAr,
  retained_exceeds_amount: 'المبلغ المحتجز لا يزيد على قيمة الدفعة.',
} as const satisfies Record<ContractErrorCode, string>;

export const contractFailedAr: Record<ExpenseFailure | 'no_project', string> = {
  ...expenseFailedAr,
  not_allowed: 'لا تملك صلاحية تعديل عقود هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  unknown_reference: 'المرحلة أو العقد المختار لا يخص هذا المشروع. اختر من القائمة.',
  rejected: 'تعذّر الحفظ. راجع البيانات وحاول مرة أخرى.',
  not_found: 'لم يُعثر على العقد أو الدفعة. ربما حُذفا من قبل.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
};

/** «عقد واحد» / «عقدان» / «3 عقود» / «11 عقدًا»: Arabic counts agree with the number. */
export const contractCountAr = (n: number): string => {
  if (n === 0) return 'لا عقود مسجلة';
  if (n === 1) return 'عقد واحد مسجل';
  if (n === 2) return 'عقدان مسجلان';
  if (n <= 10) return `${n} عقود مسجلة`;
  return `${n} عقدًا مسجلًا`;
};

export const contractsTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',
  optional: 'اختياري',
  list: {
    pageTitle: 'العقود والدفعات',
    title: 'العقود والدفعات',
    empty: 'لا عقود مسجلة',
    emptyNote: 'سجّل عقد المقاول بقيمته، ثم جدول دفعاته المرتبطة بمراحل المشروع.',
    context: 'الدفعات مرتبطة بمراحل استحقاق يراجعها المسؤول عن المشروع.',
    contractor: (name: string) => `المقاول: ${name}`,
    paidRemaining: (paid: string, remaining: string) => `المدفوع: ${paid} · المتبقي: ${remaining}`,
    add: 'إضافة عقد',
    added: 'حُفظ العقد.',
    deleted: 'حُذف العقد ودفعاته، وبقيت قيمها في سجل التدقيق.',
  },
  detail: {
    pageTitle: 'العقد',
    contractValue: 'قيمة العقد',
    paidRemaining: (paid: string, remaining: string) => `المدفوع: ${paid} · المتبقي: ${remaining}`,
    scope: 'نطاق العقد',
    cleanup: 'بند النظافة',
    cleanupNone: 'لم يُتفق عليه بعد',
    copy: 'نسخة العقد',
    copyNone: 'لم تُربط وثيقة',
    view: 'عرض',
    schedule: 'جدول الدفعات',
    noPayments: 'لا دفعات في الجدول بعد',
    noPaymentsNote: 'أضف كل دفعة اتفقتما عليها، بمبلغها والمرحلة التي تستحق بعدها.',
    unscheduled: 'باقي الدفعات',
    unscheduledNote: 'وفق جدول العقد',
    scheduleExceeds: (over: string) => `مجموع الدفعات أكبر من قيمة العقد بـ ${over} د.ل. هذا تنبيه، ويمكنك الإبقاء عليه.`,
    retainedTotal: (retained: string) => `المحتجز في الجدول: ${retained} د.ل · يُفرج عنه بعد التسليم`,
    paymentNote: (stage: string, phase: string | null, retained: string | null) =>
      [stage, phase ? `بعد مرحلة «${phase}»` : 'غير مرتبطة بمرحلة', retained ? `محتجز ${retained} د.ل` : null].filter(Boolean).join(' · '),
    addPayment: 'إضافة دفعة',
    contractAdded: 'حُفظ العقد. أضف دفعاته إلى الجدول.',
    contractUpdated: 'حُفظ تعديل العقد. وبقيت قيمه القديمة في سجل التدقيق.',
    paymentUpdated: 'حُفظ تعديل الدفعة. وبقيت قيمها القديمة في سجل التدقيق.',
    editContract: 'تعديل العقد',
    editPayment: 'تعديل',
    extras: 'أعمال إضافية مرتبطة',
    extrasNote: (approved: string, proposed: string) => `معتمدة ${approved} · مقترحة ${proposed} د.ل`,
    extrasNoteEmpty: 'لا أعمال إضافية مرتبطة بهذا العقد',
    extrasHint: 'لا تغيّر قيمة العقد ولا المتبقي منه: الأعمال المعتمدة تُحسب في الميزانية من بند الطوارئ.',
    paymentAdded: 'حُفظت الدفعة في الجدول.',
    paymentDeleted: 'حُذفت الدفعة، وبقيت قيمتها في سجل التدقيق.',
    delete: 'حذف',
    deleteContract: 'حذف العقد',
    deleteContractConfirm: (title: string) => `حذف «${title}» مع كل دفعاته؟ تبقى قيمها في سجل التدقيق.`,
    deletePaymentConfirm: (title: string) => `حذف الدفعة «${title}»؟ تبقى قيمتها في سجل التدقيق.`,
    actionLabel: (action: string, title: string) => `${action}: ${title}`,
    notFound: 'لم يُعثر على هذا العقد. ربما حُذف من قبل.',
  },
  form: {
    pageTitle: 'إضافة عقد',
    title: 'إضافة عقد',
    subtitle: 'عقد مقاول وقيمته ونطاقه',
    titleLabel: 'عنوان العقد',
    titleHint: 'مثل: عقد الهيكل الخرساني',
    contractor: 'المقاول',
    value: 'قيمة العقد · د.ل',
    scope: 'نطاق العقد',
    cleanup: 'بند النظافة',
    cleanupHint: 'من يزيل المخلفات وعلى حساب من',
    copy: 'نسخة العقد',
    noCopy: 'بلا نسخة الآن',
    copyHint: 'اختر وثيقة نوعها «عقد» رفعتَها من صفحة الوثائق.',
    submit: 'حفظ العقد',
    submitting: 'جارٍ الحفظ…',
  },
  editForm: {
    pageTitle: 'تعديل العقد',
    title: 'تعديل العقد',
    subtitle: 'يُسجَّل كل تعديل في سجل التدقيق بقيمته القديمة',
    titleLabel: 'عنوان العقد',
    titleHint: 'مثل: عقد الهيكل الخرساني',
    contractor: 'المقاول',
    value: 'قيمة العقد · د.ل',
    scope: 'نطاق العقد',
    cleanup: 'بند النظافة',
    cleanupHint: 'من يزيل المخلفات وعلى حساب من',
    copy: 'نسخة العقد',
    noCopy: 'بلا نسخة الآن',
    copyHint: 'اختر وثيقة نوعها «عقد» رفعتَها من صفحة الوثائق.',
    submit: 'حفظ التعديل',
    submitting: 'جارٍ الحفظ…',
  },
  editPaymentForm: {
    pageTitle: 'تعديل الدفعة',
    title: 'تعديل الدفعة',
    subtitle: (contract: string) => `في جدول «${contract}»`,
    submit: 'حفظ التعديل',
    paid: 'هذه الدفعة مدفوعة، فلا تُعدَّل: ما دُفع حقيقة. تراجع عن السداد أولًا من صفحة الدفعة إن أردت تعديلها.',
  },
  paymentForm: {
    pageTitle: 'إضافة دفعة',
    title: 'إضافة دفعة',
    subtitle: (contract: string) => `إلى جدول «${contract}»`,
    titleLabel: 'اسم الدفعة',
    titleHint: 'مثل: الدفعة الأولى',
    amount: 'قيمة الدفعة · د.ل',
    phase: 'تستحق بعد المرحلة',
    noPhase: 'غير مرتبطة بمرحلة (مثل بداية الأعمال)',
    retained: 'الجزء المحتجز · د.ل',
    retainedHint: 'اتفقتما عليه أنت والمقاول، ويُفرج عنه بعد التسليم. اتركه فارغًا إن لم يُتفق على احتجاز.',
    submit: 'حفظ الدفعة',
    submitting: 'جارٍ الحفظ…',
  },
} as const;

/**
 * Paying an installment (design S17.3, FR-FIN-09; slice 2). The design's «اعتماد المهندس» step is NOT built (no engineer
 * accounts, owner's decision of 21 Nov 2026). Warnings never block (D2): they list what is missing and ask.
 */
export const settleErrorsAr = {
  invalid_date: 'التاريخ غير صحيح.',
  date_in_future: 'التاريخ لا يكون بعد اليوم.',
  before_paid: 'تاريخ الإفراج لا يسبق تاريخ الدفع.',
  unknown_choice: 'اختر من القائمة.',
} as const;

export const settleFailedAr: Record<ExpenseFailure | 'no_project' | 'already_paid' | 'not_paid' | 'already_released' | 'nothing_retained' | 'not_released', string> = {
  ...contractFailedAr,
  already_paid: 'هذه الدفعة مدفوعة من قبل.',
  not_paid: 'هذه الدفعة غير مدفوعة.',
  already_released: 'أُفرج عن المحتجز من قبل. تراجع عن الإفراج أولًا إن أردت التراجع عن السداد.',
  nothing_retained: 'لا مبلغ محتجز على هذه الدفعة.',
  not_released: 'لم يُفرَج عن المحتجز بعد.',
};

export const settleTextAr = {
  back: 'العودة للعقد',
  lyd: 'د.ل',
  pageTitle: 'تفاصيل الدفعة',
  contractLine: (contract: string, payment: string) => `${contract} · ${payment}`,
  amount: 'قيمة الدفعة',
  paidNow: (cash: string) => `يُحوَّل الآن: ${cash} د.ل`,
  disclaimer: 'لا تُعتبر الدفعة مدفوعة إلا بعد توثيق الدفع. النظام يوثّق ولا يمنع.',
  gap: { phase_not_done: 'المرحلة لم تُنجَز بعد', phase_without_photo: 'لا صورة موثّقة للمرحلة' } as const,
  due: {
    title: 'شرط الاستحقاق',
    notTied: ['غير مرتبطة بمرحلة', 'لا شرط استحقاق عليها'],
    due: ['مستحقة', 'المرحلة منجزة وعليها صور'],
    waiting: (gaps: string) => ['بانتظار اعتماد المرحلة', gaps],
  },
  transfer: {
    title: 'تأكيد التحويل',
    unpaid: ['غير مدفوعة', 'لم يُوثَّق دفعها بعد'],
    paid: (date: string) => ['مدفوعة', `وُثّق دفعها في ${date}`],
  },
  retained: {
    title: 'الجزء المحتجز',
    held: (amount: string) => ['محتجز', `${amount} د.ل حتى التسليم`],
    released: (amount: string, date: string) => ['أُفرج عنه', `${amount} د.ل في ${date}`],
  },
  stage: {
    scheduled: 'مجدولة',
    due: 'مستحقة',
    waiting: 'بانتظار اعتماد المرحلة',
    paid: 'مدفوعة',
    paidHeld: (retained: string) => `مدفوعة · محتجز ${retained} د.ل`,
  },
  notice: {
    paid: 'وُثّق الدفع وسُجّل مصروف واحد.',
    paidNoExpense: 'وُثّق الدفع. الدفعة كلها محتجزة، فلا مصروف الآن.',
    released: 'أُفرج عن المحتجز وسُجّل مصروفه.',
    undonePaid: 'تراجعتَ عن السداد: عادت الدفعة غير مدفوعة وحُذف مصروفها، وبقي أثر ذلك في سجل التدقيق.',
    undoneRelease: 'تراجعتَ عن الإفراج: حُذف مصروفه، وبقي أثر ذلك في سجل التدقيق.',
  },
  payForm: {
    title: 'تأكيد السداد',
    date: 'تاريخ التحويل',
    type: 'نوع المصروف',
    typeHint: 'يُسجَّل مصروف واحد بهذا النوع.',
    notDueTitle: 'الدفعة غير مستحقة بعد',
    notDueNote: 'يمكنك الدفع مع ذلك، فالقرار لك. سيُسجَّل في سجل التدقيق ما كان ناقصًا.',
    confirm: 'أعلم أن الدفعة غير مستحقة بعد، وأؤكد السداد',
    needsConfirm: 'اضغط على خانة التأكيد أولًا.',
    submit: 'تأكيد السداد',
    submitting: 'جارٍ الحفظ…',
  },
  releaseForm: {
    title: 'الإفراج عن المحتجز',
    note: (amount: string) => `يُسجَّل مصروف ثانٍ بقيمة ${amount} د.ل. لا نسبة ولا موعد يفرضهما النظام: الاتفاق بينك وبين المقاول.`,
    date: 'تاريخ الإفراج',
    type: 'نوع المصروف',
    notDoneTitle: 'لم تُنجَز كل المراحل بعد',
    notDoneNote: 'الإفراج يكون عادةً بعد التسليم. يمكنك المتابعة، وسيُسجَّل في التدقيق.',
    confirm: 'أعلم أن المراحل لم تنتهِ، وأؤكد الإفراج',
    needsConfirm: 'اضغط على خانة التأكيد أولًا.',
    submit: 'تأكيد الإفراج',
    submitting: 'جارٍ الحفظ…',
  },
  undo: {
    payment: 'تراجع عن السداد',
    paymentConfirm: (title: string) => `التراجع عن سداد «${title}»؟ يُحذف مصروفه وتعود غير مدفوعة، ويبقى أثره في سجل التدقيق.`,
    release: 'تراجع عن الإفراج',
    releaseConfirm: (title: string) => `التراجع عن الإفراج عن محتجز «${title}»؟ يُحذف مصروفه، ويبقى أثره في سجل التدقيق.`,
    actionLabel: (action: string, title: string) => `${action}: ${title}`,
  },
} as const;

// Quick expense with no signal and «حالة المزامنة» (3.20; design S33.1; owner's decisions of 23 Nov 2026).
export const offlineTextAr = {
  /** On the quick-expense form. */
  waitingHint: (n: number) => (n === 1 ? 'مصروف واحد محفوظ على الجهاز بانتظار الاتصال.' : `${n} مصروفات محفوظة على الجهاز بانتظار الاتصال.`),
  queued: {
    title: 'حُفظ على الجهاز',
    note: 'لا يوجد اتصال الآن. سيُرسل المصروف تلقائيًا عند عودة الاتصال، ولن يُسجَّل مرتين.',
    withReceipt: 'مع صورة الفاتورة',
    receiptNotKept: 'حُفظ المصروف دون صورة الفاتورة: لم يتسع الجهاز لحفظها.',
    another: 'إضافة مصروف آخر',
    status: 'حالة المزامنة',
  },
  /** S33.1 */
  pageTitle: 'حالة المزامنة',
  title: 'حالة المزامنة',
  subtitle: 'المصروفات المحفوظة على هذا الجهاز',
  offline: 'بانتظار الاتصال',
  online: 'متصل',
  changes: (n: number) => (n === 0 ? 'لا تغييرات معلقة' : n === 1 ? 'تغيير واحد' : n === 2 ? 'تغييران' : `${n} تغييرات`),
  lastSync: (when: string | null) => (when ? `آخر مزامنة ناجحة: ${when}` : 'لم تتم مزامنة على هذا الجهاز بعد'),
  waiting: 'معلق',
  savedOnDevice: 'محفوظ على الجهاز',
  withReceipt: 'مع صورة الفاتورة',
  refused: 'مرفوض',
  refusedCount: 'تعارضات البيانات',
  noRefused: 'لا توجد تعارضات مسجلة',
  refusedNote: (n: number) => (n === 1 ? 'مصروف واحد رفضه الخادم' : `${n} مصروفات رفضها الخادم`),
  reason: {
    invalid: 'البيانات لم تعد صحيحة (مثل التاريخ أو المبلغ).',
    not_allowed: 'لم تعد تملك صلاحية تسجيل مصروف في هذا المشروع.',
    unknown_reference: 'المرحلة المختارة لم تعد في هذا المشروع.',
    rejected: 'رفض الخادم المصروف.',
  },
  reenter: 'احذفه وأعد إدخاله إن لزم.',
  empty: 'لا مصروفات محفوظة على هذا الجهاز',
  emptyNote: 'حين ينقطع الاتصال يُحفظ المصروف السريع هنا، ويُرسل تلقائيًا عند عودته.',
  sendNow: 'إرسال الآن',
  sending: 'جارٍ الإرسال…',
  delete: 'حذف',
  deleteLabel: (title: string) => `حذف ${title}`,
  deleteConfirm: (title: string) => `حذف «${title}» من هذا الجهاز؟ لن يُرسل.`,
  back: 'العودة للوحة المشروع',
  context: 'تُرسل التغييرات تلقائيًا بعد عودة الاتصال، وتظهر نتيجة كل منها هنا.',
  attempts: (n: number) => (n === 0 ? '' : `محاولات: ${n}`),
} as const;

// Voice fill-in of the quick expense (owner's decisions of 27 Nov 2026). The system proposes; the owner reviews and saves.
export const voiceTextAr = {
  button: 'قل المصروف',
  buttonNote: 'تكلّم وسنملأ الحقول الفارغة لتراجعها',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ المصروف».',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  // A date said but after today: the expense is recorded on the day it was paid (28 Nov 2026). "YYYY-MM-DD" shown as dd/mm/yyyy.
  futureDate: (iso: string) =>
    `التاريخ الذي قلته (${iso.split('-').reverse().join('/')}) لم يأتِ بعد، والمصروف يُسجَّل بيوم دفعه، فتركتُ التاريخ كما هو. غيّره إن دُفع في يوم آخر.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  fields: {
    title: 'اسم المصروف',
    amount: 'المبلغ',
    expenseType: 'النوع',
    phaseId: 'المرحلة',
    payee: 'المورد',
    paidOn: 'التاريخ',
    currency: 'العملة',
    originalAmount: 'المبلغ بالعملة الأخرى',
  },
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المصروفات في هذا المشروع.',
  },
} as const;

// Voice fill-in of four money forms (owner's request of 6 Dec 2026; as «قل المصروف»).

export const movementVoiceAr = {
  button: 'قل الحركة',
  buttonNote: 'مثل: «وصلني تحويل 5000 دينار من أخي اليوم» أو «قسط المصرف ألفين بكرة». نملأ الحقول الفارغة لتراجعها.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ الحركة».',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المال في هذا المشروع.',
  },
  fields: {
    kind: 'النوع',
    title: 'الوصف',
    amount: 'المبلغ',
    date: 'التاريخ',
    party: 'الجهة',
  } satisfies Record<MovementVoiceField, string>,
} as const;

export const contractVoiceAr = {
  button: 'قل العقد',
  buttonNote: 'مثل: «عقد السباكة مع المقاول علي بخمسين ألف». نملأ الحقول الفارغة لتراجعها.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ العقد».',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المال في هذا المشروع.',
  },
  fields: {
    title: 'اسم العقد',
    contractor: 'المقاول',
    value: 'قيمة العقد',
    scope: 'النطاق',
  } satisfies Record<ContractVoiceField, string>,
} as const;

export const paymentVoiceAr = {
  button: 'قل الدفعة',
  buttonNote: 'مثل: «الدفعة الأولى عشرين ألف بعد الأساسات، محجوز ألفين». نملأ الحقول الفارغة لتراجعها.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ الدفعة».',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المال في هذا المشروع.',
  },
  fields: {
    title: 'اسم الدفعة',
    amount: 'المبلغ',
    retained: 'المحجوز',
    phaseId: 'المرحلة',
  } satisfies Record<PaymentVoiceField, string>,
} as const;

export const extraVoiceAr = {
  button: 'قل العمل الإضافي',
  buttonNote: 'مثل: «زدنا شرفة بتلات آلاف ووافقنا أمس». نملأ الحقول الفارغة لتراجعها.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ العمل».',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المال في هذا المشروع.',
  },
  futureDate: (iso: string) =>
    `التاريخ الذي قلته (${iso.split('-').reverse().join('/')}) لم يأتِ بعد، والعمل الإضافي يُسجَّل بيوم اقتراحه أو الموافقة عليه، فتركتُ التاريخ كما هو.`,
  fields: {
    title: 'العمل',
    cost: 'التكلفة',
    status: 'الحالة',
    phaseId: 'المرحلة',
    occurredOn: 'التاريخ',
    note: 'ملاحظة',
  } satisfies Record<ExtraVoiceField, string>,
} as const;
