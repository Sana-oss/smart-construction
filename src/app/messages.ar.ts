// Arabic text for the app-wide pages that belong to no module: the error page and the "not found" page
// (NFR-USE-04: the user never sees a raw technical message).

export const errorPageTextAr = {
  heading: 'حدث خطأ غير متوقع',
  body: 'تعذّر عرض هذه الصفحة الآن. بياناتك المحفوظة لم تتأثر. حاول مرة أخرى بعد قليل.',
  retry: 'حاول مرة أخرى',
  home: 'العودة إلى الرئيسية',
};

export const notFoundTextAr = {
  pageTitle: 'الصفحة غير موجودة',
  heading: 'الصفحة غير موجودة',
  body: 'الرابط الذي فتحته غير صحيح أو أن الصفحة نُقلت.',
  home: 'العودة إلى الرئيسية',
};

// Bottom navigation (design: every main screen; brand guideline: from the right «الرئيسية، المصروفات، المراحل،
// المواد، المزيد»).
export const bottomNavTextAr = {
  label: 'التبويبات الرئيسية',
  home: 'الرئيسية',
  expenses: 'المصروفات',
  phases: 'المراحل',
  materials: 'المواد',
  more: 'المزيد',
};

// «المزيد»: what has no tab of its own.
export const morePageTextAr = {
  pageTitle: 'المزيد',
  title: 'المزيد',
  subtitle: 'الوثائق والصور والحساب',
  budget: 'ميزانية المشروع',
  budgetNote: 'المخصصات والإنفاق لكل مرحلة',
  rates: 'أسعار الصرف المرجعية',
  ratesNote: 'سعرك لكل عملة، للمصروفات بعملة أخرى',
  decision: 'الاستمرار أو التوقف',
  decisionNote: 'مقارنة تقديرية من أرقامك ورصيدك',
  prices: 'سجل الأسعار',
  pricesNote: 'ما دفعته وعروض الموردين بتواريخها',
  cashflow: 'الالتزامات والدخل',
  cashflowNote: 'متابعة السيولة خلال 30 يومًا',
  designRefs: 'بيانات التصميم والمخططات',
  designRefsNote: 'الكود والمهندس المصمم ومرجع المخططات',
  photos: 'صور الموقع',
  photosNote: 'سجل مرئي حسب المرحلة والتاريخ',
  share: 'المشاركة مع المهندس',
  shareNote: 'رابط للقراءة فقط بلا حساب',
  // Design S07.2 «المساعد» (3.6)
  assistant: 'المساعد',
  assistantNote: 'أسئلة عن بيانات مشروعك',
  projects: 'مشاريعي',
  projectsNote: 'تبديل المشروع وإضافة مشروع جديد وأرشفة مشروع',
  members: 'أعضاء المشروع',
  membersNote: 'دعوة المهندس والمقاول وضبط ما يرونه',
  weeklyReport: 'التقرير الأسبوعي',
  weeklyReportNote: 'رسالة بالبريد كل أسبوع عن مشروعك',
  settings: 'الإعدادات',
  settingsNote: 'اللغة والعملة والمظهر والحساب',
  sync: 'حالة المزامنة',
  syncNote: 'المصروفات المحفوظة على هذا الجهاز بلا اتصال',
  documents: 'وثائق المشروع',
  documentsNote: 'المخططات والعقود والفواتير والتصاريح',
  account: 'الحساب',
};

// «لا صلاحية» (decision D11, slice 3): shown to a member who opens a screen that is not theirs (money, the owner's, or another area).
export const noAccessTextAr = {
  title: 'هذه الشاشة ليست لك',
  money: 'هذه الشاشة فيها المال، ولم يسمح لك مالك المشروع برؤيته.',
  write: 'هذه الشاشة للتعديل، وهو لمالك المشروع وحده.',
  owner: 'هذه الشاشة لمالك المشروع وحده.',
  area: 'ليس من صلاحيات دورك أن تكتب هنا. تستطيع أن تقرأ فقط.',
  home: 'العودة إلى الرئيسية',
} as const;
