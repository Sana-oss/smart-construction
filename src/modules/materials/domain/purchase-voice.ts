import { checkWithValidator, type SpokenFormSpec, type SpokenProposal } from '@/shared-kernel';
import { validatePurchase } from './quantities';

// Voice fill-in of «تسجيل شراء» (S21.1; FR-MAT-02; owner's request of 6 Dec 2026, after «قل المصروف»). Pure. The material and the
// phase are the line's own (shown, not chosen), so voice proposes the quantity, the unit price, the supplier and the date. The check
// is the form's own validator. The model copies the unit price as said and never multiplies (R5): the expense shows the total.

export const PURCHASE_VOICE_FIELDS = ['qty', 'unitPrice', 'supplier', 'purchasedOn'] as const;
export type PurchaseVoiceField = (typeof PURCHASE_VOICE_FIELDS)[number];

/** «اشتريت 20 كيس بستين دينار من محل النور اليوم»: the price is the number with «دينار/بـ», the quantity the other. */
export const PURCHASE_SPOKEN: SpokenFormSpec = {
  amount: 'unitPrice',
  count: 'qty',
  day: { field: 'purchasedOn' },
  after: [{ field: 'supplier', cues: ['من', 'عند'] }],
};

export function checkPurchaseVoice(raw: unknown, today: string): SpokenProposal<PurchaseVoiceField> {
  return checkWithValidator(raw, PURCHASE_VOICE_FIELDS, (v) => {
    const r = validatePurchase(v, today);
    return r.ok ? [] : r.errors;
  });
}
