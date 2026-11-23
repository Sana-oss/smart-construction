'use client';

// The new share link (3.11; design S05.1 «مشاركة تقرير» since 23 Nov 2026): a name, the sections to show, the period, how long.
// The money summary is unticked by default and needs the owner's confirmation (it reverses «the link never shows money»). After it
// is made, the link is shown ONCE with a copy button (only its hash is stored). The Server Action comes from the page (src/app).

import { useActionState, useEffect, useState } from 'react';
import { recentMonths, SHARE_DEFAULT_DAYS, SHARE_DURATIONS_DAYS, SHARE_SCOPES, SHARE_SCOPES_OFF_BY_DEFAULT, type ShareField } from '../domain/share-link';
import { longDateAr, monthAr } from './share-dates';
import type { ShareFormState } from './share-form-state';
import { shareTextAr } from './share-messages.ar';
import styles from './share.module.css';

const t = shareTextAr;

export function ShareLinkForm({ action, today }: { action: (prev: ShareFormState, form: FormData) => Promise<ShareFormState>; today: string }) {
  const [state, formAction, pending] = useActionState(action, {} as ShareFormState);
  // After a refusal the form is rebuilt (key) with what the owner chose; otherwise with the defaults.
  const v = state.values;
  // Is «الملخص المالي» ticked now? Follows the box, and is set again when the form is rebuilt (a refusal, or a new link made).
  const [money, setMoney] = useState(false);
  useEffect(() => {
    setMoney(v?.scope.includes('money') ?? false);
  }, [v, state.created]);
  const moneyShown = money;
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

      <form action={formAction} noValidate key={state.created ? state.created.url : JSON.stringify(v ?? {})}>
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
          <input id="label" name="label" type="text" autoComplete="off" defaultValue={v?.label ?? ''} className={styles.input} aria-invalid={errors.label ? true : undefined} aria-describedby={errors.label ? 'label-error' : undefined} />
          <p className={styles.hint}>{t.form.labelHint}</p>
          {errorOf('label')}
        </div>

        <fieldset className={styles.field} aria-describedby={errors.scope ? 'scope-error' : undefined}>
          <legend className={styles.label}>{t.form.scope}</legend>
          {SHARE_SCOPES.map((s) => (
            <label key={s} className={styles.checkRow}>
              <input
                type="checkbox"
                name="scope"
                value={s}
                defaultChecked={v ? v.scope.includes(s) : !SHARE_SCOPES_OFF_BY_DEFAULT.includes(s)}
                onChange={s === 'money' ? (e) => setMoney(e.currentTarget.checked) : undefined}
              />
              <span>
                {t.form.scopes[s].title}
                <small>{t.form.scopes[s].note}</small>
              </span>
            </label>
          ))}
          {moneyShown && (
            <label className={`${styles.checkRow} ${styles.warning}`}>
              <input type="checkbox" name="moneyConfirmed" value="yes" defaultChecked={v?.moneyConfirmed ?? false} />
              <span>{t.form.moneyConfirm}</span>
            </label>
          )}
          {errorOf('scope')}
        </fieldset>

        <div className={styles.field}>
          <label htmlFor="period" className={styles.label}>
            {t.form.period}
          </label>
          <select id="period" name="period" className={styles.input} defaultValue={v?.period ?? ''} aria-invalid={errors.period ? true : undefined}>
            <option value="">{t.form.periodAll}</option>
            {recentMonths(today).map((m) => (
              <option key={m} value={m}>
                {monthAr(m)}
              </option>
            ))}
          </select>
          <p className={styles.hint}>{t.form.periodHint}</p>
          {errorOf('period')}
        </div>

        <div className={styles.field}>
          <label htmlFor="days" className={styles.label}>
            {t.form.days}
          </label>
          <select id="days" name="days" className={styles.input} defaultValue={v?.days || String(SHARE_DEFAULT_DAYS)} aria-invalid={errors.days ? true : undefined}>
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
