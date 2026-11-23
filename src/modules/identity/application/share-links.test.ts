import { describe, expect, it, vi } from 'vitest';
import { createShareLink, listShareLinks, revokeShareLink, type NewShareLinkRecord, type ShareLinkRecord, type ShareLinkStore, type ShareTokenMaker } from './share-links';

const PROJECT = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NOW = new Date('2026-11-21T10:00:00Z');
const TOKEN = 'T'.repeat(43);
const HASH = 'f'.repeat(64);

const maker: ShareTokenMaker = { make: () => ({ token: TOKEN, hash: HASH }) };

function fakeStore(links: ShareLinkRecord[] = [], failWith?: 'not_allowed') {
  const added: NewShareLinkRecord[] = [];
  const store: ShareLinkStore = {
    list: vi.fn(async () => links),
    add: vi.fn(async (l) => {
      if (failWith) return { status: 'failed' as const, reason: failWith };
      added.push(l);
      return { status: 'done' as const };
    }),
    revoke: vi.fn(async () => ({ status: 'done' as const })),
  };
  return { store, added };
}

describe('createShareLink', () => {
  it('stores only the hash and the expiry, and hands the token back once', async () => {
    const { store, added } = fakeStore();
    const r = await createShareLink(store, maker, { projectId: PROJECT.toUpperCase(), userId: USER, label: ' المهندس  أحمد ', scope: ['issues', 'phases'], days: '14' }, NOW);
    expect(r).toEqual({ ok: true, token: TOKEN, expiresAt: '2026-12-05T10:00:00.000Z', label: 'المهندس أحمد', scope: ['phases', 'issues'], period: null });
    expect(added).toEqual([{ projectId: PROJECT, createdBy: USER, tokenHash: HASH, expiresAt: '2026-12-05T10:00:00.000Z', label: 'المهندس أحمد', scope: ['phases', 'issues'], period: null }]);
  });

  it('S05 (0040): stores the month chosen as the period; a month after today in Libya is refused', async () => {
    const { store, added } = fakeStore();
    const maker = { make: () => ({ token: TOKEN, hash: HASH }) };
    const r = await createShareLink(store, maker, { projectId: PROJECT, userId: USER, scope: ['issues'], period: '2026-11' }, NOW);
    expect(r).toMatchObject({ ok: true, period: { from: '2026-11-01', to: '2026-11-30' } });
    expect(added[0]).toMatchObject({ period: { from: '2026-11-01', to: '2026-11-30' } });
    const late = await createShareLink(store, maker, { projectId: PROJECT, userId: USER, scope: ['issues'], period: '2027-01' }, NOW);
    expect(late).toEqual({ ok: false, kind: 'invalid', errors: [{ field: 'period', code: 'unknown_choice' }] });
    expect(JSON.stringify(added)).not.toContain(TOKEN); // the token itself is never given to the store
  });

  it('makes no token and saves nothing when a field is wrong', async () => {
    const { store, added } = fakeStore();
    const make = vi.fn(maker.make);
    const r = await createShareLink(store, { make }, { projectId: PROJECT, userId: USER, scope: [], days: '3' }, NOW);
    expect(r.ok === false && r.kind === 'invalid' && r.errors.map((e) => e.field)).toEqual(['scope', 'days']);
    expect(make).not.toHaveBeenCalled();
    expect(added).toEqual([]);
  });

  it('refuses a project or user id that is not a uuid, and reports a store failure without the token', async () => {
    const { store } = fakeStore();
    expect(await createShareLink(store, maker, { projectId: 'x', userId: USER, scope: ['phases'] }, NOW)).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
    expect(await createShareLink(store, maker, { projectId: PROJECT, userId: 'x', scope: ['phases'] }, NOW)).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
    const failing = fakeStore([], 'not_allowed');
    const r = await createShareLink(failing.store, maker, { projectId: PROJECT, userId: USER, scope: ['phases'] }, NOW);
    expect(r).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
    expect(JSON.stringify(r)).not.toContain(TOKEN);
  });
});

describe('listShareLinks', () => {
  const link = (over: Partial<ShareLinkRecord>): ShareLinkRecord => ({
    id: ID, label: null, scope: ['phases'], expiresAt: '2026-11-28T10:00:00.000Z', revoked: false, revokedAt: null, createdAt: '2026-11-21T09:00:00Z', period: null, ...over,
  });

  it('gives each link its status at that moment', async () => {
    const { store } = fakeStore([
      link({ id: 'a' }),
      link({ id: 'b', expiresAt: '2026-11-20T10:00:00.000Z' }),
      link({ id: 'c', revoked: true, revokedAt: '2026-11-21T09:30:00Z' }),
    ]);
    const rows = await listShareLinks(store, PROJECT, NOW);
    expect(rows.map((r) => [r.id, r.status])).toEqual([['a', 'active'], ['b', 'expired'], ['c', 'revoked']]);
  });
});

describe('revokeShareLink', () => {
  it('passes lowercase ids to the store and refuses ids that are not uuids', async () => {
    const { store } = fakeStore();
    expect(await revokeShareLink(store, { projectId: PROJECT, id: ID.toUpperCase() })).toEqual({ ok: true });
    expect(store.revoke).toHaveBeenCalledWith(PROJECT, ID);
    expect(await revokeShareLink(store, { projectId: PROJECT, id: 'x' })).toEqual({ ok: false, reason: 'not_found' });
    expect(await revokeShareLink(store, { projectId: 'x', id: ID })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('reports a failure of the database', async () => {
    const { store } = fakeStore();
    store.revoke = vi.fn(async () => ({ status: 'failed' as const, reason: 'not_found' as const }));
    expect(await revokeShareLink(store, { projectId: PROJECT, id: ID })).toEqual({ ok: false, reason: 'not_found' });
  });
});
