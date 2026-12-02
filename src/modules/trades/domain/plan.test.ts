import { describe, expect, it } from 'vitest';
import { validatePackPlan } from './plan';

const CONTRACT = '11111111-1111-4111-8111-111111111111';

describe('validatePackPlan (design S29.2)', () => {
  it('keeps the estimate as money and a known contract', () => {
    const r = validatePackPlan({ budgetLyd: '١٥,٠٠٠', contractId: CONTRACT.toUpperCase() }, [CONTRACT]);
    expect(r.ok && [r.value.budgetLyd?.toFixed(3), r.value.contractId]).toEqual(['15000.000', CONTRACT]);
  });

  it('accepts an empty plan, and a zero estimate', () => {
    expect(validatePackPlan({}, [])).toEqual({ ok: true, value: { budgetLyd: null, contractId: null } });
    const zero = validatePackPlan({ budgetLyd: '0' }, []);
    expect(zero.ok && zero.value.budgetLyd?.toString()).toBe('0');
  });

  it('refuses words for an amount and a contract of another project', () => {
    const r = validatePackPlan({ budgetLyd: 'كثير', contractId: '22222222-2222-4222-8222-222222222222' }, [CONTRACT]);
    expect(!r.ok && r.errors).toEqual([
      { field: 'budgetLyd', code: 'invalid_number' },
      { field: 'contractId', code: 'unknown_contract' },
    ]);
  });
});
