import { describe, expect, it } from 'vitest';
import {
  FULL_NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateFullName,
  validatePasswordChange,
  validateSignIn,
  validateSignUp,
  type SignUpInput,
} from './credentials';

const good: SignUpInput = {
  phone: '0912345678',
  password: 'strong-pass',
  passwordConfirm: 'strong-pass',
  fullName: '  علي   محمد ',
  nationality: 'libyan',
  nationalId: '119850012345',
};

/** Same input with a new password typed identically in both fields. */
const withPassword = (password: string): SignUpInput => ({ ...good, password, passwordConfirm: password });

describe('validateSignUp', () => {
  it('normalizes phone, name and identity document', () => {
    expect(validateSignUp(good)).toEqual({
      ok: true,
      value: {
        phone: '+218912345678',
        password: 'strong-pass',
        fullName: 'علي محمد',
        identityDocument: { nationality: 'libyan', nationalId: '119850012345' },
      },
    });
  });

  it('requires the identity document (FR-ID-06)', () => {
    expect(validateSignUp({ ...good, nationality: undefined })).toEqual({
      ok: false,
      errors: [{ field: 'nationality', code: 'nationality_required' }],
    });
  });

  it('requires the full name (design S01.3)', () => {
    expect(validateSignUp({ ...good, fullName: '   ' })).toEqual({
      ok: false,
      errors: [{ field: 'fullName', code: 'full_name_required' }],
    });
  });

  it('requires the confirmation to match the password exactly', () => {
    expect(validateSignUp({ ...good, passwordConfirm: 'strong-pass ' })).toEqual({
      ok: false,
      errors: [{ field: 'passwordConfirm', code: 'password_mismatch' }],
    });
  });

  it('does not trim the password', () => {
    const r = validateSignUp(withPassword(' pass word '));
    expect(r.ok && r.value.password).toBe(' pass word ');
  });

  it('reports every invalid field at once', () => {
    const r = validateSignUp({ phone: '123', password: 'short', passwordConfirm: 'other', fullName: 'x'.repeat(101) });
    expect(r).toEqual({
      ok: false,
      errors: [
        { field: 'phone', code: 'phone_invalid' },
        { field: 'password', code: 'password_too_short' },
        { field: 'passwordConfirm', code: 'password_mismatch' },
        { field: 'fullName', code: 'full_name_too_long' },
        { field: 'nationality', code: 'nationality_required' },
      ],
    });
  });

  it('enforces the password bounds', () => {
    expect(validateSignUp(withPassword(''))).toMatchObject({ errors: [{ code: 'password_required' }] });
    expect(validateSignUp(withPassword('a'.repeat(PASSWORD_MIN_LENGTH))).ok).toBe(true);
    expect(validateSignUp(withPassword('a'.repeat(73)))).toMatchObject({ errors: [{ code: 'password_too_long' }] });
    // 8 Arabic letters = 8 characters (minimum met) but 16 bytes: length is counted in characters
    expect(validateSignUp(withPassword('كلمةسرّا')).ok).toBe(true);
  });
});

describe('validateSignIn', () => {
  it('accepts an old short password (server decides)', () => {
    expect(validateSignIn({ phone: '0921234567', password: 'abc' })).toEqual({
      ok: true,
      value: { phone: '+218921234567', password: 'abc' },
    });
  });

  it('requires both fields', () => {
    expect(validateSignIn({ phone: '', password: '' })).toEqual({
      ok: false,
      errors: [
        { field: 'phone', code: 'phone_required' },
        { field: 'password', code: 'password_required' },
      ],
    });
  });
});

describe('validateFullName (FR-ID-10)', () => {
  it('tidies the spaces', () => {
    expect(validateFullName('  علي   محمد ')).toEqual({ ok: true, value: 'علي محمد' });
  });

  it('requires a name', () => {
    expect(validateFullName('   ')).toEqual({ ok: false, error: 'full_name_required' });
    expect(validateFullName(null)).toEqual({ ok: false, error: 'full_name_required' });
  });

  it('refuses a name that is too long', () => {
    expect(validateFullName('أ'.repeat(FULL_NAME_MAX_LENGTH + 1))).toEqual({ ok: false, error: 'full_name_too_long' });
    expect(validateFullName('أ'.repeat(FULL_NAME_MAX_LENGTH)).ok).toBe(true);
  });
});

describe('validatePasswordChange (FR-ID-10)', () => {
  const good = { currentPassword: 'old-password', password: 'new-password', passwordConfirm: 'new-password' };

  it('accepts a new password typed twice', () => {
    expect(validatePasswordChange(good)).toEqual({ ok: true, value: { currentPassword: 'old-password', password: 'new-password' } });
  });

  it('asks for the current password first', () => {
    const r = validatePasswordChange({ ...good, currentPassword: '' });
    expect(r).toEqual({ ok: false, errors: [{ field: 'currentPassword', code: 'current_password_required' }] });
  });

  it('applies the sign-up rules to the new one', () => {
    const r = validatePasswordChange({ ...good, password: 'short', passwordConfirm: 'short' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toContainEqual({ field: 'password', code: 'password_too_short' });
  });

  it('refuses a confirmation that does not match', () => {
    const r = validatePasswordChange({ ...good, passwordConfirm: 'new-passwordX' });
    expect(r).toEqual({ ok: false, errors: [{ field: 'passwordConfirm', code: 'password_mismatch' }] });
  });

  it('refuses the same password as now', () => {
    const r = validatePasswordChange({ currentPassword: 'same-password', password: 'same-password', passwordConfirm: 'same-password' });
    expect(r).toEqual({ ok: false, errors: [{ field: 'password', code: 'password_unchanged' }] });
  });

  it('never trims passwords', () => {
    expect(validatePasswordChange({ currentPassword: 'pass word', password: ' new pass ', passwordConfirm: ' new pass ' }).ok).toBe(true);
  });
});
