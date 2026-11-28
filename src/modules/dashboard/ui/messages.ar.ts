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
  },
  addExpense: 'إضافة مصروف سريع',
  // FR-PRJ-02. Warning text; to be reviewed by the project's engineer (engineering content).
  addFloorWarning:
    'مشروع إضافة طابق: قبل بدء أعمال الطابق الجديد يجب أن يقيّم مهندس إنشائي قدرة المبنى الحالي على تحمّله. هذا تنبيه لا يمنعك من استخدام التطبيق، والنظام لا يعتمد السلامة.',
} as const;
