'use server';

// Server Actions of «حسابي» (FR-ID-10). They run on the server as the signed-in user, under RLS (no service-role key).

import { revalidatePath } from 'next/cache';
import { createServerSupabase } from '@/platform/supabase/server';
import { changeFullName } from '../application/account';
import { changePassword } from '../application/auth-use-cases';
import type { FieldError } from '../domain/credentials';
import { supabaseAccountStore } from '../infra/supabase-account-store';
import { supabaseAuthGateway } from '../infra/supabase-auth-gateway';
import type { AccountFormState } from './account-form-state';
import { accountTextAr as t } from './account-messages.ar';
import { failureMessagesAr, fieldMessagesAr } from './messages.ar';

const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === 'string' ? v : '';
};

function fieldErrors(errors: FieldError[]): AccountFormState['fieldErrors'] {
  const out: AccountFormState['fieldErrors'] = {};
  for (const e of errors) out[e.field] ??= fieldMessagesAr[e.code]; // first error per field
  return out;
}

export async function saveFullNameAction(_prev: AccountFormState, form: FormData): Promise<AccountFormState> {
  const typed = text(form, 'fullName');
  const result = await changeFullName(supabaseAccountStore(await createServerSupabase()), typed);
  if (!result.ok) {
    return 'fieldErrors' in result
      ? { fieldErrors: fieldErrors(result.fieldErrors), fullName: typed }
      : { formError: t.details.notSaved, fullName: typed };
  }
  // The greeting and the members list show the name.
  revalidatePath('/', 'layout');
  return { saved: t.details.saved, fullName: result.fullName };
}

export async function changePasswordAction(_prev: AccountFormState, form: FormData): Promise<AccountFormState> {
  const result = await changePassword(supabaseAuthGateway(await createServerSupabase()), {
    currentPassword: text(form, 'currentPassword'),
    password: text(form, 'password'),
    passwordConfirm: text(form, 'passwordConfirm'),
  });
  if (result.ok) return { saved: t.password.saved };
  return 'fieldErrors' in result ? { fieldErrors: fieldErrors(result.fieldErrors) } : { formError: failureMessagesAr[result.failure] };
}
