import { describe, expect, it } from 'vitest';
import { readSpokenForm } from '@/shared-kernel';
import {
  checkContractVoice,
  checkExtraVoice,
  checkMovementVoice,
  checkPaymentVoice,
  CONTRACT_SPOKEN,
  EXTRA_SPOKEN,
  MOVEMENT_SPOKEN,
  PAYMENT_SPOKEN,
} from './money-voice';

const P1 = '11111111-1111-4111-8111-111111111111';
const ctx = { phases: [{ id: P1, name: 'الأساسات' }], today: '2026-12-06', yesterday: '2026-12-05', tomorrow: '2026-12-07' };
const phaseIds = [P1];

describe('cash movement', () => {
  it('money in: the kind, the amount, from whom, today; it passes the form\'s validator', () => {
    const raw = readSpokenForm('وصلني تحويل 5000 دينار من أخي اليوم', MOVEMENT_SPOKEN, ctx);
    expect(raw).toEqual({ kind: 'income', amount: '5000', date: '2026-12-06', party: 'أخي', title: 'تحويل' });
    expect(checkMovementVoice(raw)).toEqual({ values: raw, dropped: [] });
  });

  it('an obligation due tomorrow (a movement may be in the future)', () => {
    const raw = readSpokenForm('قسط المصرف ألفين دينار بكره', MOVEMENT_SPOKEN, ctx);
    expect(raw).toMatchObject({ kind: 'obligation', amount: '2000', date: '2026-12-07' });
    expect(checkMovementVoice(raw).values.date).toBe('2026-12-07');
  });

  it('the validator drops what a typed value could not be', () => {
    expect(checkMovementVoice({ kind: 'gift', amount: '-5', title: 'ت' }).dropped.sort()).toEqual(['amount', 'kind', 'title']);
  });
});

describe('contract', () => {
  it('title, contractor (a name like «علي» is kept), value', () => {
    const raw = readSpokenForm('عقد السباكة مع المقاول علي بخمسين ألف', CONTRACT_SPOKEN, ctx);
    expect(raw).toEqual({ value: '50000', contractor: 'علي', title: 'عقد السباكة' });
    expect(checkContractVoice(raw).dropped).toEqual([]);
  });
});

describe('contract payment', () => {
  it('title, amount, the held part and the phase it follows', () => {
    const raw = readSpokenForm('الدفعة الأولى عشرين ألف بعد الأساسات محجوز ألفين', PAYMENT_SPOKEN, ctx);
    expect(raw).toEqual({ retained: '2000', amount: '20000', phaseId: P1, title: 'الدفعة الأولى' });
    expect(checkPaymentVoice(raw, { phaseIds })).toEqual({ values: raw, dropped: [] });
  });

  it('a held part larger than the payment is refused, as when typed', () => {
    expect(checkPaymentVoice({ amount: '1000', retained: '5000' }, { phaseIds }).dropped).toEqual(['retained']);
  });
});

describe('extra work', () => {
  it('title, cost, agreed, phase, yesterday', () => {
    const raw = readSpokenForm('زدنا شرفة في الأساسات بتلات آلاف ووافقنا امس', EXTRA_SPOKEN, ctx);
    expect(raw).toEqual({ cost: '3000', status: 'approved', phaseId: P1, occurredOn: '2026-12-05', title: 'شرفة' });
    expect(checkExtraVoice(raw, { phaseIds, today: ctx.today }).dropped).toEqual([]);
  });

  it('a date after today is said apart, not filled', () => {
    const p = checkExtraVoice({ title: 'شرفة', occurredOn: '2026-12-20' }, { phaseIds, today: ctx.today });
    expect(p).toEqual({ values: { title: 'شرفة' }, dropped: [], futureDate: '2026-12-20' });
  });
});
