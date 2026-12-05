import { readSpokenForm, type SpokenFormContext, type SpokenProposal } from '@/shared-kernel';
import type { VoiceFormReader } from '@/platform/ai/voice-proposal';
import { checkPurchaseVoice, PURCHASE_SPOKEN, type PurchaseVoiceField } from '../domain/purchase-voice';

// Use case: from what the user said to a checked PROPOSAL for «تسجيل شراء» (owner's request of 6 Dec 2026). The model copies the
// unit price as said; it never multiplies it by the quantity (R5) and never saves (R7).

export function buildPurchaseVoicePrompt(ctx: SpokenFormContext, line: { material: string; unit: string }): string {
  return [
    `أنت تملأ نموذج «تسجيل شراء» للمادة «${line.material}» (الوحدة: ${line.unit}) في موقع بناء في ليبيا، من جملة قالها المستخدم باللهجة الليبية أو بالعربية.`,
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"qty": "", "unitPrice": "", "supplier": "", "purchasedOn": ""}',
    'القواعد:',
    `- qty: الكمية المشتراة بالوحدة «${line.unit}»، بالأرقام فقط كما قيلت.`,
    '- unitPrice: سعر الوحدة الواحدة بالدينار كما قيل، بالأرقام فقط. إن قال المستخدم المبلغ الكلي فقط فاترك unitPrice فارغًا: لا تقسم ولا تضرب.',
    '- supplier: المحل أو المورد إن ذُكر.',
    `- purchasedOn: يوم الشراء بصيغة YYYY-MM-DD. «اليوم» = ${ctx.today}، «أمس» = ${ctx.yesterday}. لا تكتب تاريخًا لم يُذكر.`,
    '- لا تخترع شيئًا لم يُقل.',
  ].join('\n');
}

export const purchaseVoiceReader = (ctx: SpokenFormContext, line: { material: string; unit: string }): VoiceFormReader<SpokenProposal<PurchaseVoiceField>> => ({
  system: buildPurchaseVoicePrompt(ctx, line),
  check: (raw) => checkPurchaseVoice(raw, ctx.today),
  readLocally: (said) => readSpokenForm(said, PURCHASE_SPOKEN, ctx),
});
