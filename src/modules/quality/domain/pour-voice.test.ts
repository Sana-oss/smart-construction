import { describe, expect, it } from 'vitest';
import { checkPourVoice, readPourLocally } from './pour-voice';

const P1 = '11111111-1111-4111-8111-111111111111';
const phases = [{ id: P1, name: 'الهيكل الخرساني' }];
const ctx = { phases, today: '2026-12-06', yesterday: '2026-12-05' };

describe('checkPourVoice', () => {
  it('keeps values that pass the form rules', () => {
    const p = checkPourVoice(
      { element: 'سقف الدور الأرضي', elementType: 'slab', pouredOn: '2026-12-06', supplier: 'مصنع النور', qtyM3: '12.5', cubeSamples: '6', phaseId: P1 },
      { phaseIds: [P1], today: '2026-12-06' },
    );
    expect(p.values).toEqual({ element: 'سقف الدور الأرضي', elementType: 'slab', pouredOn: '2026-12-06', supplier: 'مصنع النور', qtyM3: '12.5', cubeSamples: '6', phaseId: P1 });
    expect(p.dropped).toEqual([]);
  });

  it('drops a zero quantity, half a sample, an unknown kind; a date after today is said apart', () => {
    const p = checkPourVoice({ qtyM3: '0', cubeSamples: '2.5', elementType: 'wall', pouredOn: '2026-12-09' }, { phaseIds: [P1], today: '2026-12-06' });
    expect(p.values).toEqual({});
    expect(p.dropped.sort()).toEqual(['cubeSamples', 'elementType', 'qtyM3']);
    expect(p.futureDate).toBe('2026-12-09');
  });

  it('engineering values are never taken, even when the model gives them', () => {
    const p = checkPourVoice({ designGrade: 'C25', curingUntil: '2026-12-13', formworkOn: '2026-12-20' }, { phaseIds: [P1], today: '2026-12-06' });
    expect(p).toEqual({ values: {}, dropped: [] });
  });
});

describe('readPourLocally', () => {
  it('reads the element and its kind, the day, the quantity, the supplier and the samples', () => {
    expect(readPourLocally('صبّينا سقف الدور الأرضي اليوم 12 متر من مصنع النور وأخذنا 6 مكعبات', ctx)).toEqual({
      element: 'سقف الدور الأرضي',
      elementType: 'slab',
      pouredOn: '2026-12-06',
      qtyM3: '12',
      supplier: 'مصنع النور',
      cubeSamples: '6',
    });
  });

  it('spoken numbers, yesterday, and the phase by a distinctive word', () => {
    expect(readPourLocally('صبينا القواعد امس عشرين متر من مصنع الأمل الهيكل', ctx)).toEqual({
      element: 'القواعد',
      elementType: 'footing',
      pouredOn: '2026-12-05',
      qtyM3: '20',
      supplier: 'مصنع الأمل الهيكل',
      phaseId: P1,
    });
  });

  it('its answer passes the check', () => {
    const p = checkPourVoice(readPourLocally('صبينا الأعمدة 8 متر من مصنع النور', ctx), { phaseIds: [P1], today: '2026-12-06' });
    expect(p.values).toEqual({ element: 'الأعمدة', elementType: 'column', qtyM3: '8', supplier: 'مصنع النور' });
  });
});
