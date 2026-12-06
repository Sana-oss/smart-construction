import { describe, expect, it, vi } from 'vitest';
import { getReportSettings, saveReportSettings, type ReportSettingsStore } from './report-settings';

function fakeStore(over: Partial<ReportSettingsStore> = {}): ReportSettingsStore {
  return {
    get: vi.fn(async () => null),
    save: vi.fn(async () => ({ status: 'done' as const })),
    recentLog: vi.fn(async () => []),
    ...over,
  };
}

describe('getReportSettings', () => {
  it('never saved: off, no email, Friday', async () => {
    expect(await getReportSettings(fakeStore(), 'p1')).toEqual({ settings: { enabled: false, email: null, weekday: 'fri', taskAlerts: false, paymentAlerts: false, updatedAt: null }, log: [] });
  });
  it('asks for the last five sends', async () => {
    const store = fakeStore();
    await getReportSettings(store, 'p1');
    expect(store.recentLog).toHaveBeenCalledWith('p1', 5);
  });
});

describe('saveReportSettings', () => {
  it('saves what was checked (trimmed, lower-case email)', async () => {
    const store = fakeStore();
    expect(await saveReportSettings(store, 'p1', { enabled: true, email: ' O@X.ly ', weekday: 'thu' })).toEqual({ ok: true });
    expect(store.save).toHaveBeenCalledWith('p1', { enabled: true, email: 'o@x.ly', weekday: 'thu', taskAlerts: false, paymentAlerts: false });
  });
  it('wrong answers never reach the store', async () => {
    const store = fakeStore();
    expect(await saveReportSettings(store, 'p1', { enabled: true, email: '', weekday: 'fri' })).toEqual({ ok: false, kind: 'invalid', errors: [{ field: 'email', code: 'required' }] });
    expect(store.save).not.toHaveBeenCalled();
  });
  it('passes the database answer on', async () => {
    const store = fakeStore({ save: async () => ({ status: 'failed', reason: 'not_allowed' }) });
    expect(await saveReportSettings(store, 'p1', { enabled: false, email: '', weekday: 'fri' })).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
  });
});
