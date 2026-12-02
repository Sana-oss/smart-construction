'use client';

// The test results and the inspection of one pour, after the pour (engineering review §5.2): the lab's results usually arrive days
// later. Saved through updatePourFollowUpAction (Server Action); RLS decides who may write.

import Link from 'next/link';
import { useActionState } from 'react';
import type { PourRecord } from '../application/concrete';
import type { PourFollowUpField } from '../domain/concrete';
import { updatePourFollowUpAction, type PourFollowUpState } from './concrete-actions';
import { BackIcon } from './icons';
import { concreteTextAr, pourFollowUpTextAr as f } from './messages.ar';
import styles from './quality.module.css';

const t = concreteTextAr.form;
const FORM_ID = 'pour-follow-up-form';

interface Props {
  pour: PourRecord;
  today: string;
  backHref: string;
}

export function PourFollowUpForm({ pour, today, backHref }: Props) {
  const [state, formAction, pending] = useActionState(updatePourFollowUpAction.bind(null, pour.id), {} as PourFollowUpState);
  const errors = state.fieldErrors ?? {};
  const value = (k: PourFollowUpField) => state.values?.[k] ?? pour[k] ?? '';
  const field = (k: PourFollowUpField, label: string, opts: { type?: 'text' | 'date'; hint?: string } = {}) => (
    <div className={styles.field}>
      <label htmlFor={k} className={styles.label}>
        {label}
      </label>
      <input
        id={k}
        name={k}
        type={opts.type ?? 'text'}
        max={opts.type === 'date' ? today : undefined}
        autoComplete="off"
        className={styles.input}
        defaultValue={value(k)}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={[errors[k] && `${k}-error`, opts.hint && `${k}-hint`].filter(Boolean).join(' ') || undefined}
      />
      {opts.hint && (
        <p id={`${k}-hint`} className={styles.hint}>
          {opts.hint}
        </p>
      )}
      {errors[k] && (
        <p id={`${k}-error`} className={styles.fieldError}>
          {errors[k]}
        </p>
      )}
    </div>
  );

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={concreteTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{f.title}</h1>
          <p className={styles.subtitle}>{pour.element}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        <form id={FORM_ID} action={formAction} noValidate key={JSON.stringify(state.values ?? {})}>
          {state.formError && (
            <p role="alert" className={styles.errorSummary}>
              {state.formError}
            </p>
          )}
          <p className={styles.label}>{t.inspectionGroup}</p>
          {field('inspectedBy', t.inspectedBy)}
          {field('inspectedOn', t.inspectedOn, { type: 'date' })}
          {field('testResults', t.testResults, { hint: t.testResultsHint })}
        </form>
      </div>

      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={pending}>
          {pending ? f.submitting : f.submit}
        </button>
        <Link href={backHref} className={styles.secondary}>
          {f.cancel}
        </Link>
      </div>
    </main>
  );
}
