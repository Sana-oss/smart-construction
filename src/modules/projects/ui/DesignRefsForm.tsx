'use client';

// Edit the project's design references (engineering review §5.4). The owner only (the page checks; RLS enforces). Every field is
// optional and typed from the drawings; nothing is suggested.

import Link from 'next/link';
import { useActionState } from 'react';
import { DESIGN_REF_FIELDS, DESIGN_REF_MAX, type DesignRefField, type DesignRefs } from '../domain/design-refs';
import { saveDesignRefsAction, type DesignRefsFormState } from './design-refs-actions';
import { BackIcon } from './icons';
import { designRefsTextAr as t } from './messages.ar';
import styles from './wizard.module.css';

const FORM_ID = 'design-refs-form';

interface Props {
  projectId: string;
  refs: DesignRefs | null;
  today: string;
  backHref: string;
}

export function DesignRefsForm({ projectId, refs, today, backHref }: Props) {
  const [state, formAction, pending] = useActionState(saveDesignRefsAction.bind(null, projectId), {} as DesignRefsFormState);
  const errors = state.fieldErrors ?? {};
  const value = (f: DesignRefField) => state.values?.[f] ?? refs?.[f] ?? '';

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        <form id={FORM_ID} action={formAction} noValidate key={JSON.stringify(state.values ?? {})}>
          {state.formError && (
            <p role="alert" className={styles.errorSummary}>
              {state.formError}
            </p>
          )}
          {DESIGN_REF_FIELDS.map((f) => {
            const hint = t.hints[f];
            const describedBy = [errors[f] && `${f}-error`, hint && `${f}-hint`].filter(Boolean).join(' ') || undefined;
            return (
              <div key={f} className={styles.field}>
                <label htmlFor={f} className={styles.label}>
                  {t.fields[f]}
                </label>
                <input
                  id={f}
                  name={f}
                  type={f === 'drawingsRevisedOn' ? 'date' : 'text'}
                  max={f === 'drawingsRevisedOn' ? today : undefined}
                  maxLength={f === 'drawingsRevisedOn' ? undefined : DESIGN_REF_MAX[f]}
                  autoComplete="off"
                  className={styles.input}
                  defaultValue={value(f)}
                  aria-invalid={errors[f] ? true : undefined}
                  aria-describedby={describedBy}
                />
                {hint && (
                  <p id={`${f}-hint`} className={styles.helper}>
                    {hint}
                  </p>
                )}
                {errors[f] && (
                  <p id={`${f}-error`} className={styles.fieldError}>
                    {errors[f]}
                  </p>
                )}
              </div>
            );
          })}
          <p className={styles.helper}>{t.note}</p>
        </form>
      </div>

      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={pending}>
          {pending ? t.saving : t.save}
        </button>
        <Link href={backHref} className={styles.secondary}>
          {t.cancel}
        </Link>
      </div>
    </main>
  );
}
