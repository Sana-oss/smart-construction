'use client';

// The two forms of the review screen (FR-MAT-14): a price from a bulletin, which joins the queue as a suggestion, and a new
// market material. Reviewers only: the database refuses anyone else (0052).

import { useActionState } from 'react';
import { PRICE_BASES, type MarketMaterial, type MarketMaterialField, type SuggestionField } from '../domain/market';
import { addMarketMaterialAction, suggestPriceAction, type MarketFormState } from './market-actions';
import { marketTextAr, priceBasisAr, qtyTextAr } from './messages.ar';
import styles from './materials.module.css';

const t = marketTextAr.review;

function Field<F extends string>({
  name,
  label,
  state,
  required,
  hint,
  type = 'text',
  numeric,
  ltr,
}: {
  name: F;
  label: string;
  state: MarketFormState<F>;
  required: boolean;
  hint?: string;
  type?: 'text' | 'date' | 'url';
  numeric?: boolean;
  ltr?: boolean;
}) {
  const error = state.fieldErrors?.[name];
  const describedBy = [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label} {required ? <span aria-hidden="true">*</span> : <small className={styles.optional}>({qtyTextAr.optional})</small>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        inputMode={numeric ? 'decimal' : undefined}
        dir={numeric || ltr ? 'ltr' : undefined}
        autoComplete="off"
        className={styles.input}
        defaultValue={state.values?.[name] ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {hint && (
        <p id={`${name}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}

export function SuggestionForm({ materials, today, cities }: { materials: MarketMaterial[]; today: string; cities: readonly string[] }) {
  const [state, formAction, pending] = useActionState(suggestPriceAction, {} as MarketFormState<SuggestionField>);
  const values = state.values ?? { observedOn: today, sourceKind: 'web' };
  const error = (name: SuggestionField) =>
    state.fieldErrors?.[name] && (
      <p id={`${name}-error`} className={styles.fieldError}>
        {state.fieldErrors[name]}
      </p>
    );
  const materialError = state.fieldErrors?.materialId;
  return (
    <form action={formAction} noValidate key={JSON.stringify(state.values ?? {})} aria-labelledby="suggest-title">
      <h2 id="suggest-title" className={styles.label}>
        {t.suggestTitle}
      </h2>
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}
      <div className={styles.field}>
        <label htmlFor="materialId" className={styles.label}>
          {t.material} <span aria-hidden="true">*</span>
        </label>
        <select
          id="materialId"
          name="materialId"
          className={styles.input}
          defaultValue={values.materialId ?? ''}
          aria-invalid={materialError ? true : undefined}
          aria-describedby={materialError ? 'materialId-error' : undefined}
        >
          <option value="">{t.choose}</option>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} · {m.unit}
            </option>
          ))}
        </select>
        {materialError && (
          <p id="materialId-error" className={styles.fieldError}>
            {materialError}
          </p>
        )}
      </div>
      <Field name="price" label={t.price} state={{ ...state, values }} required numeric />
      <div className={styles.field}>
        <label htmlFor="city" className={styles.label}>
          {t.city}
        </label>
        <select
          id="city"
          name="city"
          className={styles.input}
          defaultValue={values.city ?? ''}
          aria-invalid={state.fieldErrors?.city ? true : undefined}
          aria-describedby={['city-hint', state.fieldErrors?.city && 'city-error'].filter(Boolean).join(' ')}
        >
          <option value="">{t.generalCity}</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <p id="city-hint" className={styles.hint}>
          {t.cityHint}
        </p>
        {error('city')}
      </div>
      <Field name="observedOn" label={t.observedOn} state={{ ...state, values }} required type="date" ltr />
      <fieldset className={styles.rowGroup} aria-describedby={state.fieldErrors?.sourceKind ? 'sourceKind-error' : undefined}>
        <legend className={styles.label}>
          {t.sourceKind} <span aria-hidden="true">*</span>
        </legend>
        {(['web', 'market'] as const).map((kind) => (
          <label key={kind} className={styles.hint}>
            <input type="radio" name="sourceKind" value={kind} defaultChecked={(values.sourceKind ?? 'web') === kind} />{' '}
            {kind === 'web' ? t.sourceWeb : t.sourceMarket}
          </label>
        ))}
        {error('sourceKind')}
      </fieldset>
      <Field name="sourceUrl" label={t.sourceUrl} state={{ ...state, values }} required={false} type="url" ltr hint={t.sourceHint} />
      <Field name="sourcePlace" label={t.sourcePlace} state={{ ...state, values }} required={false} hint={t.sourcePlaceHint} />
      <div className={styles.field}>
        <label htmlFor="priceBasis" className={styles.label}>
          {t.priceBasis} <small className={styles.optional}>({qtyTextAr.optional})</small>
        </label>
        <select
          id="priceBasis"
          name="priceBasis"
          className={styles.input}
          defaultValue={values.priceBasis ?? ''}
          aria-invalid={state.fieldErrors?.priceBasis ? true : undefined}
          aria-describedby={['priceBasis-hint', state.fieldErrors?.priceBasis && 'priceBasis-error'].filter(Boolean).join(' ')}
        >
          <option value="">{t.basisUnknown}</option>
          {PRICE_BASES.map((b) => (
            <option key={b} value={b}>
              {priceBasisAr[b]}
            </option>
          ))}
        </select>
        <p id="priceBasis-hint" className={styles.hint}>
          {t.priceBasisHint}
        </p>
        {error('priceBasis')}
      </div>
      <Field name="note" label={t.note} state={{ ...state, values }} required={false} />
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? t.submitting : t.suggestSubmit}
      </button>
    </form>
  );
}

export function MarketMaterialForm() {
  const [state, formAction, pending] = useActionState(addMarketMaterialAction, {} as MarketFormState<MarketMaterialField>);
  return (
    <form action={formAction} noValidate key={JSON.stringify(state.values ?? {})} aria-labelledby="material-title">
      <h2 id="material-title" className={styles.label}>
        {t.materialTitle}
      </h2>
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}
      <Field name="name" label={t.name} state={state} required />
      <Field name="unit" label={t.unit} state={state} required hint={t.unitHint} />
      <button type="submit" className={styles.secondary} disabled={pending}>
        {pending ? t.submitting : t.materialSubmit}
      </button>
    </form>
  );
}
