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
