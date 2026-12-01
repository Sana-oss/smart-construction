import { describe, expect, it } from 'vitest';
import { isEmptyDesignRefs, validateDesignRefs } from './design-refs';

const TODAY = '2026-12-01';

describe('validateDesignRefs (engineering review §5.4)', () => {
  it('trims the fields and keeps empty ones as null', () => {
    const r = validateDesignRefs({ designCode: '  ACI 318 ', designEngineer: 'م. فلان', drawingsRevisedOn: '2026-11-20', drawingsRef: '' }, TODAY);
    expect(r).toEqual({
      ok: true,
      value: { designCode: 'ACI 318', codeVersion: null, designEngineer: 'م. فلان', designOffice: null, drawingsRef: null, drawingsRevisedOn: '2026-11-20' },
    });
  });

  it('accepts nothing at all', () => {
    const r = validateDesignRefs({}, TODAY);
    expect(r.ok && isEmptyDesignRefs(r.value)).toBe(true);
  });

  it('refuses text that is too long, a date that does not exist, and a revision in the future', () => {
    const r = validateDesignRefs({ codeVersion: 'x'.repeat(41), drawingsRevisedOn: '2026-02-30' }, TODAY);
    expect(!r.ok && r.errors).toEqual([
      { field: 'codeVersion', code: 'too_long' },
      { field: 'drawingsRevisedOn', code: 'invalid_date' },
    ]);
    const future = validateDesignRefs({ drawingsRevisedOn: '2026-12-02' }, TODAY);
    expect(!future.ok && future.errors).toEqual([{ field: 'drawingsRevisedOn', code: 'future_date' }]);
  });

  it('counts Arabic letters, not bytes', () => {
    expect(validateDesignRefs({ designEngineer: 'م'.repeat(80) }, TODAY).ok).toBe(true);
  });
});
