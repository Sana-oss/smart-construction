import type { SpokenFormContext, SpokenProposal } from '@/shared-kernel';
import type { VoiceFormReader } from '@/platform/ai/voice-proposal';
import { PRICE_CHANGE_MAX, PRICE_CHANGE_MIN } from '../domain/scenarios';
import { checkScenarioVoice, readScenarioSpoken, type ScenarioVoiceField } from '../domain/scenario-voice';

// Use case: from what the owner said to a checked PROPOSAL for «تكاليف السيناريوهات» (owner's request of 6 Dec 2026). The pipeline
// (model chain, then the local reader) is the platform's; this file gives it the instructions, the check and the local reader. The
// model copies the figures that were said; it never computes, estimates or saves (R5, R7).

const money = (key: string, what: string) =>
  `- ${key}: ${what} بالدينار الليبي كما قاله المستخدم، بالأرقام فقط (مثل «مئتين ألف» = 200000). لا تقدّر ولا تجمع ولا تحسب شيئًا.`;

export function buildScenarioVoicePrompt(ctx: SpokenFormContext): string {
  return [
    'أنت تنسخ أرقامًا قالها مالك بيت قيد البناء في ليبيا إلى نموذج «تكاليف السيناريوهات» (الاستمرار أو التوقف)، باللهجة الليبية أو بالعربية.',
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"remainingWorks": "", "materialsOnHand": "", "phaseId": "", "phaseCost": "", "protection": "", "storage": "", "restart": "", "priceChangePct": ""}',
    'القواعد:',
    money('remainingWorks', 'تكلفة كل الأعمال المتبقية حتى إكمال البيت'),
    money('materialsOnHand', 'قيمة المواد الموجودة في الموقع'),
    `- phaseId: معرّف المرحلة التي يُكملها قبل التوقف، من هذه المراحل فقط، إن ذُكرت باسمها أو بجزء واضح منه، وإن احتمل الكلام أكثر من مرحلة فاتركه فارغًا:\n${
      ctx.phases.map((p) => `- ${p.id}: ${p.name}`).join('\n') || '- (لا مراحل)'
    }`,
    money('phaseCost', 'تكلفة إكمال تلك المرحلة'),
    money('protection', 'تكلفة الحماية عند التوقف (تغطية الحديد، عزل الأسطح، التدعيم)'),
    money('storage', 'تكلفة تخزين المواد وحراستها'),
    money('restart', 'تكلفة إعادة تشغيل العمل بعد التوقف'),
    `- priceChangePct: نسبة تغير الأسعار التي يفترضها المستخدم كرقم فقط، موجب للارتفاع وسالب للانخفاض (مثل «تنزل خمسة بالمية» = -5)، بين ${PRICE_CHANGE_MIN} و${PRICE_CHANGE_MAX}.`,
    '- لا تخترع رقمًا لم يُقل، ولا تقترح تكلفة.',
  ].join('\n');
}

export const scenarioVoiceReader = (ctx: SpokenFormContext): VoiceFormReader<SpokenProposal<ScenarioVoiceField>> => ({
  system: buildScenarioVoicePrompt(ctx),
  check: (raw) => checkScenarioVoice(raw, { phaseIds: ctx.phases.map((p) => p.id.toLowerCase()) }),
  readLocally: (said) => readScenarioSpoken(said, ctx),
});
