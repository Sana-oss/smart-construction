import { checkWithValidator, type SpokenFormSpec, type SpokenProposal } from '@/shared-kernel';
import { validateMovement } from './cashflow';
import { validateContract, validatePayment } from './contracts';
import { validateExtra } from './extras';

// Voice fill-in of four money forms (owner's request of 6 Dec 2026, «أضف الصوت إلى باقي نماذج الإدخال», after «قل المصروف»):
// a cash movement (S16.2), a contract, a contract payment and an extra work. Pure. For each form: the
// fields voice may fill, how they are said (for the local reader, shared-kernel/spoken-form.ts), and the check, which is the
// form's OWN validator (a spoken value passes exactly the rules of a typed one). Choices of a document or a contract, the
// cleanup clause and the note are left to the owner's hand: they are not said in a sentence on site.

// ---- Cash movement «حركة متوقعة» (FR-FIN-07) ----
export const MOVEMENT_VOICE_FIELDS = ['kind', 'title', 'amount', 'date', 'party'] as const;
export type MovementVoiceField = (typeof MOVEMENT_VOICE_FIELDS)[number];
/** Reading aid (words the owner uses), not a judgement: the owner checks the kind before saving. */
export const MOVEMENT_SPOKEN: SpokenFormSpec = {
  choices: [
    {
      field: 'kind',
      words: {
        income: ['دخل', 'وصل', 'وصلني', 'وصلنا', 'استلمت', 'استلمنا', 'قبضت', 'قبضنا', 'جاني', 'جانا'],
        obligation: ['التزام', 'مستحق', 'قسط', 'علينا', 'لازم ندفع', 'ندفع', 'باقي علينا'],
      },
    },
  ],
  amount: 'amount',
  day: { field: 'date', future: true },
  after: [{ field: 'party', cues: ['من', 'عند', 'الى', 'لصالح'] }],
  title: { field: 'title' },
};
export function checkMovementVoice(raw: unknown): SpokenProposal<MovementVoiceField> {
  return checkWithValidator(raw, MOVEMENT_VOICE_FIELDS, (v) => {
    const r = validateMovement(v);
    return r.ok ? [] : r.errors;
  });
}

// ---- Contract «عقد» (FR-FIN-08) ----
export const CONTRACT_VOICE_FIELDS = ['title', 'contractor', 'value', 'scope'] as const;
export type ContractVoiceField = (typeof CONTRACT_VOICE_FIELDS)[number];
export const CONTRACT_SPOKEN: SpokenFormSpec = {
  amount: 'value',
  after: [{ field: 'contractor', cues: ['مع', 'المقاول', 'المعلم', 'الاسطى'], max: 3 }],
  title: { field: 'title', skip: ['سجل', 'سجلنا', 'اتفقنا', 'اتفقت', 'درنا', 'دير'] },
  stop: ['بقيمه', 'قيمته'],
};
export function checkContractVoice(raw: unknown): SpokenProposal<ContractVoiceField> {
  return checkWithValidator(raw, CONTRACT_VOICE_FIELDS, (v) => {
    const r = validateContract(v);
    return r.ok ? [] : r.errors;
  });
}

// ---- Contract payment «دفعة» (FR-FIN-09) ----
export const PAYMENT_VOICE_FIELDS = ['title', 'amount', 'retained', 'phaseId'] as const;
export type PaymentVoiceField = (typeof PAYMENT_VOICE_FIELDS)[number];
export const PAYMENT_SPOKEN: SpokenFormSpec = {
  cuedNumbers: [{ field: 'retained', cues: ['محجوز', 'محجوزه', 'نحجز', 'يحجز', 'حجز', 'ضمان', 'يتحجز'] }],
  amount: 'amount',
  phase: 'phaseId',
  title: { field: 'title' },
  stop: ['بعد', 'مع', 'قيمتها', 'بقيمه'],
};
export function checkPaymentVoice(raw: unknown, ctx: { phaseIds: readonly string[] }): SpokenProposal<PaymentVoiceField> {
  return checkWithValidator(
    raw,
    PAYMENT_VOICE_FIELDS,
    (v) => {
      const r = validatePayment(v);
      return r.ok ? [] : r.errors;
    },
    { phaseField: 'phaseId', phaseIds: ctx.phaseIds },
  );
}

// ---- Extra work «عمل إضافي» (FR-FIN-10) ----
export const EXTRA_VOICE_FIELDS = ['title', 'cost', 'status', 'phaseId', 'occurredOn', 'note'] as const;
export type ExtraVoiceField = (typeof EXTRA_VOICE_FIELDS)[number];
export const EXTRA_SPOKEN: SpokenFormSpec = {
  amount: 'cost',
  choices: [
    {
      field: 'status',
      words: {
        approved: ['وافقنا', 'وافقت', 'موافق', 'موافقين', 'معتمد', 'اعتمدنا', 'اعتمدته'],
        rejected: ['رفضنا', 'رفضت', 'مرفوض', 'رفضناه'],
      },
    },
  ],
  phase: 'phaseId',
  day: { field: 'occurredOn' },
  title: { field: 'title', skip: ['زدنا', 'زاد', 'اضفنا', 'ضفنا', 'عمل', 'اضافي', 'شغل'] },
  stop: ['بتكلفه', 'تكلفته', 'بقيمه'],
};
export function checkExtraVoice(raw: unknown, ctx: { phaseIds: readonly string[]; today: string }): SpokenProposal<ExtraVoiceField> {
  return checkWithValidator(
    raw,
    EXTRA_VOICE_FIELDS,
    (v) => {
      const r = validateExtra(v, ctx.today);
      return r.ok ? [] : r.errors;
    },
    { phaseField: 'phaseId', phaseIds: ctx.phaseIds },
  );
}
