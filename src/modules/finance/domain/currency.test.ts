import { describe, expect, it } from 'vitest';
import { readRate, startRates, toLyd, validateForeign } from './currency';
import { validateNewExpense } from './expense';

const TODAY = '2026-11-20';
const OP = '33333333-3333-4333-8333-333333333333';

describe('readRate (numeric(12,4))', () => {
  it('reads Latin and Arabic digits and keeps 4 places', () => {
    expect(readRate('7.25')).toEqual({ ok: true, value: '7.2500' });
    expect(readRate('٧٫٢٥')).toEqual({ ok: true, value: '7.2500' });
    expect(readRate('0.1234')).toEqual({ ok: true, value: '0.1234' });
  });
  it('refuses zero, more than 4 decimals, more than 8 digits, and text', () => {
    expect(readRate('0')).toEqual({ ok: false, code: 'must_be_positive' });
    expect(readRate('7.12345')).toEqual({ ok: false, code: 'invalid_number' });
    expect(readRate('123456789')).toEqual({ ok: false, code: 'too_large' });
    expect(readRate('')).toEqual({ ok: false, code: 'required' });
    expect(readRate('-7')).toEqual({ ok: false, code: 'invalid_number' });
  });
});

describe('validateForeign and toLyd (FR-FIN-04)', () => {
  it('computes the LYD equivalent, rounded half up to 3 places', () => {
    const r = validateForeign({ currency: 'usd', originalAmount: '1,000', rate: '7.25' });
    expect(r.ok && [r.value.currency, r.value.originalAmount.toFixed(3), r.value.rateLydPerUnit, r.value.amountLyd.toFixed(3)]).toEqual([
      'USD',
      '1000.000',
      '7.2500',
      '7250.000',
    ]);
    expect(toLyd('0.333', '1.0005').toFixed(3)).toBe('0.333'); // 0.3331665 -> 0.333
    expect(toLyd('1.001', '0.5005').toFixed(3)).toBe('0.501'); // 0.5010005 -> 0.501
    expect(toLyd('0.005', '0.1').toFixed(3)).toBe('0.001'); // 0.0005 -> half up
  });

  it('reports every missing or wrong part', () => {
    const r = validateForeign({ currency: 'GBP', originalAmount: '0', rate: 'x' });
    expect(r.ok ? [] : r.errors).toEqual([
      { field: 'currency', code: 'unknown_choice' },
      { field: 'originalAmount', code: 'must_be_positive' },
      { field: 'rate', code: 'invalid_number' },
    ]);
  });

  it('refuses an equivalent that rounds to zero', () => {
    const r = validateForeign({ currency: 'CNY', originalAmount: '0.001', rate: '0.1' });
    expect(r.ok ? [] : r.errors).toEqual([{ field: 'originalAmount', code: 'must_be_positive' }]);
  });
});

describe('validateNewExpense with a foreign currency', () => {
  const base = { title: 'حديد تركي', expenseType: 'materials', clientOpId: OP };

  it('ignores the LYD amount and uses original × rate', () => {
    const r = validateNewExpense({ ...base, amount: '', currency: 'TRY', originalAmount: '10,000', rate: '0.2' }, TODAY);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.amountLyd.toFixed(3)).toBe('2000.000');
    expect(r.value.foreign).toMatchObject({ currency: 'TRY', rateLydPerUnit: '0.2000' });
  });

  it('stays exactly as before without a currency', () => {
    const r = validateNewExpense({ ...base, amount: '500' }, TODAY);
    expect(r.ok && [r.value.amountLyd.toFixed(3), r.value.foreign]).toEqual(['500.000', null]);
  });

  it('reports the foreign fields, not the LYD amount, when a currency is chosen', () => {
    const r = validateNewExpense({ ...base, currency: 'USD' }, TODAY);
    expect(r.ok ? [] : r.errors).toEqual([
      { field: 'originalAmount', code: 'required' },
      { field: 'rate', code: 'required' },
    ]);
  });
});

describe('startRates (decision of 6 Dec 2026: the dollar starts at the market rate)', () => {
  it('starts the dollar at the latest stored day, kept to 4 places', () => {
    const rows = [
      { date: '2026-11-22', value: '8.1000' },
      { date: '2026-11-29', value: '8.2500' },
      { date: '2026-11-15', value: '8.0000' },
    ];
    expect(startRates(rows)).toEqual({ USD: { lydPerUnit: '8.2500', rateDate: '2026-11-29' } });
  });
  it('gives no currency a start when nothing is stored', () => {
    expect(startRates([])).toEqual({});
  });
  it('never starts EUR, TRY or CNY: the owner types them', () => {
    expect(Object.keys(startRates([{ date: '2026-11-29', value: '8.25' }]))).toEqual(['USD']);
  });
});
