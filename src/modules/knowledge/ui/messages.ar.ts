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

// Learning videos (migration 0046; owner's decisions of 30 Nov 2026). Links open YouTube in a new tab; nothing is embedded.
export const videoTextAr = {
  title: 'فيديوهات للشرح',
  opensYoutube: 'يفتح في يوتيوب',
  unreviewed: 'فيديو غير مراجَع من مهندس',
  reviewed: (reviewedBy: string, reviewedOn: string) => `راجعه ${reviewedBy} في ${reviewedOn}`,
  note: 'فيديوهات من قنوات خارجية للتوضيح العام. قد تتبع مواصفات بلد آخر، ولا تحل محل المخططات ولا المهندس المسؤول.',
  count: (n: number) => (n === 1 ? 'فيديو واحد للشرح' : n === 2 ? 'فيديوهان للشرح' : `${n} فيديوهات للشرح`),
};

// The assistant. Wording from the design S32.1 «مساعد ركيزة» and S32.2 «محادثة المساعد»; the design's «هذا رد تصميمي ثابت» note is
// replaced by what the answer really is (an automatic explanation, not an engineering recommendation: FR-SYS-05).
export const assistantTextAr = {
  back: 'رجوع',
  title: 'مساعد ركيزة',
  subtitle: 'استكشف بيانات المشروع المسجلة',
  cardSmall: 'كيف أساعدك؟',
  cardTitle: 'اسأل عن مشروعك',
  cardBody: 'مصروفاتك ومراحلك وموادك في ملخص واضح، وأين تجد كل شيء في التطبيق',
  cardBodyNoMoney: 'مراحلك وعيوبك المفتوحة في ملخص واضح، وأين تجد كل شيء في التطبيق',
  questionLabel: 'اكتب سؤالك',
  placeholder: 'كم صرفنا على المشروع؟',
  /** Quick questions (S32.1 «Quick links»): the design's first, then others the facts sheet can answer; the last one asks the app guide. */
  suggestions: ['كم صرفنا على المشروع؟', 'ما المرحلة الحالية وما حالتها؟', 'هل تجاوزت أي مادة الكمية المسموحة؟', 'أين أجد تقرير المصروفات؟'],
  suggestionsNoMoney: ['ما المرحلة الحالية وما حالتها؟', 'كم عيبًا مفتوحًا في المشروع؟', 'أين أضيف صورة من الموقع؟'],
  /** The app guide (2 Dec 2026): a link under the answer to the screen it names. */
  openScreen: (title: string) => `افتح: ${title}`,
  ask: 'اسأل',
  asking: 'جارٍ تجهيز الإجابة…',
  privacy: 'يُرسل سؤالك مع ملخص أرقام مشروعك ومراحله (بلا أسماء ولا هواتف ولا ملاحظات) إلى خدمة ذكاء اصطناعي خارجية. يُحفظ السؤال والإجابة في سجل مراجعة لا يراه غيرك.',
  errors: {
    too_short: 'اكتب سؤالك أولًا.',
    too_long: 'السؤال طويل. اختصره في جملة أو جملتين (300 حرف على الأكثر).',
    not_allowed: 'سجّل الدخول وافتح مشروعك أولًا.',
  },

  answerTitle: 'محادثة المساعد',
  answerSubtitle: 'إجابة توضيحية من بيانات المشروع',
  you: 'أنت',
  yourQuestion: 'سؤالك',
  rakeeza: 'ركيزة',
  rakeezaAnswer: 'إجابة ركيزة',
  sourceTitle: 'مصدر الملخص',
  sourceFacts: 'بيانات المشروع المسجلة في التطبيق',
  sourceEntry: (title: string, citation: string) => `${title} — ${citation}`,
  /** An unreviewed entry the answer used (D16, 6 Dec 2026): said plainly, with its source. */
  unreviewedSource: (source: string) => `من مصادر عامة، غير مراجَعة من مهندس · المصدر: ${source}`,
  answerNote: 'إجابة آلية من بيانات مشروعك، وليست توصية هندسية ولا تحل محل المهندس المسؤول.',
  again: 'طرح سؤال آخر',

  unavailable: 'المساعد غير متاح مؤقتًا. هذه بيانات مشروعك كما هي مسجلة:',
  limited: 'بلغت حد الأسئلة لهذه الساعة. حاول بعد قليل. هذه بيانات مشروعك كما هي مسجلة:',
};
