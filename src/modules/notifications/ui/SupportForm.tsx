'use client';

// The support form (FR-NTF-08): the kind and the message. The Server Action comes from the page (it needs the project and the sender).
// After a send the form is emptied and a thank-you shown.

import { useActionState } from 'react';
import { SUPPORT_KINDS, SUPPORT_MESSAGE_MAX, SUPPORT_MESSAGE_MIN } from '../domain/support';
import { supportTextAr } from './messages.ar';
import type { SupportFormState } from './support-form-state';
import styles from './report.module.css';

const t = supportTextAr.form;

interface Props {
  action: (prev: SupportFormState, form: FormData) => Promise<SupportFormState>;
}

export function SupportForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as SupportFormState);
  const v = state.values ?? { kind: '', message: '' };
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} noValidate key={state.sent ? 'sent' : 'open'}>
      {state.sent && (
        <p role="status" className={styles.info}>
          {supportTextAr.sent}
        </p>
      )}
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}

      <fieldset className={styles.field} aria-invalid={errors.kind ? true : undefined} aria-describedby={errors.kind ? 'kind-error' : undefined}>
        <legend className={styles.label}>{t.kind}</legend>
        {SUPPORT_KINDS.map((k) => (
          <label key={k} className={styles.checkRow}>
            <input type="radio" name="kind" value={k} defaultChecked={v.kind === k} />
            <span>
              {t.kinds[k]}
              <small>{t.kindNotes[k]}</small>
            </span>
          </label>
        ))}
        {errors.kind && (
          <p id="kind-error" role="alert" className={styles.fieldError}>
            {errors.kind}
          </p>
        )}
      </fieldset>

      <div className={styles.field}>
        <label htmlFor="message" className={styles.label}>
          {t.message}
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          maxLength={SUPPORT_MESSAGE_MAX}
          defaultValue={v.message}
          className={styles.input}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? 'message-error message-hint' : 'message-hint'}
        />
        <p id="message-hint" className={styles.hint}>
          {t.messageHint(SUPPORT_MESSAGE_MIN, SUPPORT_MESSAGE_MAX)}
        </p>
        {errors.message && (
          <p id="message-error" role="alert" className={styles.fieldError}>
            {errors.message}
          </p>
        )}
      </div>

      <p className={styles.hint}>{supportTextAr.privacy}</p>

      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? t.sending : t.send}
      </button>
    </form>
  );
}
