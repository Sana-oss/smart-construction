import type { PlasterGap } from '../domain/packs';
import type { ApplyFailure, PackRecord } from '../application/packs';

// Arabic text of the trade packs (3.22 slice 1). Wording from the design S29.1 «حزم التشطيب · خطط الأعمال حسب التخصص» and S29.2, and
// the engineering review's note for the platform (§3.2): a list is never a permission to close or cover.

export const tradesTextAr = {
  back: 'رجوع',
  title: 'حزم التشطيب',
  subtitle: (phase: string) => `${phase} · خطط الأعمال حسب التخصص`,
  intro: 'لكل تخصص قائمة فحص قبل التغطية وأخطاء شائعة. طبّق الحزمة على المرحلة التي يُنفَّذ فيها العمل.',
  notApplied: 'لم تُطبَّق على هذه المرحلة',
  progress: (checked: number, total: number) => `${checked} من ${total} بندًا`,
  complete: 'اكتمل الفحص',
  unreviewed: 'حزمة غير مراجَعة من مهندس',
  reviewed: (by: string, on: string) => `راجعها ${by} في ${on}`,
  notPermission:
    'القائمة لا تُعد تصريحًا بإغلاق التمديدات أو التغطية: المعاينة والاختبارات وموافقة المسؤول الفني مطلوبة قبل الإغلاق.',
  engineerNote: 'يوثّق النظام الفحص ولا يحل محل المهندس المسؤول.',

  packSubtitle: (phase: string) => `حزمة تشطيب · ${phase}`,
  checklistTitle: 'قائمة الفحص قبل التغطية',
  mistakesTitle: 'أخطاء شائعة',
  source: (s: string) => `المصدر: ${s}`,
  apply: 'تطبيق الحزمة على المرحلة',
  applying: 'جارٍ التطبيق…',
  openList: 'فتح قائمة الفحص',
  readOnly: 'يطبّق الحزمة ويكمل فحصها المالك أو المهندس.',
  calculators: 'حاسبات الكميات',
  contracts: 'العقود والدفعات',

  // FR-TRD-03: plaster covers the pipes and cables.
  gapsTitle: 'فحص التمديدات لم يكتمل قبل اللياسة',
  gapsIntro: 'اللياسة تغطي مواسير المياه والكهرباء. هذه الفحوص ناقصة في المشروع:',
  gapNotCreated: (pack: string) => `لم تُنشأ قائمة فحص ${pack}`,
  gapIncomplete: (pack: string, checked: number, total: number) => `فحص ${pack} لم يكتمل (${checked} من ${total})`,
  confirm: 'أؤكد بدء اللياسة رغم نقص فحص التمديدات',
  confirmRequired: 'اختر التأكيد للمتابعة، أو أكمل الفحوص أولًا.',
  ownerOnly: 'بدء اللياسة مع هذا النقص يحتاج تأكيد المالك.',

  phaseLink: {
    title: 'حزم التشطيب',
    none: 'لم تُطبَّق حزم بعد',
    count: (applied: number, total: number) => `${applied} من ${total} حزم مطبّقة`,
  },

  errors: {
    not_allowed: 'لا تملك صلاحية تطبيق الحزم في هذا المشروع.',
    unknown: 'هذه الحزمة غير موجودة.',
    rejected: 'رُفض الطلب. حاول مرة أخرى.',
    unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
  } satisfies Record<ApplyFailure, string>,
};

/** A gap in the screen's words; the same text is logged when the owner confirms (0045). */
export function gapTextAr(g: PlasterGap, packs: readonly PackRecord[]): string {
  const name = packs.find((p) => p.trade === g.trade)?.title ?? g.trade;
  return g.kind === 'not_created' ? tradesTextAr.gapNotCreated(name) : tradesTextAr.gapIncomplete(name, g.checked, g.total);
}

/** A pack's plan in a phase (3.22 slice 2; design S29.2 «الميزانية التقديرية»، «ربط الحزمة بعقد ودفعات»; 1 Dec 2026). */
export const planTextAr = {
  title: 'الميزانية والعقد',
  budget: 'الميزانية التقديرية',
  budgetLabel: 'الميزانية التقديرية · د.ل',
  budgetHint: 'تقديرك لتكلفة هذه الحزمة. لا تُضاف إلى ميزانية المشروع ولا تغيّر تنبيهاتها.',
  noBudget: 'لم تُحدَّد',
  lyd: 'د.ل',
  contract: 'العقد',
  contractLabel: 'عقد الحزمة',
  noContract: 'بلا عقد',
  noContracts: 'لا عقود في المشروع بعد. أضف العقد من «العقود والدفعات» ثم اربطه هنا.',
  openContract: 'فتح العقد',
  save: 'حفظ',
  saving: 'جارٍ الحفظ…',
  saved: 'حُفظت الميزانية والعقد.',
  review: 'راجع الكميات والمواصفات قبل الاعتماد.',
  listBudget: (amount: string) => `تقديرية ${amount} د.ل`,
  errors: {
    invalid_number: 'اكتب مبلغًا، مثل 15000',
    too_large: 'المبلغ كبير جدًا.',
    unknown_contract: 'اختر عقدًا من القائمة.',
    failed: 'تعذّر الحفظ. الميزانية والعقد يعدّلهما مالك المشروع.',
  },
};
