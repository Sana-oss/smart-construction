import { CURRENCIES } from '../domain/currency';
import { EXPENSE_TYPES } from '../domain/expense';
import { checkVoiceProposal, type VoiceProposal } from '../domain/voice-fill';
import { readExpenseLocally, stripInvisible } from '../domain/voice-local';

// Use case: from what the owner said to a PROPOSAL for the quick-expense form (owner's decisions of 27 Nov 2026). Runs on the
// SERVER (the model's key never reaches the browser, rule R8). The model only copies what was said into fields; it never computes
// and never saves (R5, R7): the proposal is checked by the domain (checkVoiceProposal) and the owner reviews and saves.
// Speech-to-text runs in the browser first; a recording reaches the server only when the browser cannot transcribe (backup).
// «Never stop the experience» (27 Nov 2026): the model chain (platform/ai) tries each configured model in turn; when none answers
// usably, the LOCAL reader (domain/voice-local.ts) reads the sentence by rules. The owner always gets a proposal for what was said.

export type VoiceFailure =
  /** No model is configured (its key or address is missing): the button is not offered. */
  | 'not_configured'
  /** The provider's free quota is used up for now. */
  | 'quota'
  /** The provider did not answer, or answered something unusable. */
  | 'unavailable'
  /** Nothing was said, or far too much. */
  | 'nothing_said';

/** Port: a chat model behind an OpenAI-compatible API (platform/ai). Tests use a fake. */
export interface TextModel {
  /** `accept`: whether an answer is usable; an unusable one makes the chain try its next model. */
  complete(
    system: string,
    user: string,
    accept: (text: string) => boolean,
  ): Promise<{ ok: true; text: string } | { ok: false; reason: Exclude<VoiceFailure, 'nothing_said'> }>;
}

/** Port: speech-to-text (Whisper behind an OpenAI-compatible API), the backup when the browser cannot transcribe. */
export interface SpeechToText {
  transcribe(audio: Blob, language: string): Promise<{ ok: true; text: string } | { ok: false; reason: Exclude<VoiceFailure, 'nothing_said'> }>;
}

export interface VoicePromptContext {
  phases: { id: string; name: string }[];
  /** "YYYY-MM-DD" in Libya. */
  today: string;
  yesterday: string;
}

/** What the owner may say at most (a sentence or two). Longer text is refused before any request. */
export const VOICE_TEXT_MAX = 500;

/**
 * The instructions. The model gets the exact choices (types, the project's phases by id, the currencies) and today's and
 * yesterday's dates written out, so it copies values instead of working them out.
 */
export function buildVoicePrompt(ctx: VoicePromptContext): string {
  const phases = ctx.phases.map((p) => `- ${p.id}: ${p.name}`).join('\n') || '- (لا مراحل)';
  return [
    'أنت تملأ نموذج «مصروف سريع» لمشروع بناء في ليبيا من جملة قالها المالك باللهجة الليبية أو بالعربية.',
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"title": "", "amount": "", "expenseType": "", "phaseId": "", "payee": "", "paidOn": "", "currency": "", "originalAmount": ""}',
    'القواعد:',
    '- title: ما دُفع المال مقابله باختصار (مثل: حديد تسليح، أجرة نقل).',
    '- amount: المبلغ بالدينار الليبي كما قيل، بالأرقام فقط (مثل 4000 أو 1250.5). حوّل الأرقام المنطوقة إلى أرقام فقط.',
    '- لا تحسب أبدًا: لا تجمع ولا تضرب ولا تقسم. إن ذُكرت كمية وسعر دون مبلغ إجمالي فاترك amount فارغًا.',
    `- expenseType: واحد فقط من: ${EXPENSE_TYPES.join('، ')} (materials = مواد، labor = عمالة وأجور عمال، services = خدمات ونقل وإيجار معدات).`,
    `- phaseId: معرّف إحدى هذه المراحل فقط، إن ذُكرت باسمها أو بجزء من اسمها أو بعمل يقع فيها بوضوح (مثل: الحوائط والطوب في مرحلة «المباني»، والحفر في مرحلة «الحفر»)، وإن احتمل الكلام أكثر من مرحلة فاتركه فارغًا:\n${phases}`,
    '- payee: اسم المورد أو المستفيد إن ذُكر.',
    `- paidOn: بصيغة YYYY-MM-DD. «اليوم» = ${ctx.today}، «أمس» = ${ctx.yesterday}. تاريخ مكتوب مثل 1/1/2027 هو اليوم/الشهر/السنة. لا تكتب تاريخًا لم يُذكر.`,
    `- إن دُفع بعملة أجنبية: currency واحدة من ${CURRENCIES.join('، ')} و originalAmount المبلغ بتلك العملة، واترك amount فارغًا.`,
    '- لا تخترع شيئًا لم يُقل.',
  ].join('\n');
}

/** The first JSON object in the model's text (models sometimes wrap it in ``` fences or add words). null when there is none. */
export function extractJsonObject(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** source: 'ai' = a model read it; 'local' = the local reader did (every model failed or none is configured). */
export type ProposeResult = { ok: true; proposal: VoiceProposal; heard: string; source: 'ai' | 'local' } | { ok: false; reason: VoiceFailure };

/** From the words to a checked proposal. `phaseIds` of the context are the only phases a proposal may name. */
export async function proposeExpenseFromText(model: TextModel, said: string, ctx: VoicePromptContext): Promise<ProposeResult> {
  const heard = stripInvisible(said).trim().replace(/\s+/g, ' ');
  if (heard === '' || [...heard].length > VOICE_TEXT_MAX) return { ok: false, reason: 'nothing_said' };
  const check = { phaseIds: ctx.phases.map((p) => p.id.toLowerCase()), today: ctx.today };
  const answer = await model.complete(buildVoicePrompt(ctx), heard, (text) => extractJsonObject(text) !== null);
  if (answer.ok) {
    const raw = extractJsonObject(answer.text);
    if (raw !== null) return { ok: true, heard, source: 'ai', proposal: checkVoiceProposal(raw, check) };
  }
  // Every model failed, or none is configured: the local reader, checked the same way.
  return { ok: true, heard, source: 'local', proposal: checkVoiceProposal(readExpenseLocally(heard, ctx), check) };
}

/** The backup path: a recording the browser could not transcribe -> text (Whisper) -> the same proposal. */
export async function proposeExpenseFromAudio(stt: SpeechToText, model: TextModel, audio: Blob, ctx: VoicePromptContext): Promise<ProposeResult> {
  const text = await stt.transcribe(audio, 'ar');
  if (!text.ok) return { ok: false, reason: text.reason };
  return proposeExpenseFromText(model, text.text, ctx);
}
