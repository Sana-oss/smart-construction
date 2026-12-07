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
  decision: 'الاستمرار أو التوقف',
  decisionNote: 'مقارنة تقديرية من أرقامك ورصيدك',
  prices: 'سجل الأسعار',
  pricesNote: 'ما دفعته وعروض الموردين بتواريخها',
  cashflow: 'الالتزامات والدخل',
  cashflowNote: 'متابعة السيولة خلال 30 يومًا',
  designRefs: 'بيانات التصميم والمخططات',
  designRefsNote: 'الكود والمهندس المصمم ومرجع المخططات',
  support: 'الدعم والتواصل',
  supportNote: 'مشكلة أو اقتراح أو سؤال لفريق ركيزة',
  site: 'موقع الأرض',
  siteNote: 'مكان الأرض على الخارطة والاتجاهات إليه',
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
  // Phase B (2 Dec 2026): the guided tour.
  tour: 'جولة في التطبيق',
  tourNote: 'تعرّف على الشاشة الرئيسية والتنقل في دقيقة',
  account: 'الحساب',
};

// The guided tour (phase B of docs/ai_agent_audit.md, 2 Dec 2026; src/app/_shell/GuidedTour.tsx). Each step names the element it shows
// by its data-tour attribute; a step whose element is not on the page (a member without money) is skipped. Usage texts only.
export const tourTextAr = {
  count: (n: number, of: number) => `${n} من ${of}`,
  next: 'التالي',
  back: 'السابق',
  done: 'إنهاء الجولة',
  skip: 'تخطَّ الجولة',
  steps: [
    { anchor: 'home-summary', title: 'ملخص مشروعك', body: 'هنا نسبة الإنجاز والمرحلة التي يعمل فيها المشروع الآن.' },
    {
      anchor: 'home-list',
      title: 'كل شيء في سطر',
      body: 'الخطوة التالية وأهم أقسام مشروعك وأرقامها. اضغط أي سطر لتفتح تفاصيله.',
    },
    { anchor: 'home-quick-expense', title: 'مصروف سريع', body: 'سجّل أي مصروف من هنا: الاسم والمبلغ والنوع، أو قله بصوتك.' },
    { anchor: 'nav-home', title: 'الرئيسية', body: 'ترجعك إلى هذه الشاشة من أي مكان.' },
    { anchor: 'nav-expenses', title: 'المصروفات', body: 'كل مصروفاتك، مع البحث والتصفية وتقرير المصروفات.' },
    { anchor: 'nav-phases', title: 'المراحل', body: 'كل مرحلة بمهامها وتواريخها، وقوائم الفحص قبل الصب، ودليل المرحلة.' },
    { anchor: 'nav-materials', title: 'المواد', body: 'جدول الكميات والمشتريات والحاسبات.' },
    {
      anchor: 'nav-more',
      title: 'المزيد',
      body: 'الميزانية والوثائق والصور والأعضاء والإعدادات، و«المساعد» لتسأله عن مشروعك أو عن مكان أي شاشة.',
    },
  ],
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

// The app guide of the assistant (2 Dec 2026; FR-KNW-03 «توجيه المالك إلى الشاشة المناسبة»; src/app/_shell/screen-registry.ts). What each
// screen is for, in the owner's words, so the assistant can point to it. Usage texts only, never engineering content, and no digits (the
// assistant's number guard would then accept those digits in an answer).
export const appGuideTextAr = {
  home: { title: 'لوحة المشروع', does: 'ملخص المشروع: نسبة الإنجاز والمرحلة الحالية والميزانية والمصروف' },
  phases: { title: 'مراحل المشروع', does: 'حالة كل مرحلة وتواريخها، ومنها مهام المرحلة وقوائم الفحص ودليل المرحلة' },
  expenses: { title: 'المصروفات', does: 'كل المصروفات المسجلة، مع البحث والتصفية وتعديل مصروف أو حذفه' },
  expenseNew: { title: 'مصروف سريع', does: 'تسجيل مصروف جديد بالاسم والمبلغ والنوع، أو بالصوت' },
  expensesReport: { title: 'تقرير المصروفات', does: 'تقرير المصروفات لفترة وتصديره' },
  budget: { title: 'ميزانية المشروع', does: 'توزيع الميزانية على المراحل والإنفاق لكل مرحلة والأعمال الإضافية' },
  budgetPhases: { title: 'ميزانية المراحل', does: 'المخطط والمصروف لكل مرحلة وتعديل توزيع الميزانية' },
  extras: { title: 'الأعمال الإضافية والتغييرات', does: 'تسجيل عمل إضافي أو تغيير وتكلفته وأثره على الميزانية' },
  cashflow: { title: 'الالتزامات والدخل', does: 'الدفعات المتوقعة والدخل المنتظر لمتابعة السيولة' },
  contracts: { title: 'العقود والدفعات', does: 'عقود المقاولين ودفعاتها وتأكيد الدفع' },
  decision: { title: 'الاستمرار أو التوقف', does: 'مقارنة تقديرية بين الاستمرار والتوقف من أرقامك ورصيدك' },
  decisionInputs: { title: 'مدخلات القرار', does: 'إدخال رصيدك والمرحلة وتكلفة التوقف لحساب مقارنة الاستمرار أو التوقف، أو قولها بالصوت' },
  materials: { title: 'المواد والكميات', does: 'جدول كميات المواد: المخطط والمشترى والمتبقي، وتسجيل شراء' },
  rebar: { title: 'حاسبة الحديد', does: 'حساب وزن حديد التسليح' },
  calculators: { title: 'الحاسبات', does: 'حاسبات الخرسانة والمساحات والبلاط وكولة البلاط والطوب والدهان والملاط وألواح الجبسن بورد' },
  prices: { title: 'سجل الأسعار', does: 'ما دفعته وعروض الموردين بتواريخها' },
  stock: { title: 'جرد المواد', does: 'تسجيل جرد المواد الموجودة في الموقع' },
  issues: { title: 'سجل العيوب', does: 'العيوب والملاحظات، وتسجيل عيب جديد ومتابعته حتى الإغلاق' },
  concrete: { title: 'سجل صب الخرسانة', does: 'تسجيل كل صبة ومتابعتها ونتائج المكعبات' },
  readiness: { title: 'جاهزية المشروع', does: 'قائمة الجاهزية قبل بدء البناء' },
  documents: { title: 'وثائق المشروع', does: 'المخططات والعقود والفواتير والتصاريح، ورفع وثيقة' },
  photos: { title: 'صور الموقع', does: 'سجل مرئي حسب المرحلة والتاريخ، وإضافة صورة' },
  designRefs: { title: 'بيانات التصميم والمخططات', does: 'الكود والمهندس المصمم ومرجع المخططات' },
  site: { title: 'موقع الأرض', does: 'مكان قطعة الأرض على الخارطة، وتحديده أو تغييره، والاتجاهات إليه' },
  projects: { title: 'مشاريعي', does: 'تبديل المشروع وإضافة مشروع جديد وأرشفة مشروع' },
  members: { title: 'أعضاء المشروع', does: 'دعوة المهندس والمقاول وضبط ما يرونه' },
  share: { title: 'المشاركة مع المهندس', does: 'رابط تقرير للقراءة فقط بلا حساب' },
  weeklyReport: { title: 'التقرير الأسبوعي', does: 'رسالة بالبريد كل أسبوع عن مشروعك' },
  settings: { title: 'الإعدادات', does: 'إعدادات الحساب' },
  support: { title: 'الدعم والتواصل', does: 'إرسال مشكلة أو اقتراح أو سؤال إلى فريق ركيزة، ورؤية رسائلك السابقة' },
  sync: { title: 'حالة المزامنة', does: 'المصروفات المحفوظة على هذا الجهاز بلا اتصال' },
  tour: { title: 'جولة في التطبيق', does: 'جولة قصيرة تعرّفك على الشاشة الرئيسية والتنقل، لمن يستعمل التطبيق أول مرة' },
};

// The installed app (web manifest, src/app/manifest.ts): its name on the home screen and its long-press shortcut.
export const appManifestTextAr = {
  name: 'ركيزة',
  shortName: 'ركيزة',
  description: 'إدارة بناء بيتك: الميزانية والمصروفات والمواد والمراحل في مكان واحد.',
  quickExpense: 'مصروف سريع',
  quickExpenseNote: 'سجّل مصروفًا في ثوانٍ، حتى بلا اتصال',
};

// «المزيد»: installing Rakeeza on the phone's home screen (3.20, feature flag 'offline').
export const installPromptTextAr = {
  title: 'ثبّت ركيزة على هاتفك',
  note: 'افتحه من الشاشة الرئيسية مثل أي تطبيق، ويعمل المصروف السريع بلا اتصال',
  button: 'تثبيت',
  iosNote: 'في سفاري: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»',
  // «الإعدادات» only (the row is always shown there).
  installed: 'مثبّت',
  iosValue: 'من سفاري',
  // No install offer right now (the prompt was dismissed, or the browser does not send one): the browser's own menu still works.
  unavailable: 'من القائمة',
  unavailableNote: 'افتح قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»',
};
