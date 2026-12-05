import { describe, expect, it } from 'vitest';
import { checkWithValidator, readSpokenForm, type SpokenFormSpec } from './spoken-form';

const P1 = '11111111-1111-4111-8111-111111111111';
const ctx = { phases: [{ id: P1, name: 'الأساسات' }], today: '2026-12-06', yesterday: '2026-12-05', tomorrow: '2026-12-07' };

describe('checkWithValidator', () => {
  const errorsOf = (v: Partial<Record<'name' | 'price' | 'on' | 'phase', string>>) => [
    ...(v.price !== undefined && !/^\d+$/.test(v.price) ? [{ field: 'price', code: 'invalid_number' }] : []),
    ...(v.on !== undefined && v.on > '2026-12-06' ? [{ field: 'on', code: 'date_in_future' }] : []),
    ...(v.name === undefined ? [{ field: 'name', code: 'required' }] : []),
  ];
  const fields = ['name', 'price', 'on', 'phase'] as const;

  it('keeps what the validator accepts, drops what it refuses, ignores errors on fields not proposed', () => {
    const p = checkWithValidator({ price: 'كثير', on: '2026-12-01', extra: 'x' }, fields, errorsOf);
    expect(p).toEqual({ values: { on: '2026-12-01' }, dropped: ['price'] });
  });

  it('a future date is said apart; a phase must be the project\'s; numbers from a model become text', () => {
    const p = checkWithValidator({ price: 530, on: '2027-01-01', phase: P1.toUpperCase() }, fields, errorsOf, { phaseField: 'phase', phaseIds: [P1] });
    expect(p).toEqual({ values: { price: '530', phase: P1 }, dropped: [], futureDate: '2027-01-01' });
    expect(checkWithValidator({ phase: 'x' }, fields, errorsOf, { phaseField: 'phase', phaseIds: [P1] }).dropped).toEqual(['phase']);
  });

  it('anything but an object gives nothing', () => {
    expect(checkWithValidator('نص', fields, errorsOf)).toEqual({ values: {}, dropped: [] });
    expect(checkWithValidator([1], fields, errorsOf)).toEqual({ values: {}, dropped: [] });
  });
});

describe('readSpokenForm', () => {
  it('the amount with «دينار», the count, the day, words after a cue', () => {
    const spec: SpokenFormSpec = { amount: 'price', count: 'qty', day: { field: 'on' }, after: [{ field: 'from', cues: ['من'] }] };
    expect(readSpokenForm('اشتريت 20 كيس بستين دينار من محل النور اليوم', spec, ctx)).toEqual({ price: '60', qty: '20', on: '2026-12-06', from: 'محل النور' });
  });

  it('a cued number is taken first; the phase by name; the title stops at a number', () => {
    const spec: SpokenFormSpec = { cuedNumbers: [{ field: 'held', cues: ['محجوز'] }], amount: 'amount', phase: 'phase', title: { field: 'title' } };
    expect(readSpokenForm('الدفعة الأولى عشرين ألف بعد الأساسات محجوز ألفين', { ...spec, stop: ['بعد'] }, ctx)).toEqual({
      held: '2000',
      amount: '20000',
      phase: P1,
      title: 'الدفعة الأولى',
    });
  });

  it('a choice by its word (also with «و»); words in a spec are normalized (ى، ة، أ)', () => {
    const spec: SpokenFormSpec = { choices: [{ field: 'kind', words: { yes: ['موافق'], due: ['مستحقة على'] } }], title: { field: 'title', skip: ['أضفنا'] } };
    expect(readSpokenForm('أضفنا شرفة وموافق', spec, ctx)).toEqual({ kind: 'yes', title: 'شرفة' });
    expect(readSpokenForm('قسط مستحقة علي البيت', spec, ctx).kind).toBe('due');
  });

  it('«بكره» only for a field that takes the future; «اول امس» is not yesterday', () => {
    expect(readSpokenForm('نجيب الحديد بكره', { day: { field: 'due', future: true } }, ctx)).toEqual({ due: '2026-12-07' });
    expect(readSpokenForm('نجيب الحديد بكره', { day: { field: 'due' } }, ctx)).toEqual({});
    expect(readSpokenForm('اول امس', { day: { field: 'due' } }, ctx)).toEqual({});
  });

  it('a cue followed by another cue: the next one names it; «علي» is a name, not a stop word', () => {
    const spec: SpokenFormSpec = { after: [{ field: 'who', cues: ['مع', 'المقاول'], max: 3 }] };
    expect(readSpokenForm('عقد السباكة مع المقاول علي الطرابلسي', spec, ctx)).toEqual({ who: 'علي الطرابلسي' });
  });

  it('the title falls back to the words after the amount', () => {
    expect(readSpokenForm('5000 دينار تحويل من أخي', { amount: 'a', title: { field: 't' } }, ctx)).toEqual({ a: '5000', t: 'تحويل' });
    expect(readSpokenForm('', { amount: 'a', title: { field: 't' } }, ctx)).toEqual({});
  });
});
