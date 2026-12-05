import { describe, expect, it } from 'vitest';
import { readSpokenForm } from '@/shared-kernel';
import { checkPurchaseVoice, PURCHASE_SPOKEN } from './purchase-voice';

const ctx = { phases: [], today: '2026-12-06', yesterday: '2026-12-05', tomorrow: '2026-12-07' };

describe('purchase by voice', () => {
  it('the quantity, the unit price (said with «دينار» or «بـ»), the supplier, the day', () => {
    const raw = readSpokenForm('اشتريت 20 كيس بستين دينار من محل النور اليوم', PURCHASE_SPOKEN, ctx);
    expect(raw).toEqual({ unitPrice: '60', qty: '20', purchasedOn: '2026-12-06', supplier: 'محل النور' });
    expect(checkPurchaseVoice(raw, ctx.today)).toEqual({ values: raw, dropped: [] });
  });

  it('spoken numbers and yesterday', () => {
    expect(readSpokenForm('جبنا خمسة قناطير بخمسمية وثلاثين عند مورد الأمل امس', PURCHASE_SPOKEN, ctx)).toEqual({
      unitPrice: '530',
      qty: '5',
      purchasedOn: '2026-12-05',
      supplier: 'مورد الأمل',
    });
  });

  it('a zero price is refused (a purchase is an expense); a future day is said apart', () => {
    expect(checkPurchaseVoice({ unitPrice: '0', qty: '3', purchasedOn: '2027-01-01' }, ctx.today)).toEqual({
      values: { qty: '3' },
      dropped: ['unitPrice'],
      futureDate: '2027-01-01',
    });
  });
});
