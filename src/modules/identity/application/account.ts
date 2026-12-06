import { validateFullName, type FieldError } from '../domain/credentials';
import { phoneFromLoginEmail } from '../domain/login-identifier';
import { localMobile } from '../domain/phone';

// «حسابي» (FR-ID-10, owner's decisions of 7 Dec 2026): the signed-in user's name (they may change it) and phone number (shown
// only: it is the login, and changing it would need an SMS check we do not have). The identity document (FR-ID-06) is never read.

/** Port: the signed-in user's own account. The Supabase adapter is infra/supabase-account-store.ts; tests use a fake. */
export interface AccountStore {
  /** null when nobody is signed in. */
  read(): Promise<{ fullName: string | null; loginEmail: string | null } | null>;
  /** Saves the signed-in user's own name (RLS: own_profile; only full_name may be updated, migration 0005). false = not saved. */
  saveFullName(fullName: string): Promise<boolean>;
}

export interface AccountView {
  fullName: string;
  /** As its owner types it (0912345678), or null for an account not made with a phone number. */
  phone: string | null;
}

export async function getAccount(store: AccountStore): Promise<AccountView | null> {
  const account = await store.read();
  if (!account) return null;
  const phone = phoneFromLoginEmail(account.loginEmail);
  return { fullName: account.fullName ?? '', phone: phone ? localMobile(phone) : null };
}

export type NameChangeResult = { ok: true; fullName: string } | { ok: false; fieldErrors: FieldError[] } | { ok: false; failure: 'not_saved' };

export async function changeFullName(store: AccountStore, raw: string): Promise<NameChangeResult> {
  const name = validateFullName(raw);
  if (!name.ok) return { ok: false, fieldErrors: [{ field: 'fullName', code: name.error }] };
  return (await store.saveFullName(name.value)) ? { ok: true, fullName: name.value } : { ok: false, failure: 'not_saved' };
}
