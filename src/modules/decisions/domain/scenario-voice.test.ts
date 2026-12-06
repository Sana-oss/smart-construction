import { describe, expect, it } from 'vitest';
import { checkScenarioVoice, readScenarioSpoken } from './scenario-voice';

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const ctx = {
  phases: [
    { id: P1, name: 'الأساسات' },
    { id: P2, name: 'الهيكل الخرساني' },
  ],
  today: '2026-12-06',
  yesterday: '2026-12-05',
  tomorrow: '2026-12-07',
};
const phaseIds = [P1, P2];

describe('scenario costs by voice (local reader)', () => {
  it('each figure after its name, and a price rise', () => {
    const raw = readScenarioSpoken(
      'المتبقي مئتين ألف، المواد الموجودة في الموقع تلاتين ألف، الحماية خمسة آلاف، التخزين ألفين، إعادة التشغيل تلات آلاف، والأسعار ترتفع عشرة بالمية',
      ctx,
    );
    expect(raw).toEqual({
      remainingWorks: '200000',
      materialsOnHand: '30000',
      protection: '5000',
      storage: '2000',
      restart: '3000',
      priceChangePct: '10',
    });
    expect(checkScenarioVoice(raw, { phaseIds })).toEqual({ values: raw, dropped: [] });
  });

  it('a price fall is negative', () => {
    expect(readScenarioSpoken('الأسعار تنزل خمسة بالمية', ctx)).toEqual({ priceChangePct: '-5' });
  });

  it('the phase finished before pausing and its cost', () => {
    const raw = readScenarioSpoken('نكمل الهيكل الخرساني وتكلفة المرحلة خمسين ألف', ctx);
    expect(raw).toEqual({ phaseCost: '50000', phaseId: P2 });
    expect(checkScenarioVoice(raw, { phaseIds }).dropped).toEqual([]);
  });

  it('a figure not said is not proposed (the system never suggests a cost)', () => {
    expect(readScenarioSpoken('الحماية ألفين', ctx)).toEqual({ protection: '2000' });
  });
});

describe('scenario costs by voice (check)', () => {
  it('the form\'s own rules: a price change out of range, a phase cost above the remaining works, an unknown phase', () => {
    const r = checkScenarioVoice({ priceChangePct: '300', remainingWorks: '1000', phaseCost: '5000', phaseId: 'x' }, { phaseIds });
    expect(r.dropped.sort()).toEqual(['phaseCost', 'phaseId', 'priceChangePct']);
    expect(r.values).toEqual({ remainingWorks: '1000' });
  });

  it('a phase cost said without the phase is kept: the phase may already be chosen in the form', () => {
    expect(checkScenarioVoice({ phaseCost: '20000' }, { phaseIds })).toEqual({ values: { phaseCost: '20000' }, dropped: [] });
  });
});
