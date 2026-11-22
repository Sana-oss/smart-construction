'use client';

// «تسجيل جرد جديد» for one line (design S25.1; FR-MAT-07). The owner or the engineer types what is left; the phase is
// optional and starts on the line's own phase. Nothing is computed here (rule R5): the result shows once saved.

import { useActionState, useEffect, useState } from 'react';
import type { StockFormState } from './stock-actions';
import { stockTextAr } from './messages.ar';
import styles from './materials.module.css';

const t = stockTextAr;

interface Props {
  action: (prev: StockFormState, form: FormData) => Promise<StockFormState>;
  unit: string;
  phases: { id: string; name: string }[];
  defaultPhaseId: string | null;
}

export function StockCountForm({ action, unit, phases, defaultPhaseId }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as StockFormState);
  // One id per form: a resent form (double tap, weak connection) records nothing new.
  const [clientOpId, setClientOpId] = useState('');
  useEffect(() => {
    setClientOpId(crypto.randomUUID());
  }, []);
  const errors = state.fieldErrors ?? {};
  const values = state.values ?? { phaseId: defaultPhaseId ?? '' };
  const opId = state.values?.clientOpId || clientOpId;

  return (
    <form action={formAction} noValidate key={JSON.stringify(state.values ?? {})} aria-labelledby="stock-form-title">
      <h2 id="stock-form-title" className={styles.label}>
        {t.formTitle}
      </h2>
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}
      <input type="hidden" name="clientOpId" value={opId} />
      <div className={styles.field}>
        <label htmlFor="remaining" className={styles.label}>
          {t.remainingField(unit)} <span aria-hidden="true">*</span>
        </label>
        <input
          id="remaining"
          name="remaining"
          type="text"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          className={styles.input}
          defaultValue={values.remaining ?? ''}
          aria-invalid={errors.remaining ? true : undefined}
          aria-describedby={errors.remaining ? 'remaining-error' : 'remaining-hint'}
        />
        <p id="remaining-hint" className={styles.hint}>
          {t.remainingHint}
        </p>
        {errors.remaining && (
          <p id="remaining-error" className={styles.fieldError}>
            {errors.remaining}
          </p>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor="phaseId" className={styles.label}>
          {t.phase}
        </label>
        <select id="phaseId" name="phaseId" className={styles.input} defaultValue={values.phaseId ?? ''} aria-invalid={errors.phaseId ? true : undefined}>
          <option value="">{t.noPhase}</option>
          {phases.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {errors.phaseId && <p className={styles.fieldError}>{errors.phaseId}</p>}
      </div>
      <button type="submit" className={styles.primary} disabled={pending || opId === ''}>
        {pending ? t.submitting : t.submit}
      </button>
    </form>
  );
}
