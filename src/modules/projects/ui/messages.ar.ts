import type { SetupErrorCode, SetupField } from '../domain/project-setup';
import type { NewTaskErrorCode, TaskStatus } from '../domain/tasks';
import type { TaskVoiceField } from '../domain/task-voice';
import type { TaskFailure } from '../application/tasks';
import type { PhaseStatus } from '../domain/phase-plan';
import type { PhaseScheduleErrorCode } from '../domain/phase-schedule';

// Arabic text for the first-project wizard and the project summary.
// Design: teammate's v2 screens S02.1, S02.2, S02.3, S02.5 (S02.4 "project team" deferred, decision 14 Nov).

export const wizardTextAr = {
  back: 'رجوع',
  stepOf: (step: number, total: number) => `الخطوة ${step} من ${total}`,
  progress: (pct: number) => `الإنجاز ${pct}%`,
  requiredHint: 'الحقول المميزة بـ * مطلوبة.',

  details: {
    title: 'بيانات المشروع',
    subtitle: 'إعداد مشروعك الأول',
    name: 'اسم المشروع',
    city: 'المدينة',
    cityPlaceholder: 'اختر المدينة',
    cityOther: 'أخرى',
    otherCity: 'اسم المدينة',
    projectType: 'نوع المشروع',
    typeNew: 'بناء جديد',
    typeAddFloor: 'إضافة طابق',
    area: 'مساحة البناء · م²',
    areaHelper: 'مجموع مساحة كل الطوابق التي ستُبنى. في إضافة طابق: مساحة الطابق الجديد فقط.',
    next: 'التالي: خطة المراحل',
  },

  phases: {
    title: 'خطة المراحل',
    subtitle: 'اختر المرحلة التي وصلت إليها',
    done: 'مكتملة',
    notFinished: 'لم تكتمل',
    // Solution B (16 Nov): earlier phases start as finished; the owner unticks the ones that are not.
    earlierTitle: 'المراحل السابقة',
    earlierHelper: 'أزل العلامة عن أي مرحلة لم تكتمل بعد.',
    finishedCheck: (name: string) => `اكتملت مرحلة «${name}»`,
    current: 'الحالية',
    later: 'لاحقًا',
    unreviewedNote: 'قائمة المراحل مقترحة ولم يراجعها مهندس بعد. يمكنك تعديل الأسماء والترتيب لاحقًا.',
    chooseCurrent: 'اختر المرحلة الحالية.',
    next: 'التالي: الميزانية',
  },

  budget: {
    title: 'ميزانية المشروع',
    subtitle: 'تقدير أولي قابل للتعديل',
    total: 'الميزانية الإجمالية · د.ل',
    availableNow: 'المبلغ المتاح حاليًا · د.ل',
    availableHelper: 'ما لديك الآن من مال للمشروع. يُحفظ بتاريخ اليوم، وتحدّثه أنت متى شئت.',
    spentBefore: 'المصروف قبل استخدام التطبيق · د.ل',
    contingency: 'نسبة الطوارئ %',
    contingencyHelper: 'مبلغ احتياطي من الميزانية للمفاجآت. 10% اقتراح يمكنك تغييره، وليست قاعدة هندسية.',
    overBudget: 'المصروف السابق أكبر من الميزانية الإجمالية. يمكنك المتابعة، وستُطلب منك الموافقة في الخطوة الأخيرة.',
    next: 'التالي: مراجعة الإعداد',
  },

  review: {
    title: 'مشروعك جاهز',
    subtitle: 'راجع التفاصيل',
    projectName: 'اسم المشروع',
    area: (m2: string) => `${m2} م²`,
    currentPhase: 'المرحلة الحالية',
    phaseOf: (pos: number, total: number) => `${pos} من ${total}`,
    totalBudget: 'الميزانية الإجمالية',
    inLyd: 'بالدينار الليبي',
    spentBefore: 'المصروف السابق',
    team: 'فريق المشروع',
    teamLater: 'يمكن إضافة الأعضاء لاحقًا',
    teamOwner: 'مالك',
    // FR-PRJ-02. Warning text; to be reviewed by the project's engineer (engineering content).
    addFloorWarning:
      'مشروع إضافة طابق: قبل بدء أعمال الطابق الجديد يجب أن يقيّم مهندس إنشائي قدرة المبنى الحالي على تحمّله. هذا تنبيه، ويمكنك إنشاء المشروع الآن. النظام ينبّه ولا يعتمد السلامة.',
    overBudgetConfirm: 'أؤكد أن المصروف السابق أكبر من الميزانية الإجمالية، وأريد المتابعة.',
    overBudgetNeeded: 'المصروف السابق أكبر من الميزانية. أكّد المتابعة أولًا.',
    create: 'فتح لوحة المشروع',
    creating: 'جارٍ إنشاء المشروع…',
    edit: 'تعديل البيانات',
    incomplete: 'بعض البيانات ناقصة. راجع الخطوات السابقة.',
  },
} as const;

export const setupErrorsAr: Record<SetupErrorCode, string> = {
  required: 'هذا الحقل مطلوب.',
  too_short: 'النص قصير جدًا.',
  too_long: 'النص طويل جدًا.',
  invalid_number: 'اكتب رقمًا صحيحًا، مثل 450,000 أو 240.5',
  must_be_positive: 'يجب أن يكون أكبر من صفر.',
  percent_out_of_range: 'النسبة بين 0 و100، برقمين عشريين على الأكثر.',
  too_large: 'الرقم كبير جدًا.',
  unknown_choice: 'اختر من القائمة.',
};

export const createFailedAr = {
  too_many_projects: 'وصلت الحد الأقصى: خمسة مشاريع نشطة. أرشف مشروعًا من «مشاريعي» ثم أضف الجديد.',
  not_signed_in: 'انتهت الجلسة. سجّل الدخول من جديد.',
  unavailable: 'تعذّر إنشاء المشروع. حاول مرة أخرى.',
} as const;

export type SetupFieldErrors = Partial<Record<SetupField, string>>;

// ---------------------------------------------------------------------------------------------------------------
// Phases screen (FR-PRJ-03). Design: S09.1 «مراحل المشروع». Status words from the design (S09.1, S02.2).


export const phaseStatusAr: Record<PhaseStatus, string> = {
  not_started: 'لم تبدأ',
  in_progress: 'قيد التنفيذ',
  closing: 'قيد الإغلاق',
  done: 'مكتملة',
  blocked: 'معلقة',
};

/**
 * "3 أيام", with Arabic number agreement (Intl plural categories for Arabic):
 * 1 one, 2 two, 3–10 few, 11–99 many, 100+ other.
 */
const arPlural = new Intl.PluralRules('ar');
export function daysAr(n: number): string {
  switch (arPlural.select(n)) {
    case 'one':
      return 'يوم واحد';
    case 'two':
      return 'يومان';
    case 'few':
      return `${n} أيام`;
    case 'many':
      return `${n} يومًا`;
    default:
      return `${n} يوم`;
  }
}

export const phasesTextAr = {
  pageTitle: 'مراحل المشروع',
  title: 'مراحل المشروع',
  back: 'رجوع',
  subtitle: (project: string, current: string | null) => (current ? `${project} · المرحلة الحالية: ${current}` : project),
  doneCard: 'المراحل المكتملة',
  doneOf: (done: number, total: number) => `${done} من ${total}`,
  lateCount: (n: number) => (n === 0 ? 'لا مراحل متأخرة' : n === 1 ? 'مرحلة واحدة متأخرة' : n === 2 ? 'مرحلتان متأخرتان' : `${n} مراحل متأخرة`),
  current: 'المرحلة الحالية',
  planned: (from: string | null, to: string | null) =>
    from && to ? `المخطط: ${from} – ${to}` : from ? `البدء المخطط: ${from}` : to ? `الانتهاء المخطط: ${to}` : 'بلا تواريخ مخططة',
  // Delay (FR-PRJ-03: the difference between planned and actual dates).
  delay: {
    unknown: '—',
    onTime: 'في الموعد',
    lateNow: (days: string) => `متأخرة · ${days}`,
    lateDone: (days: string) => `تأخرت · ${days}`,
    early: (days: string) => `مبكرة · ${days}`,
  },
  edit: 'تعديل',
  note: 'التأخير هو الفرق بين التاريخ المخطط والفعلي. أضف التواريخ من «تعديل» لكل مرحلة.',

  form: {
    subtitle: 'الحالة والتواريخ',
    status: 'حالة المرحلة',
    plannedStart: 'بداية مخططة',
    plannedEnd: 'نهاية مخططة',
    actualStart: 'بداية فعلية',
    actualEnd: 'نهاية فعلية',
    plannedTitle: 'المخطط',
    actualTitle: 'الفعلي',
    actualHelper: 'ما حدث فعلًا، فلا يكون بعد اليوم.',
    closingNote: 'عند اختيار «مكتملة» يراجع النظام العيوب المفتوحة وقائمة التسليم وجرد المواد، وينبّهك إن نقص شيء دون أن يمنعك.',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    gateTitle: 'قائمة جاهزية المشروع لم تكتمل',
    gateNote: 'بدء المرحلة الآن ممكن، لكن هذه البنود ناقصة أو لم تُراجَع بعد:',
    gateConfirm: 'أؤكد بدء المرحلة رغم النقص (يُسجَّل تأكيدي)',
    gateLink: 'فتح قائمة الجاهزية',
    closeTitle: 'في هذه المرحلة عيوب لم تُغلق',
    closeNote: 'إنهاء المرحلة الآن ممكن، لكن هذه العيوب ما زالت مفتوحة:',
    closeConfirm: 'أؤكد إنهاء المرحلة رغم العيوب المفتوحة (يُسجَّل تأكيدي)',
    closeLink: 'فتح سجل العيوب',
    handoverTitle: 'تسليم المرحلة لم يكتمل',
    handoverNote: 'إنهاء المرحلة الآن ممكن، لكن هذا ما زال ناقصًا:',
    handoverConfirm: 'أؤكد إنهاء المرحلة رغم نقص التسليم أو الجرد (يُسجَّل تأكيدي)',
    handoverLink: 'فتح قائمة التسليم',
  },
} as const;

export const phaseScheduleErrorsAr: Record<PhaseScheduleErrorCode, string> = {
  unknown_status: 'اختر حالة من القائمة.',
  invalid_date: 'التاريخ غير صحيح.',
  end_before_start: 'النهاية لا تكون قبل البداية.',
  date_in_future: 'التاريخ الفعلي لا يكون بعد اليوم.',
};

export const phaseUpdateFailedAr = {
  not_allowed: 'لا تملك صلاحية تعديل هذه المرحلة، أو انتهت الجلسة.',
  rejected: 'رُفضت القيم. راجع التواريخ والحالة.',
  unavailable: 'تعذّر الحفظ. حاول مرة أخرى.',
} as const;

// ---------------------------------------------------------------------------------------------------------------
// Phase page and its tasks (FR-PRJ-04). Design: S10.1 (phase overview), S10.2 «مهام المرحلة».

export const taskStatusAr: Record<TaskStatus, string> = {
  todo: 'مجدولة',
  doing: 'قيد التنفيذ',
  done: 'منجزة',
};

/** The button that moves a task on: start it, finish it, reopen it. */
export const taskActionAr: Record<TaskStatus, string> = {
  todo: 'بدء',
  doing: 'إنجاز',
  done: 'إعادة فتح',
};

/** "3 مهام", with Arabic number agreement. */
export function tasksCountAr(n: number): string {
  switch (arPlural.select(n)) {
    case 'zero':
      return 'لا مهام';
    case 'one':
      return 'مهمة واحدة';
    case 'two':
      return 'مهمتان';
    case 'few':
      return `${n} مهام`;
    case 'many':
      return `${n} مهمة`;
    default:
      return `${n} مهمة`;
  }
}

export const phasePageTextAr = {
  back: 'رجوع',
  subtitle: 'نظرة عامة',
  progressCard: 'نسبة إنجاز المرحلة',
  progressOf: (done: number, total: string) => `${done} من ${total} منجزة`,
  noTasks: 'لا مهام بعد. أضف مهام المرحلة لتُحسب نسبة إنجازها.',
  scheduleRow: 'الحالة والتواريخ',
  tasksTitle: 'مهام المرحلة',
  due: (date: string) => `الموعد: ${date}`,
  overdue: 'متأخرة',
  delete: 'حذف',
  deleteConfirm: (title: string) => `حذف المهمة «${title}»؟ لا يمكن التراجع.`,
  addTitle: 'مهمة جديدة',
  taskTitle: 'عنوان المهمة',
  dueDate: 'الموعد',
  add: 'إضافة مهمة',
  adding: 'جارٍ الإضافة…',
  progressInList: (pct: number, done: number, total: string) => `الإنجاز ${pct}% · ${done} من ${total}`,
} as const;

export const newTaskErrorsAr: Record<NewTaskErrorCode, string> = {
  required: 'اكتب عنوان المهمة.',
  too_short: 'العنوان قصير جدًا.',
  too_long: 'العنوان طويل جدًا (120 حرفًا على الأكثر).',
  invalid_date: 'التاريخ غير صحيح.',
};

export const taskFailedAr: Record<TaskFailure, string> = {
  not_allowed: 'لا تملك صلاحية تعديل مهام هذه المرحلة، أو انتهت الجلسة.',
  unknown_reference: 'هذه المرحلة ليست من مشروعك.',
  rejected: 'رُفضت القيم. راجع العنوان والتاريخ.',
  unavailable: 'تعذّر الحفظ. حاول مرة أخرى.',
};

// ---------------------------------------------------------------------------------------------------------------
// «مشاريعي» (design S08.1; owner's decision D11, 21 Nov 2026)
export const projectsTextAr = {
  pageTitle: 'مشاريعي',
  title: 'مشاريعي',
  subtitle: 'اختر المشروع الذي تريد متابعته',
  back: 'رجوع',
  active: 'المشاريع النشطة',
  archived: 'المشاريع المؤرشفة',
  archivedNote: 'لا تظهر في التقرير الأسبوعي ولا تُفتح. استعدها لتعمل عليها من جديد.',
  tagActive: 'نشط',
  tagCurrent: 'المفتوح الآن',
  tagArchived: 'مؤرشف',
  tagInvited: (role: string) => `مدعو · ${ {engineer: 'مهندس', contractor: 'مقاول', editor: 'محرر', viewer: 'قارئ', owner: ''}[role] ?? ''}`,
  leave: 'مغادرة',
  leaveLabel: (name: string) => `مغادرة مشروع ${name}`,
  leaveConfirm: (name: string) => `مغادرة «${name}»؟ لن تراه بعد ذلك، ويستطيع المالك دعوتك من جديد.`,
  noCurrentPhase: 'لا مرحلة جارية',
  open: 'فتح',
  openLabel: (name: string) => `فتح مشروع ${name}`,
  archive: 'أرشفة',
  archiveLabel: (name: string) => `أرشفة مشروع ${name}`,
  archiveConfirm: (name: string) => `أرشفة «${name}»؟ لن يُحذف شيء، وتستطيع استعادته لاحقًا.`,
  restore: 'استعادة',
  restoreLabel: (name: string) => `استعادة مشروع ${name}`,
  add: 'إضافة مشروع جديد',
  limitReached: 'وصلت الحد الأقصى: خمسة مشاريع نشطة. أرشف مشروعًا لتضيف جديدًا.',
  empty: 'لا مشاريع بعد',
  done: { archived: 'تمت الأرشفة.', restored: 'تمت الاستعادة.', left: 'غادرتَ المشروع.' },
  failed: {
    too_many_projects: 'لا يمكن الاستعادة: لديك خمسة مشاريع نشطة. أرشف مشروعًا أولًا.',
    not_allowed: 'لا تملك صلاحية تغيير هذا المشروع.',
    unavailable: 'تعذّر تنفيذ ذلك الآن. حاول مرة أخرى.',
  },
} as const;

/**
 * The structural-change warning, word for word from the engineering review §5.3 (28 Nov 2026; the review is AI-assisted and not yet
 * confirmed in writing by the engineer, like the rest of its content). Shown, never blocking (decision D2).
 */
export const structuralWarningAr = {
  title: 'تنبيه بشأن التعديلات الإنشائية',
  body: 'لا تقم بتعديل أو إزالة أو تخريم أي عنصر إنشائي بناءً على اجتهاد شخصي أو توجيه المقاول فقط. يجب الحصول على موافقة مكتوبة من المهندس الإنشائي المسؤول قبل التنفيذ.',
};

/** The project's design references (engineering review §5.4; 1 Dec 2026). No design screen exists: the phase form's pieces. */
export const designRefsTextAr = {
  back: 'رجوع',
  title: 'بيانات التصميم والمخططات',
  subtitle: 'مرجع المشروع كما في المخططات المعتمدة',
  edit: 'تعديل البيانات',
  save: 'حفظ البيانات',
  saving: 'جارٍ الحفظ…',
  cancel: 'إلغاء',
  saved: 'حُفظت بيانات التصميم.',
  empty: 'لم تُسجَّل بيانات التصميم بعد.',
  emptyOwner: 'سجّلها من المخططات المعتمدة لترجع إليها أنت والمهندس والمقاول.',
  emptyMember: 'يسجّلها مالك المشروع من المخططات المعتمدة.',
  none: '—',
  updated: (on: string) => `آخر تحديث ${on}`,
  fields: {
    designCode: 'الكود أو المواصفة المعتمدة في التصميم',
    codeVersion: 'إصدار الكود',
    designEngineer: 'اسم المهندس المصمم',
    designOffice: 'اسم المكتب الهندسي',
    drawingsRef: 'مرجع المخططات',
    drawingsRevisedOn: 'تاريخ آخر مراجعة للمخططات',
  },
  hints: {
    designCode: 'اكتبه كما هو مكتوب في المخططات. لا يفترض النظام أن أي كود دولي هو الكود الليبي الرسمي.',
    drawingsRef: 'رقم المخططات أو اسم ملفها، مثل لوحة الإنشائي رقم 3.',
  } as Partial<Record<string, string>>,
  note: 'بيانات مرجعية يكتبها المالك من المخططات. لا يتحقق النظام منها، ولا تغني عن المخططات نفسها.',
  errors: {
    too_long: 'النص طويل. اختصره.',
    invalid_date: 'التاريخ غير صحيح.',
    future_date: 'التاريخ في المستقبل. اكتب تاريخ آخر مراجعة تمت.',
  },
  failed: 'تعذّر الحفظ. هذه البيانات يعدّلها مالك المشروع وحده.',
};

/** Where the plot is, on an OpenStreetMap map (FR-PRJ-07; owner's decisions of 7 Dec 2026). */
export const siteTextAr = {
  back: 'رجوع',
  title: 'موقع الأرض',
  subtitle: 'مكان قطعة الأرض على الخارطة، ليصل إليه المهندس والمقاول',
  edit: 'تحديد الموقع',
  change: 'تغيير الموقع',
  save: 'حفظ الموقع',
  saving: 'جارٍ الحفظ…',
  cancel: 'إلغاء',
  remove: 'إزالة الموقع',
  removing: 'جارٍ الإزالة…',
  saved: 'حُفظ موقع الأرض.',
  removed: 'أُزيل موقع الأرض.',
  empty: 'لم يُحدَّد موقع الأرض بعد.',
  emptyOwner: 'حدّده على الخارطة، أو قف في الأرض واضغط «موقعي الحالي».',
  emptyMember: 'يحدّده مالك المشروع.',
  coordinates: 'الإحداثيات',
  openMap: 'فتح في OpenStreetMap',
  directions: 'الاتجاهات من تطبيق الخرائط',
  updated: (on: string) => `آخر تحديث ${on}`,
  mapLabel: 'خارطة موقع الأرض',
  pinHint: 'اضغط على الخارطة أو اسحب الدبوس إلى مكان الأرض.',
  mapUnavailable: 'تعذّر تحميل الخارطة (تحتاج اتصالًا بالإنترنت). يمكنك كتابة الإحداثيات.',
  locate: 'موقعي الحالي',
  locating: 'جارٍ تحديد موقعك…',
  locateNote: 'يأخذ موقع الهاتف وأنت واقف في الأرض. لا يُحفظ شيء حتى تضغط «حفظ الموقع».',
  locateErrors: {
    unsupported: 'هذا المتصفح لا يحدّد الموقع. حدّده على الخارطة.',
    denied: 'لم يُسمح بتحديد الموقع. اسمح به من إعدادات المتصفح، أو حدّده على الخارطة.',
    failed: 'تعذّر تحديد موقعك الآن. حاول مرة أخرى في مكان مكشوف، أو حدّده على الخارطة.',
  },
  accuracy: (meters: number) => `دقة موقع الهاتف حوالي ${meters} متر. راجع الدبوس على الخارطة.`,
  fields: {
    latitude: 'خط العرض',
    longitude: 'خط الطول',
  },
  hints: {
    latitude: 'رقم بالدرجات، مثل 32.887200',
    longitude: 'رقم بالدرجات، مثل 13.191300',
  },
  privacy: 'يراه مالك المشروع وأعضاؤه فقط. لا يظهر في رابط المشاركة ولا في التقرير الأسبوعي.',
  attribution: 'بيانات الخارطة © مساهمو OpenStreetMap',
  errors: {
    required: 'اكتب الرقم أو حدّد الموقع على الخارطة.',
    not_a_number: 'اكتبه رقمًا بالدرجات، مثل 32.887200.',
    outside_libya: 'هذه النقطة خارج ليبيا. راجع الرقمين (ربما تبادلا).',
  },
  failed: 'تعذّر الحفظ. موقع الأرض يحدّده مالك المشروع وحده.',
  removeFailed: 'تعذّرت الإزالة. موقع الأرض يحدّده مالك المشروع وحده.',
};

// Voice fill-in of «مهمة جديدة» (owner's request of 6 Dec 2026).

export const taskVoiceAr = {
  button: 'قل المهمة',
  buttonNote: 'مثل: «لازم نجيب الحديد قبل بكرة». نملأ الحقول الفارغة لتراجعها.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «إضافة مهمة».',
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
    not_allowed: 'الإدخال بالصوت لأعضاء المشروع الذين يخططون العمل.',
  },
  fields: {
    title: 'المهمة',
    dueDate: 'الموعد',
  } satisfies Record<TaskVoiceField, string>,
} as const;
