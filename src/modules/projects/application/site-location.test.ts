import { describe, expect, it } from 'vitest';
import { getSiteLocation, removeSiteLocation, saveSiteLocation, type SiteLocationStore } from './site-location';
import type { SiteLocation } from '../domain/site-location';

const P = '11111111-1111-4111-8111-111111111111';

function memoryStore(opts: { refuse?: boolean; fail?: boolean } = {}) {
  const rows = new Map<string, SiteLocation>();
  const store: SiteLocationStore = {
    async get(id) {
      if (opts.fail) throw new Error('down');
      const r = rows.get(id);
      return r ? { ...r, updatedAt: '2026-12-07T10:00:00Z' } : null;
    },
    async save(id, site) {
      if (opts.fail) throw new Error('down');
      if (opts.refuse) return false;
      rows.set(id, site);
      return true;
    },
    async remove(id) {
      if (opts.fail) throw new Error('down');
      if (opts.refuse) return false;
      return rows.delete(id);
    },
  };
  return { store, rows };
}

describe('site location use cases (FR-PRJ-07)', () => {
  it('saves a checked point and reads it back', async () => {
    const { store } = memoryStore();
    expect(await saveSiteLocation(store, P, { latitude: '32.1', longitude: '20.06' })).toEqual({ ok: true });
    expect(await getSiteLocation(store, P)).toEqual({ latitude: 32.1, longitude: 20.06, updatedAt: '2026-12-07T10:00:00Z' });
  });

  it('does not reach the store with an invalid point', async () => {
    const { store, rows } = memoryStore();
    const r = await saveSiteLocation(store, P, { latitude: '48.8', longitude: '2.3' });
    expect(r.ok).toBe(false);
    expect(rows.size).toBe(0);
  });

  it('reports a refusal (not the owner) or a failure as failed', async () => {
    expect(await saveSiteLocation(memoryStore({ refuse: true }).store, P, { latitude: '32.1', longitude: '20.06' })).toEqual({ ok: false, kind: 'failed' });
    expect(await saveSiteLocation(memoryStore({ fail: true }).store, P, { latitude: '32.1', longitude: '20.06' })).toEqual({ ok: false, kind: 'failed' });
  });

  it('reads nothing when the store fails', async () => {
    expect(await getSiteLocation(memoryStore({ fail: true }).store, P)).toBeNull();
  });

  it('removes the pin', async () => {
    const { store, rows } = memoryStore();
    await saveSiteLocation(store, P, { latitude: '32.1', longitude: '20.06' });
    expect(await removeSiteLocation(store, P)).toBe(true);
    expect(rows.size).toBe(0);
    expect(await removeSiteLocation(memoryStore({ fail: true }).store, P)).toBe(false);
  });
});
