import { readSpokenForm, type SpokenFormContext } from '@/shared-kernel';
import type { VoiceFormReader } from '@/platform/ai/voice-proposal';
import { MOVEMENT_KINDS } from '../domain/cashflow';
import { EXTRA_STATUSES } from '../domain/extras';
import {
  checkContractVoice,
  checkExtraVoice,
  checkMovementVoice,
  checkPaymentVoice,
  CONTRACT_SPOKEN,
  EXTRA_SPOKEN,
  MOVEMENT_SPOKEN,
  PAYMENT_SPOKEN,
  type ContractVoiceField,
  type ExtraVoiceField,
  type MovementVoiceField,
  type PaymentVoiceField,
} from '../domain/money-voice';
import type { SpokenProposal } from '@/shared-kernel';

// Use cases: from what the user said to a checked PROPOSAL for four money forms (owner's request of 6 Dec 2026). The pipeline (model
// chain, then the local reader) is the platform's; this file gives it each form's instructions, check and local reader. The model
// copies what was said; it never computes and never saves (R5, R7).

const intro = (form: string) => [
  `أنت تملأ نموذج «${form}» لمشروع بناء بيت في ليبيا من جملة قالها المستخدم باللهجة الليبية أو بالعربية.`,
  'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
];
const money = (key: string, what: string) =>
  `- ${key}: ${what} بالدينار الليبي كما قيل، بالأرقام فقط (مثل «عشرين ألف» = 20000). لا تجمع ولا تحسب شيئًا.`;
const phaseRule = (ctx: SpokenFormContext) =>
  `- phaseId: معرّف إحدى هذه المراحل فقط، إن ذُكرت باسمها أو بجزء واضح منه، وإن احتمل الكلام أكثر من مرحلة فاتركه فارغًا:\n${
    ctx.phases.map((p) => `- ${p.id}: ${p.name}`).join('\n') || '- (لا مراحل)'
  }`;
const END = '- لا تخترع شيئًا لم يُقل.';

export function buildMovementVoicePrompt(ctx: SpokenFormContext): string {
  return [
    ...intro('حركة نقدية متوقعة'),
    '{"kind": "", "title": "", "amount": "", "date": "", "party": ""}',
    'القواعد:',
    `- kind: واحد فقط من: ${MOVEMENT_KINDS.join('، ')} (income = مال يدخل أو متوقع وصوله، obligation = مبلغ على المالك دفعه أو قسط مستحق).`,
    '- title: وصف الحركة باختصار (مثل: قسط القرض، تحويل من الخارج).',
    money('amount', 'المبلغ'),
    `- date: يوم الحركة أو موعدها بصيغة YYYY-MM-DD؛ قد يكون بعد اليوم. «اليوم» = ${ctx.today}، «أمس» = ${ctx.yesterday}، «بكرة/غدًا» = ${ctx.tomorrow}. لا تكتب تاريخًا لم يُذكر.`,
    '- party: الجهة أو الشخص (من أين يأتي المال أو لمن يُدفع).',
    END,
  ].join('\n');
}

export function buildContractVoicePrompt(): string {
  return [
    ...intro('عقد'),
    '{"title": "", "contractor": "", "value": "", "scope": ""}',
    'القواعد:',
    '- title: اسم العقد باختصار (مثل: عقد السباكة، عقد الهيكل).',
    '- contractor: اسم المقاول أو الجهة كما قيل.',
    money('value', 'قيمة العقد'),
    '- scope: ما يشمله العقد إن وُصف، بكلمات المستخدم.',
    END,
  ].join('\n');
}

export function buildPaymentVoicePrompt(ctx: SpokenFormContext): string {
  return [
    ...intro('دفعة في عقد'),
    '{"title": "", "amount": "", "retained": "", "phaseId": ""}',
    'القواعد:',
    '- title: اسم الدفعة (مثل: الدفعة الأولى، دفعة بداية الأعمال).',
    money('amount', 'مبلغ الدفعة'),
    money('retained', 'الجزء المحجوز (الضمان) إن ذُكر'),
    `${phaseRule(ctx)}\n  (المرحلة التي تُستحق الدفعة بعدها.)`,
    END,
  ].join('\n');
}

export function buildExtraVoicePrompt(ctx: SpokenFormContext): string {
  return [
    ...intro('عمل إضافي'),
    '{"title": "", "cost": "", "status": "", "phaseId": "", "occurredOn": "", "note": ""}',
    'القواعد:',
    '- title: العمل الإضافي باختصار (مثل: توسيع الشرفة، باب إضافي).',
    money('cost', 'تكلفته'),
    `- status: كما قالها المستخدم فقط، واحدة من: ${EXTRA_STATUSES.join('، ')} (proposed = مقترح، approved = وافق عليه المالك، rejected = رفضه). إن لم تُذكر فاتركها فارغة.`,
    phaseRule(ctx),
    `- occurredOn: يوم اقتراحه أو الموافقة عليه بصيغة YYYY-MM-DD. «اليوم» = ${ctx.today}، «أمس» = ${ctx.yesterday}. لا تكتب تاريخًا لم يُذكر.`,
    '- note: ملاحظة قالها المستخدم عن العمل، بكلماته، إن وُجدت.',
    END,
  ].join('\n');
}

const ids = (ctx: SpokenFormContext) => ctx.phases.map((p) => p.id.toLowerCase());

export const movementVoiceReader = (ctx: SpokenFormContext): VoiceFormReader<SpokenProposal<MovementVoiceField>> => ({
  system: buildMovementVoicePrompt(ctx),
  check: (raw) => checkMovementVoice(raw),
  readLocally: (said) => readSpokenForm(said, MOVEMENT_SPOKEN, ctx),
});
export const contractVoiceReader = (ctx: SpokenFormContext): VoiceFormReader<SpokenProposal<ContractVoiceField>> => ({
  system: buildContractVoicePrompt(),
  check: (raw) => checkContractVoice(raw),
  readLocally: (said) => readSpokenForm(said, CONTRACT_SPOKEN, ctx),
});
export const paymentVoiceReader = (ctx: SpokenFormContext): VoiceFormReader<SpokenProposal<PaymentVoiceField>> => ({
  system: buildPaymentVoicePrompt(ctx),
  check: (raw) => checkPaymentVoice(raw, { phaseIds: ids(ctx) }),
  readLocally: (said) => readSpokenForm(said, PAYMENT_SPOKEN, ctx),
});
export const extraVoiceReader = (ctx: SpokenFormContext): VoiceFormReader<SpokenProposal<ExtraVoiceField>> => ({
  system: buildExtraVoicePrompt(ctx),
  check: (raw) => checkExtraVoice(raw, { phaseIds: ids(ctx), today: ctx.today }),
  readLocally: (said) => readSpokenForm(said, EXTRA_SPOKEN, ctx),
});
