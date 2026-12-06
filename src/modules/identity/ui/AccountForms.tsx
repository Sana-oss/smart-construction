'use client';

// The two forms of «حسابي» (FR-ID-10): the name, and the password. Each posts to its Server Action (account-actions.ts), so it
// also works before JavaScript loads. Messages come back per field, or for the whole form.

import { useActionState } from 'react';
import { changePasswordAction, saveFullNameAction } from './account-actions';
import type { AccountFormState } from './account-form-state';
import { accountTextAr as t } from './account-messages.ar';
import styles from './members.module.css';

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className={styles.fieldError}>
      {message}
    </p>
  ) : null;
}

function Result({ state }: { state: AccountFormState }) {
  if (state.formError) {
    return (
      <p role="alert" className={styles.errorSummary}>
        {state.formError}
      </p>
    );
  }
  return state.saved ? (
    <p role="status" className={styles.info}>
      {state.saved}
    </p>
  ) : null;
}

export function NameForm({ fullName, phone }: { fullName: string; phone: string | null }) {
  const [state, action, pending] = useActionState(saveFullNameAction, {} as AccountFormState);
  const error = state.fieldErrors?.fullName;
  return (
    <form action={action} noValidate>
      <Result state={state} />
      <div className={styles.field}>
        <label htmlFor="fullName" className={styles.label}>
          {t.details.fullName}
        </label>
        <input
          id="fullName"
          name="fullName"
          autoComplete="name"
          // key: show the saved (tidied) name after a save; React resets the form after its action.
          key={state.fullName ?? fullName}
          defaultValue={state.fullName ?? fullName}
          required
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'fullName-error' : 'fullName-hint'}
        />
        <p id="fullName-hint" className={styles.hint}>
          {t.details.fullNameHint}
        </p>
        <FieldError id="fullName-error" message={error} />
      </div>
      <div className={styles.field}>
        <label htmlFor="phone" className={styles.label}>
          {t.details.phone}
        </label>
        <input
          id="phone"
          value={phone ?? t.details.noPhone}
          readOnly
          dir="ltr"
          className={styles.input}
          aria-describedby="phone-hint"
        />
        <p id="phone-hint" className={styles.hint}>
          {t.details.phoneHint}
        </p>
      </div>
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? t.details.saving : t.details.save}
      </button>
    </form>
  );
}

const PASSWORD_FIELDS = [
  { name: 'currentPassword', label: t.password.current, autoComplete: 'current-password', hint: undefined },
  { name: 'password', label: t.password.next, autoComplete: 'new-password', hint: t.password.nextHint },
  { name: 'passwordConfirm', label: t.password.confirm, autoComplete: 'new-password', hint: undefined },
] as const;

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, {} as AccountFormState);
  return (
    <form action={action} noValidate>
      <Result state={state} />
      {PASSWORD_FIELDS.map((f) => {
        const error = state.fieldErrors?.[f.name];
        const describedBy = [f.hint ? `${f.name}-hint` : null, error ? `${f.name}-error` : null].filter(Boolean).join(' ');
        return (
          <div key={f.name} className={styles.field}>
            <label htmlFor={f.name} className={styles.label}>
              {f.label}
            </label>
            <input
              id={f.name}
              name={f.name}
              type="password"
              autoComplete={f.autoComplete}
              dir="ltr"
              required
              className={styles.input}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy || undefined}
            />
            {f.hint && (
              <p id={`${f.name}-hint`} className={styles.hint}>
                {f.hint}
              </p>
            )}
            <FieldError id={`${f.name}-error`} message={error} />
          </div>
        );
      })}
      <p className={styles.hint}>{t.password.note}</p>
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? t.password.saving : t.password.save}
      </button>
    </form>
  );
}
