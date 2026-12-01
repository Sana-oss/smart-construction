import { describe, expect, it } from 'vitest';
import type { DesignRefs } from '../domain/design-refs';
import { getDesignRefs, saveDesignRefs, type DesignRefsStore } from './design-refs';

const PROJECT = '0b9d3c1a-2e4f-4a6b-8c7d-9e0f1a2b3c4d';

function fakeStore(allowed = true) {
  let saved: DesignRefs | null = null;
  const store: DesignRefsStore = {
    get: async () => (saved ? { ...saved, updatedAt: '2026-12-01T10:00:00Z' } : null),
    save: async (_id, refs) => {
      if (allowed) saved = refs;
      return allowed;
    },
  };
  return store;
}

describe('design references use cases (§5.4)', () => {
  it('saves what passes the rules and reads it back', async () => {
    const store = fakeStore();
    expect(await saveDesignRefs(store, PROJECT, { designOffice: 'مكتب التصميم' }, '2026-12-01')).toEqual({ ok: true });
    expect((await getDesignRefs(store, PROJECT))?.designOffice).toBe('مكتب التصميم');
  });

  it('does not reach the store with invalid values', async () => {
    const store = fakeStore();
    const r = await saveDesignRefs(store, PROJECT, { drawingsRevisedOn: 'غدًا' }, '2026-12-01');
    expect(r).toEqual({ ok: false, kind: 'invalid', errors: [{ field: 'drawingsRevisedOn', code: 'invalid_date' }] });
    expect(await getDesignRefs(store, PROJECT)).toBeNull();
  });

  it('reports a refused save (a member who is not the owner)', async () => {
    expect(await saveDesignRefs(fakeStore(false), PROJECT, { designCode: 'كود' }, '2026-12-01')).toEqual({ ok: false, kind: 'failed' });
  });

  it('reads nothing when the store fails', async () => {
    const broken: DesignRefsStore = { get: () => Promise.reject(new Error('down')), save: () => Promise.reject(new Error('down')) };
    expect(await getDesignRefs(broken, PROJECT)).toBeNull();
    expect(await saveDesignRefs(broken, PROJECT, {}, '2026-12-01')).toEqual({ ok: false, kind: 'failed' });
  });
});
