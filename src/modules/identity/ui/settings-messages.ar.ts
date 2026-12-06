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
} as const;
