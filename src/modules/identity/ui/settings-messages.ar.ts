// Arabic texts of «الإعدادات» (design S04.1; owner's decision of 22 Nov 2026: every row of the design, the ones not built yet marked «قريبًا»).

export const settingsTextAr = {
  pageTitle: 'الإعدادات',
  title: 'الإعدادات',
  subtitle: 'تفضيلات حسابك وتطبيق ركيزة',
  back: 'رجوع',
  backButton: 'العودة',
  soon: 'قريبًا',
  on: 'مفعّل',
  off: 'متوقف',
  ownerOnly: 'للمالك',
  rows: {
    language: { title: 'اللغة', note: 'واجهة عربية من اليمين إلى اليسار', value: 'العربية' },
    currency: { title: 'العملة', note: 'عملة المشروع', value: 'د.ل' },
    taskNotifications: { title: 'إشعارات المهام', note: 'بريد يومي بالمهام القريبة والمتأخرة' },
    paymentNotifications: { title: 'إشعارات الدفعات', note: 'بريد يومي قبل الاستحقاق بـ 3 أيام' },
    appearance: { title: 'المظهر', note: 'هوية ركيزة الداكنة', value: 'داكن' },
    install: { title: 'تطبيق ركيزة على هاتفك' },
    sync: { title: 'المزامنة', note: 'المصروفات المحفوظة على هذا الجهاز بلا اتصال', open: 'عرض' },
    weeklyReport: { title: 'التقرير الأسبوعي', note: 'رسالة بالبريد كل أسبوع عن مشروعك', on: 'مفعّل', off: 'متوقف' },
  },
  account: 'الحساب',
  accountRow: { title: 'حسابي', note: 'الاسم ورقم الهاتف وكلمة المرور', open: 'فتح' },
  aboutRow: { title: 'عن ركيزة', note: 'ما يفعله النظام وما لا يفعله، ورقم النسخة', open: 'فتح' },
  supportRow: { title: 'الدعم والتواصل', note: 'مشكلة أو اقتراح أو سؤال لفريق ركيزة', open: 'فتح' },
} as const;

// «عن ركيزة» (owner's decisions of 6 Dec 2026). The safety note is the wording of docs/engineer_review_request.md (owner's choice);
// the principle is the master reference's rule 11 and decision D2. The project team is left out for now (owner's choice).
export const aboutTextAr = {
  pageTitle: 'عن ركيزة',
  title: 'عن ركيزة',
  subtitle: 'ما يفعله النظام وما لا يفعله',
  back: 'رجوع',
  intro: 'ركيزة تساعد من يبني بيته لأول مرة في ليبيا على متابعة مشروعه: الميزانية والمصروفات والمواد والمراحل وقوائم الفحص.',
  safety: {
    title: 'تنبيه',
    body: 'ركيزة توثّق وتنبّه، ولا تعتمد سلامة البناء ولا تحل محل المهندس المسؤول.',
    review: 'المحتوى الهندسي (قوائم الفحص والأدلة والنِسَب) لا يُعتمد إلا بعد مراجعة مهندس مسمّى، وما لم يُراجَع يظهر موسومًا «غير مراجَع من مهندس».',
    warnings: 'التنبيهات لا تمنعك من المتابعة: تطلب تأكيدك وتُسجَّل في سجل المشروع.',
  },
  version: {
    title: 'النسخة',
    number: 'رقم النسخة',
    build: 'رمز النشر',
    builtOn: 'تاريخ النشر',
    unknown: 'غير متاح',
  },
} as const;
