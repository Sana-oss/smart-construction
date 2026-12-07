import type { ReportSettingsError, Weekday } from '../domain/weekly-report';

// Arabic texts of «التقرير الأسبوعي» (3.21; owner's decisions of 22 Nov 2026).

export const weekdayAr: Record<Weekday, string> = {
  sat: 'السبت',
  sun: 'الأحد',
  mon: 'الاثنين',
  tue: 'الثلاثاء',
  wed: 'الأربعاء',
  thu: 'الخميس',
  fri: 'الجمعة',
};

export const reportTextAr = {
  pageTitle: 'التقرير الأسبوعي',
  title: 'التقرير الأسبوعي',
  subtitle: 'رسالة بالبريد كل أسبوع عن مشروعك',
  back: 'رجوع',
  intro: 'يصلك بريد مرة في الأسبوع في اليوم الذي تختاره، فيه: مصروفات آخر سبعة أيام (عددها ومجموعها)، والمراحل التي تنتظر الإغلاق، والمراحل التي تجاوزت تاريخ نهايتها، والعيوب المفتوحة، والمواد التي تجاوزت المسموح شراءً أو استهلاكًا (حسب آخر جرد)، والمراحل التي أُنهيت هذا الأسبوع دون تسليم كامل، وعروض الأسعار التي تنتهي خلال أسبوع.',
  reminder: 'وفي كل رسالة رابط الإدخال السريع للمصروفات، وإن لم تسجّل أي مصروف في الأسبوع تذكّرك الرسالة بذلك.',
  numbers: 'الأرقام تُحسب في قاعدة بيانات ركيزة كما في لوحة المشروع؛ خدمة الإرسال تنقلها فقط ولا ترى غير مشروعك.',
  form: {
    enabled: 'إرسال التقرير الأسبوعي',
    enabledNote: 'تستطيع إيقافه في أي وقت.',
    email: 'البريد الإلكتروني الذي يصله التقرير',
    emailHint: 'يُستخدم للتقرير فقط، ولا يراه أعضاء المشروع.',
    weekday: 'يوم الإرسال',
    // D18 (6 Dec 2026): daily alerts by email, the owner's choices (3 days, off by default).
    alertsTitle: 'تنبيهات يومية بالبريد',
    alertsNote: 'تصل إلى البريد نفسه صباحًا، فقط في الأيام التي يكون فيها ما يستحق خلال 3 أيام أو ما فات موعده.',
    taskAlerts: 'إشعارات المهام',
    taskAlertsNote: 'المهام غير المنجزة التي يحين موعدها خلال 3 أيام أو تأخرت.',
    paymentAlerts: 'إشعارات الدفعات',
    paymentAlertsNote: 'الالتزامات غير المدفوعة التي تستحق خلال 3 أيام أو فات موعدها.',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
  },
  saved: 'حُفظت الإعدادات.',
  lastSaved: (when: string) => `آخر تعديل: ${when}`,
  log: {
    title: 'آخر الرسائل',
    empty: 'لم تُرسل رسالة بعد.',
    sent: 'أُرسل',
    failed: 'فشل الإرسال',
    retry: 'يُعاد إرسالها في المحاولة التالية من اليوم نفسه.',
  },
} as const;

export const reportErrorsAr: Record<ReportSettingsError['field'], Record<string, string>> = {
  email: {
    required: 'اكتب البريد الذي يصله التقرير والتنبيهات، أو أوقفها.',
    invalid: 'بريد غير صالح. مثال: name@example.com',
    too_long: 'البريد طويل جدًا.',
  },
  weekday: { invalid: 'اختر يومًا من القائمة.' },
};

export const reportFailedAr = {
  not_allowed: 'هذه الإعدادات لمالك المشروع وحده.',
  rejected: 'رفضت قاعدة البيانات هذه القيم.',
  unavailable: 'تعذّر الحفظ الآن. حاول مرة أخرى.',
  no_project: 'لا مشروع مفتوح.',
} as const;

/** «الدعم والتواصل» (FR-NTF-08; owner's decisions of 7 Dec 2026). */
export const supportTextAr = {
  pageTitle: 'الدعم والتواصل',
  back: 'رجوع',
  title: 'الدعم والتواصل',
  subtitle: 'اكتب لنا مشكلة أو اقتراحًا أو سؤالًا',
  intro: 'تصل رسالتك إلى فريق ركيزة، ونرد عليك بالهاتف أو البريد. لا يُرسل شيء من بيانات مشروعك غير اسمه.',
  form: {
    kind: 'نوع الرسالة',
    kinds: { problem: 'مشكلة', suggestion: 'اقتراح', question: 'سؤال' },
    kindNotes: {
      problem: 'شيء لا يعمل كما تتوقع. اذكر الشاشة وما ضغطت عليه.',
      suggestion: 'فكرة تجعل ركيزة أنفع لك.',
      question: 'شيء لم تعرف كيف تفعله.',
    },
    message: 'رسالتك',
    messageHint: (min: number, max: number) => `من ${min} إلى ${max} حرف.`,
    send: 'إرسال',
    sending: 'جارٍ الإرسال…',
  },
  privacy: 'يصلنا مع رسالتك: اسمك، ورقم هاتفك لنرد عليك، واسم المشروع ودورك فيه، ورقم نسخة التطبيق. لا يصلنا رقمك الوطني ولا أرقام مشروعك.',
  sent: 'وصلت رسالتك. شكرًا لك، سنرد عليك قريبًا.',
  errors: {
    kind_required: 'اختر نوع الرسالة.',
    too_short: 'الرسالة قصيرة. اكتب ما يكفي لنفهم.',
    too_long: 'الرسالة طويلة. اختصرها.',
  },
  failed: 'تعذّر إرسال الرسالة. حاول مرة أخرى.',
  rateLimited: (perHour: number) => `أرسلت ${perHour} رسائل خلال الساعة الأخيرة، وهذا الحد. حاول بعد قليل، وسنقرأ رسائلك السابقة.`,
  noProject: 'افتح مشروعًا أولًا، ثم أرسل رسالتك.',
  history: {
    title: 'رسائلك السابقة',
    empty: 'لم ترسل رسائل بعد.',
  },
  roles: { owner: 'المالك', engineer: 'مهندس', contractor: 'مقاول', editor: 'محرر', viewer: 'قارئ' },
};
