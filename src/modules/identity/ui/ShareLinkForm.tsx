'use client';

// The new share link (3.11): a name, the sections to show, how long. After it is made, the link is shown ONCE with a copy
// button (only its hash is stored). The Server Action comes from the page (src/app), because it needs the project.

import { useActionState, useState } from 'react';
import { SHARE_DEFAULT_DAYS, SHARE_DURATIONS_DAYS, SHARE_SCOPES, type ShareField } from '../domain/share-link';
import { longDateAr } from './share-dates';
import type { ShareFormState } from './share-form-state';
import { shareTextAr } from './share-messages.ar';
import styles from './share.module.css';

const t = shareTextAr;

export function ShareLinkForm({ action }: { action: (prev: ShareFormState, form: FormData) => Promise<ShareFormState> }) {
  const [state, formAction, pending] = useActionState(action, {} as ShareFormState);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const errors = state.fieldErrors ?? {};
  const errorOf = (name: ShareField) =>
    errors[name] && (
      <p id={`${name}-error`} role="alert" className={styles.fieldError}>
        {errors[name]}
      </p>
    );

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
  }

  return (
    <>
      {state.created && (
        <div className={styles.created} role="status">
          <strong>{t.created.title}</strong>
          <p>{t.created.once}</p>
          <p className={styles.url} data-testid="share-url">
            {state.created.url}
          </p>
          <p className={styles.hint}>{t.created.until(longDateAr(state.created.expiresAt))}</p>
          <button type="button" className={styles.primary} onClick={() => void copyLink(state.created!.url)}>
            {t.created.copy}
          </button>
          {copy === 'copied' && <p role="status">{t.created.copied}</p>}
          {copy === 'failed' && <p role="alert">{t.created.copyFailed}</p>}
        </div>
      )}

      <form action={formAction} noValidate key={state.created ? state.created.url : 'form'}>
        <h2 className={styles.sectionTitle}>{t.form.title}</h2>
        {state.formError && (
          <p role="alert" className={styles.errorSummary}>
            {state.formError}
          </p>
        )}

        <div className={styles.field}>
          <label htmlFor="label" className={styles.label}>
            {t.form.label} <small className={styles.optional}>({t.form.optional})</small>
          </label>
          <input id="label" name="label" type="text" autoComplete="off" className={styles.input} aria-invalid={errors.label ? true : undefined} aria-describedby={errors.label ? 'label-error' : undefined} />
          <p className={styles.hint}>{t.form.labelHint}</p>
          {errorOf('label')}
        </div>

        <fieldset className={styles.field} aria-describedby={errors.scope ? 'scope-error' : undefined}>
          <legend className={styles.label}>{t.form.scope}</legend>
          {SHARE_SCOPES.map((s) => (
            <label key={s} className={styles.checkRow}>
              <input type="checkbox" name="scope" value={s} defaultChecked />
              <span>
                {t.form.scopes[s].title}
                <small>{t.form.scopes[s].note}</small>
              </span>
            </label>
          ))}
          {errorOf('scope')}
        </fieldset>

        <div className={styles.field}>
          <label htmlFor="days" className={styles.label}>
            {t.form.days}
          </label>
          <select id="days" name="days" className={styles.input} defaultValue={String(SHARE_DEFAULT_DAYS)} aria-invalid={errors.days ? true : undefined}>
            {SHARE_DURATIONS_DAYS.map((d) => (
              <option key={d} value={d}>
                {t.form.daysOption[d]}
              </option>
            ))}
          </select>
          {errorOf('days')}
        </div>

        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? t.form.submitting : t.form.submit}
        </button>
      </form>
    </>
  );
}
