// Arabic texts of «الإعدادات» (design S04.1; owner's decision of 22 Nov 2026: every row of the design, the ones not built yet marked «قريبًا»).

export const settingsTextAr = {
  pageTitle: 'الإعدادات',
  title: 'الإعدادات',
  subtitle: 'تفضيلات حسابك وتطبيق ركيزة',
  back: 'رجوع',
  backButton: 'العودة',
  soon: 'قريبًا',
  rows: {
    language: { title: 'اللغة', note: 'واجهة عربية من اليمين إلى اليسار', value: 'العربية' },
    currency: { title: 'العملة', note: 'عملة المشروع', value: 'د.ل' },
    taskNotifications: { title: 'إشعارات المهام', note: 'المهام والمراجعات القادمة' },
    paymentNotifications: { title: 'إشعارات الدفعات', note: 'تذكير قبل الاستحقاق' },
    appearance: { title: 'المظهر', note: 'هوية ركيزة الداكنة', value: 'داكن' },
    sync: { title: 'المزامنة', note: 'حفظ ومشاركة التغييرات' },
    weeklyReport: { title: 'التقرير الأسبوعي', note: 'رسالة بالبريد كل أسبوع عن مشروعك', on: 'مفعّل', off: 'متوقف' },
  },
  account: 'الحساب',
} as const;
