import { describe, expect, it, vi } from 'vitest';

// The feature flags read the database through the server's session: faked here (the registry only needs their names).
vi.mock('@/platform/feature-flags', () => ({ isFeatureEnabled: async () => true }));

const { APP_SCREENS } = await import('./screen-registry');

describe('APP_SCREENS', () => {
  it('has unique ids', () => {
    const ids = APP_SCREENS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('points only to paths of this app, without a phase or an item in the address (only the tour has ?tour=1)', () => {
    for (const s of APP_SCREENS.filter((x) => x.id !== 'tour')) expect(s.path, s.id).toMatch(/^\/[a-z/-]*$/);
  });

  it('opens the guided tour from the home screen, behind its flag', () => {
    expect(APP_SCREENS.find((s) => s.id === 'tour')).toMatchObject({ path: '/?tour=1', access: 'member', flag: 'tour' });
  });

  it('has a title and a sentence for every screen, with no digits (the number guard would accept them)', () => {
    for (const s of APP_SCREENS) {
      expect(s.title.trim(), s.id).not.toBe('');
      expect(s.does.trim(), s.id).not.toBe('');
      expect(`${s.title} ${s.does}`, s.id).not.toMatch(/[0-9٠-٩۰-۹]/);
    }
  });

  it('keeps the quick expense and the money screens from those who may not write or see money (D11)', () => {
    const byId = new Map(APP_SCREENS.map((s) => [s.id, s]));
    expect(byId.get('S14.1')?.access).toBe('write');
    for (const id of ['S13.1', 'S15.1', 'S16.1', 'S17.1', 'S18.1', 'S24.1', 'readiness', 'rates']) expect(byId.get(id)?.access, id).toBe('money');
    for (const id of ['S03.1', 'S05.1', 'weekly-report']) expect(byId.get(id)?.access, id).toBe('owner');
  });
});
