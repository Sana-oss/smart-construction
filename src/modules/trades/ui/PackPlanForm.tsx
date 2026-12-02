'use client';

// The owner's form for a pack's plan (3.22 slice 2; design S29.2): the estimated budget and the contract, chosen from the project's own
// contracts. Saved through savePackPlanAction; RLS decides for real.

import { useActionState } from 'react';
import { savePackPlanAction } from './plan-actions';
import type { PlanFormState } from './plan-state';
import { planTextAr as t } from './messages.ar';
import styles from './trades.module.css';

interface Props {
  trade: string;
  phaseId: string;
  budgetLyd: string | null;
  contractId: string | null;
  contracts: { id: string; title: string }[];
}

export function PackPlanForm({ trade, phaseId, budgetLyd, contractId, contracts }: Props) {
  const [state, action, pending] = useActionState(savePackPlanAction.bind(null, trade, phaseId), {} as PlanFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className={styles.form} noValidate key={JSON.stringify(state.values ?? {})}>
      {state.formError && (
        <p className={styles.fieldError} role="alert">
          {state.formError}
        </p>
      )}
      <div className={styles.field}>
        <label htmlFor="budgetLyd" className={styles.label}>
          {t.budgetLabel}
        </label>
        <input
          id="budgetLyd"
          name="budgetLyd"
          type="text"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          className={styles.input}
          defaultValue={state.values?.budgetLyd ?? budgetLyd ?? ''}
          aria-invalid={errors.budgetLyd ? true : undefined}
          aria-describedby={['budgetLyd-hint', errors.budgetLyd && 'budgetLyd-error'].filter(Boolean).join(' ')}
        />
        <p id="budgetLyd-hint" className={styles.hint}>
          {t.budgetHint}
        </p>
        {errors.budgetLyd && (
          <p id="budgetLyd-error" className={styles.fieldError}>
            {errors.budgetLyd}
          </p>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor="contractId" className={styles.label}>
          {t.contractLabel}
        </label>
        <select id="contractId" name="contractId" className={styles.input} defaultValue={state.values?.contractId ?? contractId ?? ''}>
          <option value="">{t.noContract}</option>
          {contracts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        {contracts.length === 0 && <p className={styles.hint}>{t.noContracts}</p>}
        {errors.contractId && <p className={styles.fieldError}>{errors.contractId}</p>}
      </div>
      <button type="submit" className={styles.secondary} disabled={pending}>
        {pending ? t.saving : t.save}
      </button>
    </form>
  );
}
