import type { ShareField } from '../domain/share-link';
import type { ShareFailure } from '../application/share-links';

/**
 * The read-only share link (3.11, FR-ID-04, UC-28; owner's decisions of 21 Nov 2026). No design screen exists for it: built
 * from the design's components (change register). The wording never promises more than the link does: no money, no photos.
 */
export const shareTextAr = {
  back: 'رجوع',
  pageTitle: 'المشاركة مع المهندس',
  title: 'المشاركة مع المهندس',
  subtitle: 'رابط للقراءة فقط، بلا حساب',
  intro: 'أنشئ رابطًا يفتحه المهندس ليرى ما تختاره من مشروعك، بلا تسجيل دخول ولا قدرة على التعديل. ينتهي الرابط في موعده، ويمكنك إلغاؤه في أي وقت.',
  never: 'لا يظهر عبر الرابط أي مال (لا ميزانية ولا مصروفات ولا عقود ولا أسعار)، ولا اسمك ولا هاتفك ولا بيانات هويتك، ولا الصور والوثائق.',
  careNotes: 'ما تكتبه في الملاحظات وأسماء المسؤولين داخل الأقسام المشاركة سيراه المهندس.',
  form: {
    title: 'رابط جديد',
    label: 'اسم الرابط',
    optional: 'اختياري',
    labelHint: 'مثل: المهندس أحمد. تراه أنت فقط، لتعرف أي رابط تُلغي.',
    scope: 'ما يراه المهندس',
    scopes: {
      phases: { title: 'المراحل والتقدم', note: 'حالة كل مرحلة ومهامها ونسبة الإنجاز' },
      checklists: { title: 'قوائم الفحص', note: 'نتائج بنود الفحص، بلا الصور' },
      issues: { title: 'العيوب', note: 'قائمة العيوب وحالتها' },
      concrete: { title: 'سجل الخرسانة', note: 'الصبات وتواريخ المعالجة وفك الشدات' },
    },
    days: 'مدة الرابط',
    daysOption: { 7: '7 أيام', 14: '14 يومًا', 30: '30 يومًا' } as Record<number, string>,
    submit: 'إنشاء الرابط',
    submitting: 'جارٍ الإنشاء…',
  },
  created: {
    title: 'تم إنشاء الرابط',
    once: 'انسخ الرابط الآن: لا يظهر مرة أخرى، فالنظام لا يحفظ إلا بصمته.',
    copy: 'نسخ الرابط',
    copied: 'نُسخ الرابط',
    copyFailed: 'تعذّر النسخ. حدّد الرابط وانسخه يدويًا.',
    until: (date: string) => `ينتهي في ${date}`,
  },
  list: {
    title: 'الروابط',
    empty: 'لا روابط بعد',
    emptyNote: 'أنشئ رابطًا وأرسله للمهندس.',
    unnamed: 'رابط بلا اسم',
    status: { active: 'فعّال', expired: 'منتهٍ', revoked: 'ملغى' },
    daysLeft: (n: number) => (n === 1 ? 'باقٍ يوم واحد' : n === 2 ? 'باقٍ يومان' : n <= 10 ? `باقٍ ${n} أيام` : `باقٍ ${n} يومًا`),
    sections: (names: string) => `يعرض: ${names}`,
    revoke: 'إلغاء',
    revokeConfirm: (name: string) => `إلغاء رابط «${name}»؟ يتوقف فورًا ولا يمكن إعادة تفعيله.`,
    revokeLabel: (name: string) => `إلغاء الرابط: ${name}`,
    revoked: 'أُلغي الرابط. لم يعد يعمل.',
  },
} as const;

export const shareErrorsAr: Record<ShareField, Record<'too_long' | 'required' | 'unknown_choice', string>> = {
  label: { too_long: 'الاسم طويل جدًا.', required: 'هذا الحقل مطلوب.', unknown_choice: 'اختر من القائمة.' },
  scope: { too_long: 'اختر من القائمة.', required: 'اختر قسمًا واحدًا على الأقل.', unknown_choice: 'اختر من القائمة.' },
  days: { too_long: 'اختر من القائمة.', required: 'اختر مدة.', unknown_choice: 'اختر مدة من القائمة.' },
};

export const shareFailedAr: Record<ShareFailure | 'no_project', string> = {
  no_project: 'لا يوجد مشروع بعد. أنشئ مشروعك أولًا.',
  not_allowed: 'المالك وحده يدير روابط المشاركة، أو انتهت الجلسة. سجّل الدخول من جديد.',
  not_found: 'لم يُعثر على هذا الرابط. ربما حُذف من قبل.',
  rejected: 'تعذّر إنشاء الرابط. راجع الاختيارات وحاول مرة أخرى.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
};

/** The page the engineer opens (no account). Read only. */
export const sharedTextAr = {
  pageTitle: 'تقرير مشترك',
  badge: 'للقراءة فقط',
  engineerNote: 'يوثّق النظام ما سجّله المالك ولا يحل محل المهندس المسؤول.',
  validUntil: (date: string) => `هذا الرابط صالح حتى ${date}`,
  photosNote: 'الصور والوثائق لا تُعرض في هذا الرابط. اطلبها من المالك إن احتجتها.',
  invalid: {
    title: 'هذا الرابط غير صالح',
    note: 'قد يكون منتهيًا أو أُلغي أو كُتب بشكل خاطئ. اطلب من المالك رابطًا جديدًا.',
  },
  nothing: 'لا شيء مسجل في هذا القسم',
  overall: 'التقدم العام',
  phases: 'المراحل',
  phaseStatus: { not_started: 'لم تبدأ', in_progress: 'قيد التنفيذ', closing: 'قيد الإغلاق', done: 'منجزة', blocked: 'متوقفة' },
  tasksOf: (done: number, total: number) => `${done} من ${total} مهام منجزة`,
  noTasks: 'لا مهام مسجلة',
  planned: (from: string, to: string) => `المخطط: ${from} إلى ${to}`,
  actual: (from: string, to: string) => `الفعلي: ${from} إلى ${to}`,
  checklists: 'قوائم الفحص',
  checklistStatus: { open: 'مفتوحة', completed: 'مكتملة' },
  templateUnreviewed: 'قالب غير مراجَع من مهندس',
  result: { ok: 'سليم', issue: 'مشكلة', na: 'لا ينطبق', none: 'لم يُفحص بعد' },
  photoRequired: 'يتطلب صورة، ولا تُعرض هنا',
  recheck: (date: string) => `إعادة الفحص: ${date}`,
  responsible: (name: string) => `المسؤول: ${name}`,
  issues: 'العيوب',
  severity: { minor: 'منخفضة', major: 'متوسطة', critical: 'عالية' },
  issueStatus: { open: 'مفتوح', in_progress: 'قيد المعالجة', closed: 'مغلق' },
  location: (where: string) => `الموقع: ${where}`,
  due: (date: string) => `موعد المعالجة: ${date}`,
  concrete: 'سجل الخرسانة',
  concreteTotal: (m3: string, count: number) => `الإجمالي: ${m3} م³ في ${count === 1 ? 'صبة واحدة' : count === 2 ? 'صبتين' : `${count} صبات`}`,
  qty: (m3: string) => `${m3} م³`,
  cubes: (n: number) => `عينات المكعبات: ${n}`,
  mix: (ref: string) => `مرجع الخلطة: ${ref}`,
  delivery: (ref: string) => `إذن التوريد: ${ref}`,
  curing: (date: string) => `المعالجة حتى: ${date}`,
  formwork: (date: string) => `فك الشدات: ${date}`,
} as const;
