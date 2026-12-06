'use client';

// The weekly report's settings (3.21, FR-NTF-03): on or off, the email it goes to, and the day; and the daily task and payment alerts
// (FR-NTF-06, FR-NTF-07; D18). The Server Action comes from the page.

import { useActionState } from 'react';
import { WEEKDAYS, type Weekday } from '../domain/weekly-report';
import { reportTextAr, weekdayAr } from './messages.ar';
import type { ReportFormState } from './report-form-state';
import styles from './report.module.css';

const t = reportTextAr.form;

interface Props {
  action: (prev: ReportFormState, form: FormData) => Promise<ReportFormState>;
  initial: { enabled: boolean; email: string | null; weekday: Weekday; taskAlerts: boolean; paymentAlerts: boolean };
}

export function WeeklyReportForm({ action, initial }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as ReportFormState);
  const v = state.values ?? {
    enabled: initial.enabled,
    email: initial.email ?? '',
    weekday: initial.weekday,
    taskAlerts: initial.taskAlerts,
    paymentAlerts: initial.paymentAlerts,
  };
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} noValidate>
      {state.saved && (
        <p role="status" className={styles.info}>
          {reportTextAr.saved}
        </p>
      )}
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}

      <label className={styles.checkRow}>
        <input type="checkbox" name="enabled" defaultChecked={v.enabled} />
        <span>
          {t.enabled}
          <small>{t.enabledNote}</small>
        </span>
      </label>

      <div className={styles.field}>
        <label htmlFor="email" className={styles.label}>
          {t.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          defaultValue={v.email}
          className={styles.input}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'email-error' : 'email-hint'}
        />
        <p id="email-hint" className={styles.hint}>
          {t.emailHint}
        </p>
        {errors.email && (
          <p id="email-error" role="alert" className={styles.fieldError}>
            {errors.email}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="weekday" className={styles.label}>
          {t.weekday}
        </label>
        <select id="weekday" name="weekday" defaultValue={v.weekday} className={styles.input} aria-invalid={errors.weekday ? true : undefined}>
          {WEEKDAYS.map((d) => (
            <option key={d} value={d}>
              {weekdayAr[d]}
            </option>
          ))}
        </select>
        {errors.weekday && (
          <p role="alert" className={styles.fieldError}>
            {errors.weekday}
          </p>
        )}
      </div>

      {/* D18 (6 Dec 2026): the daily alerts share the email above; each is off until the owner turns it on. */}
      <fieldset id="alerts" className={styles.field}>
        <legend className={styles.label}>{t.alertsTitle}</legend>
        <p className={styles.hint}>{t.alertsNote}</p>
        <label className={styles.checkRow}>
          <input type="checkbox" name="taskAlerts" defaultChecked={v.taskAlerts} />
          <span>
            {t.taskAlerts}
            <small>{t.taskAlertsNote}</small>
          </span>
        </label>
        <label className={styles.checkRow}>
          <input type="checkbox" name="paymentAlerts" defaultChecked={v.paymentAlerts} />
          <span>
            {t.paymentAlerts}
            <small>{t.paymentAlertsNote}</small>
          </span>
        </label>
      </fieldset>

      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? t.saving : t.save}
      </button>
    </form>
  );
}
