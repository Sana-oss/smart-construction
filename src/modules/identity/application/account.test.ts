import { describe, expect, it, vi } from 'vitest';
import { changeFullName, getAccount, type AccountStore } from './account';

function fakeStore(account: Awaited<ReturnType<AccountStore['read']>>, saved = true): AccountStore {
  return { read: vi.fn(async () => account), saveFullName: vi.fn(async () => saved) };
}

describe('getAccount (FR-ID-10)', () => {
  it('shows the name and the phone number as its owner types it', async () => {
    const store = fakeStore({ fullName: 'علي محمد', loginEmail: '218912345678@phone.rakeeza.invalid' });
    expect(await getAccount(store)).toEqual({ fullName: 'علي محمد', phone: '0912345678' });
  });

  it('shows no number for an account not made with a phone', async () => {
    expect(await getAccount(fakeStore({ fullName: null, loginEmail: 'x@example.com' }))).toEqual({ fullName: '', phone: null });
  });

  it('is null when nobody is signed in', async () => {
    expect(await getAccount(fakeStore(null))).toBeNull();
  });
});

describe('changeFullName (FR-ID-10)', () => {
  it('saves the tidied name', async () => {
    const store = fakeStore(null);
    expect(await changeFullName(store, '  علي   محمد ')).toEqual({ ok: true, fullName: 'علي محمد' });
    expect(store.saveFullName).toHaveBeenCalledWith('علي محمد');
  });

  it('never saves an empty name', async () => {
    const store = fakeStore(null);
    expect(await changeFullName(store, '  ')).toEqual({ ok: false, fieldErrors: [{ field: 'fullName', code: 'full_name_required' }] });
    expect(store.saveFullName).not.toHaveBeenCalled();
  });

  it('says so when the name was not saved', async () => {
    expect(await changeFullName(fakeStore(null, false), 'علي')).toEqual({ ok: false, failure: 'not_saved' });
  });
});
