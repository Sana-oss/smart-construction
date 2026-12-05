import type { VoiceFormReader } from '@/platform/ai/voice-proposal';
import { PRICE_KINDS } from '../domain/price';
import { checkPriceVoice, readPriceLocally, type PriceVoiceProposal } from '../domain/price-voice';

// Use case: from what the owner said to a checked PROPOSAL for «إضافة سعر» (owner's request of 6 Dec 2026). The pipeline (model
// chain, then the local reader) is the platform's (platform/ai/voice-proposal.ts); this file gives it the form's instructions, its
// domain check and its local reader. The model copies what was said into fields; it never computes and never saves (R5, R7).

export interface PriceVoiceContext {
  /** "YYYY-MM-DD" in Libya. */
  today: string;
  yesterday: string;
  /** Names already used in this project's log, so the model can write the same material and unit the same way. */
  knownMaterials: readonly string[];
  knownUnits: readonly string[];
}

/** The instructions. The model gets the exact choices and today's and yesterday's dates written out, so it copies values. */
export function buildPriceVoicePrompt(ctx: PriceVoiceContext): string {
  const list = (xs: readonly string[]) => (xs.length > 0 ? xs.slice(0, 40).join('، ') : '(لا شيء بعد)');
  return [
    'أنت تملأ نموذج «إضافة سعر» لمادة بناء في سجل أسعار مالك مشروع في ليبيا، من جملة قالها باللهجة الليبية أو بالعربية.',
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"material": "", "unit": "", "price": "", "kind": "", "supplier": "", "recordedOn": "", "transport": ""}',
    'القواعد:',
    `- material: اسم المادة كما قيل مع رقمها أو نوعها إن ذُكر (مثل: حديد 12، إسمنت أبيض). إن طابق اسمًا مستعملًا فاكتبه كما هو: ${list(ctx.knownMaterials)}`,
    `- unit: الوحدة التي قيل السعر لها (مثل: قنطار، طن، كيس، متر). إن طابقت وحدة مستعملة فاكتبها كما هي: ${list(ctx.knownUnits)}`,
    '- price: سعر الوحدة بالدينار الليبي كما قيل، بالأرقام فقط (مثل 530 أو 62.5). حوّل الأرقام المنطوقة إلى أرقام.',
    '- لا تحسب أبدًا: لا تقسم مبلغًا إجماليًا على كمية. إن ذُكر مبلغ إجمالي وكمية دون سعر الوحدة فاترك price فارغًا.',
    `- kind: واحد فقط من: ${PRICE_KINDS.join('، ')} (paid = سعر دُفع فعلًا، quote = عرض سعر من مورد). اتركه فارغًا إن لم يتضح.`,
    '- supplier: اسم المورد أو المحل إن ذُكر.',
    `- recordedOn: بصيغة YYYY-MM-DD. «اليوم» = ${ctx.today}، «أمس» = ${ctx.yesterday}. تاريخ مكتوب مثل 1/12/2026 هو اليوم/الشهر/السنة. لا تكتب تاريخًا لم يُذكر.`,
    '- transport: تكلفة النقل بالدينار إن ذُكرت منفصلة، بالأرقام فقط.',
    '- لا تخترع شيئًا لم يُقل.',
  ].join('\n');
}

/** The form's part of the shared voice pipeline. */
export function priceVoiceReader(ctx: PriceVoiceContext): VoiceFormReader<PriceVoiceProposal> {
  return {
    system: buildPriceVoicePrompt(ctx),
    check: (raw) => checkPriceVoice(raw, ctx.today),
    readLocally: (said) => readPriceLocally(said, ctx),
  };
}
