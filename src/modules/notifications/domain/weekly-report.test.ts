import { describe, expect, it } from 'vitest';
import { DEFAULT_WEEKDAY, isWeekday, validateReportSettings, WEEKDAYS } from './weekly-report';

describe('weekdays', () => {
  it('seven days from Saturday, Friday by default', () => {
    expect([...WEEKDAYS]).toEqual(['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri']);
    expect(DEFAULT_WEEKDAY).toBe('fri');
    for (const bad of ['Fri', 'friday', '', 5, null]) expect(isWeekday(bad)).toBe(false);
  });
});

describe('validateReportSettings', () => {
  it('on: a valid email (trimmed, lower-case) and a day', () => {
    expect(validateReportSettings({ enabled: true, email: '  Owner@Example.COM ', weekday: 'thu' })).toEqual({
      ok: true,
      value: { enabled: true, email: 'owner@example.com', weekday: 'thu', taskAlerts: false, paymentAlerts: false },
    });
  });
  it('on without an email: refused', () => {
    expect(validateReportSettings({ enabled: true, email: '  ', weekday: 'fri' })).toEqual({ ok: false, errors: [{ field: 'email', code: 'required' }] });
  });
  it('off: the email may stay empty', () => {
    expect(validateReportSettings({ enabled: false, email: '', weekday: 'fri' })).toEqual({ ok: true, value: { enabled: false, email: null, weekday: 'fri', taskAlerts: false, paymentAlerts: false } });
  });
  it('a wrong email or day is said, even when off', () => {
    expect(validateReportSettings({ enabled: false, email: 'not-an-email', weekday: 'fri' })).toEqual({ ok: false, errors: [{ field: 'email', code: 'invalid' }] });
    expect(validateReportSettings({ enabled: true, email: 'a b@c.ly', weekday: 'fri' })).toEqual({ ok: false, errors: [{ field: 'email', code: 'invalid' }] });
    expect(validateReportSettings({ enabled: true, email: `${'a'.repeat(250)}@x.ly`, weekday: 'fri' })).toEqual({ ok: false, errors: [{ field: 'email', code: 'too_long' }] });
    expect(validateReportSettings({ enabled: true, email: 'o@x.ly', weekday: 'friday' })).toEqual({ ok: false, errors: [{ field: 'weekday', code: 'invalid' }] });
  });
  it('an alert on needs the email too, even with the weekly report off (D18)', () => {
    expect(validateReportSettings({ enabled: false, email: '', weekday: 'fri', taskAlerts: true })).toEqual({ ok: false, errors: [{ field: 'email', code: 'required' }] });
    expect(validateReportSettings({ enabled: false, email: '', weekday: 'fri', paymentAlerts: true })).toEqual({ ok: false, errors: [{ field: 'email', code: 'required' }] });
    expect(validateReportSettings({ enabled: false, email: 'o@x.ly', weekday: 'fri', taskAlerts: true, paymentAlerts: true })).toEqual({
      ok: true,
      value: { enabled: false, email: 'o@x.ly', weekday: 'fri', taskAlerts: true, paymentAlerts: true },
    });
  });
  it('only an explicit true switches it on', () => {
    const r = validateReportSettings({ enabled: 'on' as unknown as boolean, email: 'o@x.ly', weekday: 'fri' });
    expect(r.ok && r.value.enabled).toBe(false);
  });
});
