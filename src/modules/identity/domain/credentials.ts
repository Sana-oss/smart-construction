import { normalizeLibyanMobile, type PhoneError } from './phone';
import type { OtpResult } from './otp';
import {
  validateIdentityDocument,
  type IdentityDocument,
  type IdentityDocumentErrorCode,
  type IdentityDocumentField,
} from './identity-document';

type OtpError = Extract<OtpResult, { ok: false }>['error'];

// Input rules for sign-up and sign-in (FR-ID-01, NFR-SEC-04: validate at every boundary).
// Rules are project decisions recorded in docs/project_change_register.md (12 Nov 2026).
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72; // bcrypt (used by Supabase Auth) ignores bytes beyond 72
export const FULL_NAME_MAX_LENGTH = 100;

export type CredentialsErrorCode =
  | PhoneError
  | OtpError
  | IdentityDocumentErrorCode
  | 'password_required'
  | 'password_too_short'
  | 'password_too_long'
  | 'password_mismatch'
  | 'full_name_required'
  | 'full_name_too_long'
  // FR-ID-10: changing the password in «حسابي».
  | 'current_password_required'
  | 'current_password_wrong'
  | 'password_unchanged';

export type CredentialsField =
  | 'phone'
  | 'password'
  | 'passwordConfirm'
  | 'fullName'
  | 'code'
  | 'currentPassword'
  | IdentityDocumentField;
export interface FieldError {
  field: CredentialsField;
  code: CredentialsErrorCode;
}

export interface SignUpInput {
  phone: string;
  password: string;
  /** Must equal password (design S01.3: «تأكيد كلمة المرور»). */
  passwordConfirm: string;
  /** Required (design S01.3, decision 13 Nov). */
  fullName: string;
  /** 'libyan' or 'foreign' (FR-ID-06). */
  nationality?: string | null;
  nationalId?: string | null;
  passportNumber?: string | null;
}
export interface SignUpData {
  phone: string; // E.164
  password: string;
  fullName: string;
  identityDocument: IdentityDocument;
}
export interface SignInInput {
  phone: string;
  password: string;
}
export interface SignInData {
  phone: string; // E.164
  password: string;
}

export type Validation<T> = { ok: true; value: T } | { ok: false; errors: FieldError[] };

function checkPassword(password: string, errors: FieldError[]) {
  // Passwords are never trimmed: spaces are legitimate characters.
  if (!password) errors.push({ field: 'password', code: 'password_required' });
  else if ([...password].length < PASSWORD_MIN_LENGTH) errors.push({ field: 'password', code: 'password_too_short' });
  else if (new TextEncoder().encode(password).length > PASSWORD_MAX_LENGTH)
    errors.push({ field: 'password', code: 'password_too_long' });
}

export function validateSignUp(input: SignUpInput, today: Date = new Date()): Validation<SignUpData> {
  const errors: FieldError[] = [];
  const phone = normalizeLibyanMobile(input.phone);
  if (!phone.ok) errors.push({ field: 'phone', code: phone.error });
  checkPassword(input.password ?? '', errors);
  // Compared exactly (no trimming), like the password itself.
  if (input.password && input.passwordConfirm !== input.password) {
    errors.push({ field: 'passwordConfirm', code: 'password_mismatch' });
  }

  const name = validateFullName(input.fullName);
  if (!name.ok) errors.push({ field: 'fullName', code: name.error });

  const document = validateIdentityDocument(input, today);
  if (!document.ok) errors.push(document.error);

  if (errors.length > 0 || !phone.ok || !document.ok || !name.ok) return { ok: false, errors };
  return {
    ok: true,
    value: {
      phone: phone.value,
      password: input.password,
      fullName: name.value,
      identityDocument: document.value,
    },
  };
}

/**
 * Sign-in only checks that both fields are present and the phone is well-formed.
 * Length rules are NOT applied here: an account created under older rules must still be able to sign in,
 * and the server decides whether the password is right.
 */
export function validateSignIn(input: SignInInput): Validation<SignInData> {
  const errors: FieldError[] = [];
  const phone = normalizeLibyanMobile(input.phone);
  if (!phone.ok) errors.push({ field: 'phone', code: phone.error });
  if (!input.password) errors.push({ field: 'password', code: 'password_required' });

  if (errors.length > 0 || !phone.ok) return { ok: false, errors };
  return { ok: true, value: { phone: phone.value, password: input.password } };
}

/**
 * The full name, at sign-up and in «حسابي» (FR-ID-10): spaces at the ends removed and runs of spaces made one; required; at most
 * FULL_NAME_MAX_LENGTH characters.
 */
export function validateFullName(
  raw: string | null | undefined,
): { ok: true; value: string } | { ok: false; error: 'full_name_required' | 'full_name_too_long' } {
  const name = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (name === '') return { ok: false, error: 'full_name_required' };
  if ([...name].length > FULL_NAME_MAX_LENGTH) return { ok: false, error: 'full_name_too_long' };
  return { ok: true, value: name };
}

export interface PasswordChangeInput {
  currentPassword: string;
  password: string;
  passwordConfirm: string;
}

/**
 * Changing the password in «حسابي» (FR-ID-10, owner's decision 7 Dec 2026): the current password is asked first, so someone holding
 * a phone left signed in cannot take the account. The new one follows the sign-up rules, must be typed twice, and must differ
 * from the current one. Whether the current one is RIGHT is checked by the auth provider, not here.
 */
export function validatePasswordChange(input: PasswordChangeInput): Validation<{ currentPassword: string; password: string }> {
  const errors: FieldError[] = [];
  if (!input.currentPassword) errors.push({ field: 'currentPassword', code: 'current_password_required' });
  checkPassword(input.password ?? '', errors);
  if (input.password && input.passwordConfirm !== input.password) {
    errors.push({ field: 'passwordConfirm', code: 'password_mismatch' });
  }
  if (input.currentPassword && input.password && input.password === input.currentPassword && errors.length === 0) {
    errors.push({ field: 'password', code: 'password_unchanged' });
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { currentPassword: input.currentPassword, password: input.password } };
}
