import type { KbKind } from '../domain/phase-guide';

// Arabic text of the phase guide (3.6 slice 1). No design screen exists for it: wording follows docs/ai_scope.md §2 and §6
// and the phase page's link rows (S10.1). The «not the engineer» line is FR-SYS-05 and ai_scope §6.5.

export const knowledgeTextAr = {
  back: 'رجوع',
  title: 'دليل المرحلة',
  subtitle: (phaseName: string) => `${phaseName} · معلومات راجعها مهندس`,
  kinds: {
    what_to_check: 'ماذا تفحص',
    common_mistakes: 'أخطاء شائعة',
    ask_contractor: 'أسئلة للمقاول',
  } satisfies Record<KbKind, string>,
  /** ai_scope §6.3: said as it is when there is nothing approved; never a guessed answer. */
  emptyTitle: 'لا توجد معلومة معتمدة لهذه المرحلة بعد',
  emptyBody: 'تظهر هنا شروح المرحلة بعد أن يراجعها مهندس ويعتمدها. حتى ذلك الحين اسأل مهندسك المسؤول.',
  citation: (reviewedBy: string, reviewedOn: string, source: string) => `راجعه ${reviewedBy} في ${reviewedOn} · المصدر: ${source}`,
  engineerNote: 'هذه المعلومات للتوضيح، ولا تحل محل المهندس المسؤول.',
  phaseLink: {
    title: 'دليل المرحلة',
    none: 'لا معلومة معتمدة بعد',
    count: (n: number) => (n === 1 ? 'معلومة واحدة معتمدة' : n === 2 ? 'معلومتان معتمدتان' : n <= 10 ? `${n} معلومات معتمدة` : `${n} معلومة معتمدة`),
  },
};
