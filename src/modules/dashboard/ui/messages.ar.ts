// Arabic text for the project dashboard (FR-DSH-01, FR-DSH-02; design S07.1 «لوحة المشروع»).

export const summaryTextAr = {
  pageTitle: 'لوحة المشروع',
  heading: 'لوحة المشروع',
  subtitle: (project: string, firstName: string | null) => (firstName ? `${project} · مرحبًا ${firstName}` : project),
  lyd: 'د.ل',

  // Summary card (S07.1). The percentage is the domain's overallProgress (decision of 19 Nov 2026).
  progress: 'التقدم العام',
  noProgress: '—',
  currentPhase: (name: string) => `المرحلة الحالية: ${name}`,
  noCurrentPhase: 'لا مرحلة قيد التنفيذ الآن',

  // «الخطوة التالية» row (FR-DSH-02; order approved 19 Nov 2026).
  nextStep: 'الخطوة التالية',
  next: {
    first_expense: { note: 'سجّل أول مصروف', action: 'إضافة' },
    daily_expense: { note: 'سجّل مصروفات اليوم', action: 'إضافة' },
    late_phase: { note: (phase: string) => `راجع تأخر مرحلة «${phase}»`, action: 'مراجعة' },
    overdue_task: { note: (task: string) => `أنجز المهمة: ${task}`, action: 'فتح' },
    set_dates: { note: (phase: string) => `حدّد تواريخ مرحلة «${phase}»`, action: 'تحديد' },
  },

  // Rows (S07.1)
  expenses: 'المصروفات',
  expensesNote: (budget: string) => `من ميزانية ${budget} د.ل`,
  budget: 'المتبقي من الميزانية',
  budgetNote: (contingency: string, pct: string) => `بند الطوارئ ${contingency} د.ل (${pct}%)`,
  availableNote: (amount: string, date: string) => `المتاح حتى ${date}: ${amount} د.ل`,
  phases: 'مراحل المشروع',
  phasesNote: 'متابعة التنفيذ والفحص',
  phaseOf: (pos: number, total: number) => `${pos} من ${total}`,
  materials: 'المواد والكميات',
  materialsNote: 'مراجعة المطلوب والمتبقي',
  materialsOver: (n: number) => (n === 1 ? 'بند واحد فوق الكمية المسموحة' : `${n} بنود فوق الكمية المسموحة`),
  items: (n: number) => (n === 1 ? 'بند واحد' : n === 2 ? 'بندان' : n <= 10 ? `${n} بنود` : `${n} بندًا`),
  more: 'المزيد',
  moreNote: 'الوثائق والصور والحساب',
  open: 'فتح',

  // The member's dashboard (engineer or contractor without money; decision D11, slice 3): technical only, no amount anywhere.
  member: {
    subtitle: (project: string, role: string) => `${project} · دورك: ${role}`,
    nextNone: 'لا شيء عاجل الآن',
    nextNoneAction: '—',
    quantitiesNote: 'جدول الكميات والحاسبات',
  },

  overBudget: 'المصروف تجاوز الميزانية الإجمالية.',

  // The facts sheet the assistant answers from (3.6 slice 2). Labels the model reads; values are written by the domains.
  facts: {
    project: 'اسم المشروع',
    today: 'تاريخ اليوم',
    progress: 'نسبة الإنجاز الكلية',
    noProgress: 'لا تُقدَّر بعد',
    current: 'المرحلة الحالية',
    noCurrent: 'لا مرحلة قيد التنفيذ',
    phase: (position: number, name: string) => `المرحلة ${position}: ${name}`,
    phaseValue: (status: string, plannedStart: string, plannedEnd: string, actualStart: string, actualEnd: string) =>
      `${status} · البداية المخططة ${plannedStart} · النهاية المخططة ${plannedEnd} · البداية الفعلية ${actualStart} · النهاية الفعلية ${actualEnd}`,
    noDate: 'غير محددة',
    openIssues: 'العيوب المفتوحة',
    budget: 'الميزانية الكلية',
    spent: 'المصروف الكلي',
    spentValue: (spent: string, before: string, recorded: string) => `${spent} د.ل (منه قبل استعمال التطبيق ${before} د.ل، ومسجل في التطبيق ${recorded} د.ل)`,
    remaining: 'المتبقي من الميزانية',
    share: 'نسبة المصروف من الميزانية',
    contingency: 'الاحتياطي',
    contingencyValue: (amount: string, pct: string) => `${amount} د.ل (${pct}% من الميزانية)`,
    overBudget: 'تنبيه الميزانية',
    lyd: (amount: string) => `${amount} د.ل`,
    material: (name: string) => `المادة: ${name}`,
    materialValue: (unit: string, planned: string, allowed: string, purchased: string, remaining: string) =>
      `المخطط ${planned} ${unit} · المسموح مع الهدر ${allowed} ${unit} · المشترى ${purchased} ${unit} · المتبقي للشراء ${remaining} ${unit}`,
    materialOver: (overBy: string, unit: string) => ` · فوق المسموح بـ ${overBy} ${unit}`,
    // D16 (6 Dec 2026): more of the project, totals only.
    phaseTasks: (done: number, total: number) => ` · المهام: ${done} منجزة من ${total}`,
    phaseLists: (open: number, count: number) => ` · قوائم فحص ما قبل الصب: ${open} مفتوحة من ${count}`,
    overdueTasks: 'المهام المتأخرة عن موعدها',
    pours: 'صبات الخرسانة المسجلة',
    poursValue: (count: number, m3: string) => `${count} صبة، مجموعها ${m3} م³`,
    pourReminders: 'تذكيرات الخرسانة المستحقة أو المتأخرة (المعالجة وفك الشدات)',
    contracts: 'عدد العقود وقيمتها الكلية',
    contractsValue: (count: number, total: string) => `${count} عقد، قيمتها ${total} د.ل`,
    contract: (title: string) => `العقد: ${title}`,
    contractValue: (value: string, paid: string, remaining: string, retained: string) =>
      `القيمة ${value} د.ل · المدفوع ${paid} د.ل · المتبقي ${remaining} د.ل · المحجوز حتى التسليم ${retained} د.ل`,
    window: (until: string) => `الالتزامات والدخل حتى ${until}`,
    windowValue: (obligations: string, income: string) => `التزامات ${obligations} د.ل · دخل منتظر ${income} د.ل`,
    overdueMovements: 'التزامات فات موعدها ولم تُسجَّل',
    // 6 Dec 2026: the market dollar the app stores (0051), as in the weekly report and the decision screen.
    dollar: 'سعر الدولار في السوق الموازي (آخر سعر مخزن في التطبيق)',
    dollarValue: (rate: string, date: string) => `${rate} د.ل للدولار، بتاريخ ${date}`,
    dollarChange: (change: string) => ` · تغيّره عن الأسبوع السابق ${change} د.ل`,
  },
  addExpense: 'إضافة مصروف سريع',
  // FR-PRJ-02. Warning text; to be reviewed by the project's engineer (engineering content).
  addFloorWarning:
    'مشروع إضافة طابق: قبل بدء أعمال الطابق الجديد يجب أن يقيّم مهندس إنشائي قدرة المبنى الحالي على تحمّله. هذا تنبيه لا يمنعك من استخدام التطبيق، والنظام لا يعتمد السلامة.',
} as const;
