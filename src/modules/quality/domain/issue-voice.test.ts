import { describe, expect, it } from 'vitest';
import { checkIssueVoice, readIssueLocally } from './issue-voice';

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const phases = [
  { id: P1, name: 'الأساسات' },
  { id: P2, name: 'المباني والتأسيسات' },
];
const ctx = { phases, today: '2026-12-06', tomorrow: '2026-12-07' };

describe('checkIssueVoice', () => {
  it('keeps values that pass the form rules; a due date may be after today', () => {
    const p = checkIssueVoice(
      { title: 'تشقق', location: 'جدار الحمام', severity: 'critical', phaseId: P2.toUpperCase(), dueOn: '2027-01-10', responsible: 'المقاول' },
      { phaseIds: [P1, P2] },
    );
    expect(p.values).toEqual({ title: 'تشقق', location: 'جدار الحمام', severity: 'critical', phaseId: P2, dueOn: '2027-01-10', responsible: 'المقاول' });
    expect(p.dropped).toEqual([]);
  });

  it('drops a phase not of this project, an unknown priority, a one-letter title, a bad date', () => {
    const p = checkIssueVoice(
      { title: 'ت', severity: 'urgent', phaseId: '33333333-3333-4333-8333-333333333333', dueOn: 'بكرة' },
      { phaseIds: [P1] },
    );
    expect(p.values).toEqual({});
    expect(p.dropped.sort()).toEqual(['dueOn', 'phaseId', 'severity', 'title']);
  });
});

describe('readIssueLocally', () => {
  it('reads title, place, priority, who fixes it and the phase; the whole sentence is the description', () => {
    const said = 'تشقق في جدار الحمام في الدور الأرضي خطير على المقاول مرحلة المباني';
    expect(readIssueLocally(said, ctx)).toEqual({
      description: said,
      title: 'تشقق',
      location: 'جدار الحمام في الدور الأرضي',
      severity: 'critical',
      responsible: 'المقاول',
      phaseId: P2,
    });
  });

  it('a small one with a due date tomorrow', () => {
    expect(readIssueLocally('خدش بسيط في الباب الخشبي قبل بكرة', ctx)).toEqual({
      description: 'خدش بسيط في الباب الخشبي قبل بكرة',
      title: 'خدش',
      location: 'الباب الخشبي',
      severity: 'minor',
      dueOn: '2026-12-07',
    });
  });

  it('«حتى اليوم» gives today as the due date and ends the place', () => {
    const r = readIssueLocally('تسريب في السقف حتى اليوم', ctx);
    expect(r.location).toBe('السقف');
    expect(r.dueOn).toBe('2026-12-06');
  });

  it('nothing said gives nothing; its answer passes the check', () => {
    expect(readIssueLocally('', ctx)).toEqual({});
    const p = checkIssueVoice(readIssueLocally('تسريب ماء في السقف', ctx), { phaseIds: [P1, P2] });
    expect(p.values).toEqual({ description: 'تسريب ماء في السقف', title: 'تسريب ماء', location: 'السقف' });
  });
});
