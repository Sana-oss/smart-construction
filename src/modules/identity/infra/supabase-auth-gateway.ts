import type { AuthError, SupabaseClient } from '@supabase/supabase-js';
import type { AuthFailure, AuthGateway, SignInOutcome } from '../application/auth-gateway';
import { loginEmailForPhone } from '../domain/login-identifier';

/**
 * Translates Supabase Auth error codes into our own failure reasons.
 * Anything we do not recognise becomes 'auth_unavailable', so a new Supabase error never leaks raw text to users.
 * Codes: @supabase/auth-js ErrorCode.
 */
export function mapAuthError(error: Pick<AuthError, 'code' | 'status'> & { message?: string }): AuthFailure {
  // The sign-up trigger (migration 0005) aborts the sign-up when the identity number is already registered.
  // Supabase reports any trigger failure the same way, and our form already validated the number's format,
  // so at sign-up this almost always means "number already registered".
  // Older Supabase versions report it as "Database error saving new user"; current ones pass PostgreSQL's code
  // through: 23505 = unique violation (number already registered), 23514 = check violation (missing or malformed
  // document). At sign-up the only constraints the database checks are those of the identity document: a
  // duplicate phone is caught earlier by Supabase itself (email_exists).
  // What @supabase/supabase-js actually returns (seen 13 Nov 2026): AuthRetryableFetchError, status 500, no code,
  // message "Database error saving new user". So the message decides, whatever the code.
  if (error.code === '23505' || error.code === '23514' || /database error saving new user/i.test(error.message ?? '')) {
    return 'identity_document_rejected';
  }
  switch (error.code) {
    case 'phone_exists':
    case 'email_exists': // phone-as-login mode: the internal login name is taken = the phone is taken
    case 'user_already_exists':
      return 'phone_taken';
    case 'invalid_credentials':
      return 'invalid_credentials';
    case 'phone_not_confirmed':
    case 'email_not_confirmed':
      return 'phone_not_confirmed';
    case 'otp_expired':
      return 'otp_rejected';
    case 'over_request_rate_limit':
    case 'over_sms_send_rate_limit':
      return 'rate_limited';
    case 'phone_provider_disabled':
    case 'email_provider_disabled':
    case 'signup_disabled':
      return 'phone_auth_disabled';
    case 'sms_send_failed':
      return 'sms_failed';
    case 'weak_password':
      return 'weak_password';
    default:
      return error.status === 429 ? 'rate_limited' : 'auth_unavailable';
  }
}

/**
 * Supabase adapter, "phone as login" mode (decision 13 Nov 2026): the account is an email/password account whose
 * login name is derived from the phone (see domain/login-identifier.ts). Requires "Confirm email" OFF in Supabase.
 * Users never see the login name; every input and message is about the phone number.
 */
export function supabaseAuthGateway(supabase: SupabaseClient): AuthGateway {
  const failed = (error: AuthError) => ({ status: 'failed', reason: mapAuthError(error) }) satisfies SignInOutcome;

  return {
    async signUp({ phone, password, fullName, identityDocument }) {
      const { data, error } = await supabase.auth.signUp({
        email: loginEmailForPhone(phone),
        password,
        // Read by the sign-up trigger (migrations 0003 and 0005) to fill the profile.
        // Only the document that matches the nationality is sent.
        options: {
          data: {
            // Kept so accounts can be moved to Supabase's phone field once an SMS provider is available.
            phone,
            full_name: fullName,
            nationality: identityDocument.nationality,
            ...(identityDocument.nationality === 'libyan'
              ? { national_id: identityDocument.nationalId }
              : { passport_number: identityDocument.passportNumber }),
          },
        },
      });
      if (error) return failed(error);
      // No session means "Confirm email" is ON in Supabase, which cannot work here (nobody receives mail at
      // the internal login name). Report a generic failure rather than leave the user waiting for a message.
      return data.session ? { status: 'signed_in' } : { status: 'failed', reason: 'auth_unavailable' };
    },

    async signIn({ phone, password }) {
      const { error } = await supabase.auth.signInWithPassword({ email: loginEmailForPhone(phone), password });
      return error ? failed(error) : { status: 'signed_in' };
    },

    // SMS codes are not used in phone-as-login mode; kept for when an SMS provider is added.
    async verifyPhone(phone, code) {
      const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: 'sms' });
      if (error) return failed(error);
      return data.session ? { status: 'signed_in' } : { status: 'failed', reason: 'auth_unavailable' };
    },

    async signOut() {
      // Errors are ignored on purpose: signing out must always clear the local session.
      await supabase.auth.signOut();
    },

    // FR-ID-10 (owner's decisions of 7 Dec 2026). Three steps, as the signed-in user (no service-role key):
    //   1. check the current password by signing in again with it (Supabase has no "check password" call); this also gives a
    //      fresh session, which Supabase's "secure password change" setting asks for before a change;
    //   2. set the new password;
    //   3. sign out every OTHER device of this account ("others": this phone stays signed in). If only this step fails, the
    //      password is already changed, so the owner is told it changed; the other devices then stay in until their session ends.
    async changePassword(currentPassword, newPassword) {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      const email = userData.user?.email;
      if (userError || !email) return { status: 'failed', reason: 'auth_unavailable' };

      const check = await supabase.auth.signInWithPassword({ email, password: currentPassword });
      if (check.error) return failed(check.error);

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return failed(error);

      await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined);
      return { status: 'changed' };
    },
  };
}
