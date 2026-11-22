import { describe, expect, it, vi } from 'vitest';
import { changeMember, inviteMember, leaveProject, listMembers, removeMember, type MemberStore } from './project-members';

const U = '11111111-1111-4111-8111-111111111111';

function fakeStore(over: Partial<MemberStore> = {}): MemberStore {
  return {
    list: vi.fn(async () => []),
    add: vi.fn(async () => ({ status: 'done' as const })),
    change: vi.fn(async () => ({ status: 'done' as const })),
    remove: vi.fn(async () => ({ status: 'done' as const })),
    leave: vi.fn(async () => ({ status: 'done' as const })),
    ...over,
  };
}

describe('inviteMember', () => {
  it('turns the phone into the login name and asks the store once; money is off by default', async () => {
    const store = fakeStore();
    expect(await inviteMember(store, 'p1', { phone: '0912345678', role: 'engineer' })).toEqual({ ok: true });
    expect(store.add).toHaveBeenCalledOnce();
    expect(store.add).toHaveBeenCalledWith('p1', '218912345678@phone.rakeeza.invalid', 'engineer', false);
  });
  it('passes the money flag only when the owner asked for it', async () => {
    const store = fakeStore();
    await inviteMember(store, 'p1', { phone: '0912345678', role: 'contractor', canSeeMoney: true });
    expect(store.add).toHaveBeenCalledWith('p1', '218912345678@phone.rakeeza.invalid', 'contractor', true);
  });
  it('wrong answers never reach the store', async () => {
    const store = fakeStore();
    expect(await inviteMember(store, 'p1', { phone: '12', role: 'engineer' })).toEqual({ ok: false, kind: 'invalid', errors: ['phone_invalid'] });
    expect(await inviteMember(store, 'p1', { phone: '0912345678', role: 'editor' })).toEqual({ ok: false, kind: 'invalid', errors: ['role_required'] });
    expect(store.add).not.toHaveBeenCalled();
  });
  it('says why the database refused', async () => {
    for (const reason of ['no_account', 'already_member', 'is_owner', 'too_many', 'not_allowed', 'unavailable'] as const) {
      const store = fakeStore({ add: async () => ({ status: 'failed', reason }) });
      expect(await inviteMember(store, 'p1', { phone: '0912345678', role: 'engineer' })).toEqual({ ok: false, kind: 'failed', reason });
    }
  });
});

describe('changeMember and removeMember', () => {
  it('change: only the two roles, only a uuid; the flag is a real true', async () => {
    const store = fakeStore();
    expect(await changeMember(store, { projectId: 'p1', userId: U, role: 'contractor', canSeeMoney: true })).toEqual({ ok: true });
    expect(store.change).toHaveBeenCalledWith('p1', U, 'contractor', true);
    expect(await changeMember(store, { projectId: 'p1', userId: U, role: 'editor', canSeeMoney: true })).toEqual({ ok: false, kind: 'invalid' });
    expect(await changeMember(store, { projectId: 'p1', userId: 'x', role: 'engineer', canSeeMoney: false })).toEqual({ ok: false, kind: 'invalid' });
    expect(store.change).toHaveBeenCalledOnce();
  });
  it('change: a flag that is not true is false', async () => {
    const store = fakeStore();
    await changeMember(store, { projectId: 'p1', userId: U, role: 'engineer', canSeeMoney: 'on' as unknown as boolean });
    expect(store.change).toHaveBeenCalledWith('p1', U, 'engineer', false);
  });
  it('remove: a uuid only; the database answer is passed on', async () => {
    const remove = vi.fn(async () => ({ status: 'failed' as const, reason: 'not_allowed' as const }));
    const store = fakeStore({ remove });
    expect(await removeMember(store, { projectId: 'p1', userId: 'nope' })).toEqual({ ok: false, kind: 'invalid' });
    expect(remove).not.toHaveBeenCalled();
    expect(await removeMember(store, { projectId: 'p1', userId: U })).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
  });
});

describe('leaveProject', () => {
  const P = '22222222-2222-4222-8222-222222222222';
  it('asks the store for the caller\'s own row only, with a project id and a user id that are uuids', async () => {
    const store = fakeStore();
    expect(await leaveProject(store, { projectId: P, userId: U })).toEqual({ ok: true });
    expect(store.leave).toHaveBeenCalledWith(P, U);
    expect(await leaveProject(store, { projectId: 'x', userId: U })).toEqual({ ok: false, kind: 'invalid' });
    expect(await leaveProject(store, { projectId: P, userId: 'x' })).toEqual({ ok: false, kind: 'invalid' });
    expect(store.leave).toHaveBeenCalledOnce();
  });
  it('passes the database answer on', async () => {
    const store = fakeStore({ leave: async () => ({ status: 'failed', reason: 'not_allowed' }) });
    expect(await leaveProject(store, { projectId: P, userId: U })).toEqual({ ok: false, kind: 'failed', reason: 'not_allowed' });
  });
});

describe('listMembers', () => {
  it('returns what the store returns', async () => {
    const rows = [{ userId: U, fullName: 'م. أحمد', role: 'engineer' as const, canSeeMoney: false, createdAt: '2026-11-22T00:00:00Z' }];
    expect(await listMembers(fakeStore({ list: async () => rows }), 'p1')).toEqual(rows);
  });
});
