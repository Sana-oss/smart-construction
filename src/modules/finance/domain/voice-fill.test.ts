import { describe, expect, it } from 'vitest';
import { checkVoiceProposal, fillUntouched } from './voice-fill';

const PHASE = '7f1c0d2e-5b8a-4c3d-9e6f-1a2b3c4d5e6f';
const OTHER = '8a2d1e3f-6c9b-4d4e-8f70-2b3c4d5e6f70';
const ctx = { phaseIds: [PHASE], today: '2026-11-27' };

describe('checkVoiceProposal (voice fill-in, 27 Nov 2026)', () => {
  it('keeps what passes the form\'s rules, as the form takes it', () => {
    const p = checkVoiceProposal(
      { title: ' حديد  تسليح ', amount: '٤٠٠٠', expenseType: 'materials', phaseId: PHASE.toUpperCase(), payee: 'مورد الأمل', paidOn: '2026-11-26' },
      ctx,
    );
    expect(p).toEqual({
      values: { title: 'حديد تسليح', amount: '4000', expenseType: 'materials', phaseId: PHASE, payee: 'مورد الأمل', paidOn: '2026-11-26' },
      dropped: [],
    });
    expect(checkVoiceProposal({ amount: 1250.5 }, ctx).values).toEqual({ amount: '1250.5' });
    expect(checkVoiceProposal({ amount: '4,000.250' }, ctx).values).toEqual({ amount: '4000.25' });
  });

  it('drops what the form would refuse: a phase not of this project, an unknown type, a future date, a bad amount', () => {
    const p = checkVoiceProposal(
      { title: 'x', amount: '-5', expenseType: 'food', phaseId: OTHER, paidOn: '2026-11-28', payee: 'م'.repeat(81) },
      ctx,
    );
    expect(p.values).toEqual({});
    expect(p.dropped.sort()).toEqual(['amount', 'expenseType', 'paidOn', 'payee', 'phaseId', 'title']);
    expect(checkVoiceProposal({ amount: '12.3456' }, ctx).dropped).toEqual(['amount']); // more than 3 decimals
    expect(checkVoiceProposal({ paidOn: '27/11/2026' }, ctx).dropped).toEqual(['paidOn']);
  });

  it('empty or missing values are «not said»; unknown keys and non-objects are ignored', () => {
    expect(checkVoiceProposal({ title: '', amount: null, rate: '7.2', note: 'x' }, ctx)).toEqual({ values: {}, dropped: [] });
    for (const raw of [null, 'text', 42, ['title']]) expect(checkVoiceProposal(raw, ctx)).toEqual({ values: {}, dropped: [] });
  });

  it('a foreign currency proposes the original amount only: the LYD amount stays the form\'s original × rate (R5)', () => {
    expect(checkVoiceProposal({ currency: 'usd', originalAmount: '500', amount: '3600' }, ctx).values).toEqual({ currency: 'USD', originalAmount: '500' });
    // a currency with no amount says nothing usable; an original amount without a currency is ignored
    expect(checkVoiceProposal({ currency: 'EUR' }, ctx).values).toEqual({});
    expect(checkVoiceProposal({ originalAmount: '500', amount: '700' }, ctx).values).toEqual({ amount: '700' });
    // a currency the app does not offer is dropped, and its amount with it
    expect(checkVoiceProposal({ currency: 'GBP', originalAmount: '5' }, ctx)).toEqual({ values: {}, dropped: ['currency'] });
  });
});

describe('fillUntouched', () => {
  it('fills only the fields the owner has not touched; never changes what the owner typed', () => {
    const p = checkVoiceProposal({ title: 'حديد', amount: '4000', expenseType: 'materials', paidOn: '2026-11-26' }, ctx);
    expect(fillUntouched(p, ['amount'])).toEqual({ title: 'حديد', expenseType: 'materials', paidOn: '2026-11-26' });
    expect(fillUntouched(p, ['title', 'amount', 'expenseType', 'paidOn'])).toEqual({});
  });
});
