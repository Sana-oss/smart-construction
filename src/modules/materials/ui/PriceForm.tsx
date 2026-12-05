'use client';

// Add a price or a quote (design S24.3 «إضافة سعر»; FR-MAT-08). The design's six fields (material, unit, price, supplier,
// date, notes), plus what FR-MAT-08 asks and the design does not show: whether it is a price paid or a supplier's quote,
// the quote's validity, and the transport cost (difference recorded in the change register, 19 Nov 2026).
// Material and unit suggest the names already used, so the same material is typed the same way and grouped together.
// Voice fill-in «قل السعر» (6 Dec 2026, as the quick expense's): proposes values for the fields the owner has not touched; the form
// is rebuilt with them and says what was filled. Nothing is saved until «حفظ السعر».

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { useVoiceFill } from '@/platform/voice/use-voice-fill';
import { PRICE_KINDS, type PriceField } from '../domain/price';
import { PRICE_VOICE_FIELDS } from '../domain/price-voice';
import { addPriceAction, type PriceFormState } from './price-actions';
import { proposePriceFromRecordingAction, proposePriceFromSpeechAction } from './price-voice-actions';
import { BackIcon } from './icons';
import { priceTextAr, priceVoiceAr } from './messages.ar';
import styles from './materials.module.css';

const t = priceTextAr.form;
const FORM_ID = 'price-form';
const FIELDS = ['material', 'unit', 'price', 'kind', 'supplier', 'recordedOn', 'expiresOn', 'transport', 'note'] as const;
type Values = Partial<Record<(typeof FIELDS)[number], string>>;

interface Props {
  backHref: string;
  /** Today's date in Libya, "YYYY-MM-DD": the date's default and its latest value. */
  today: string;
  /** Start on one material (from its history page, «إضافة تحديث للسعر»). */
  start?: { material: string; unit: string };
  knownMaterials: string[];
  knownUnits: string[];
  /** Voice fill-in, while the flag 'voice' is on; backup = the server has speech-to-text for browsers that cannot transcribe. */
  voice?: { backup: boolean } | null;
}

export function PriceForm({ backHref, today, start, knownMaterials, knownUnits, voice = null }: Props) {
  const [state, formAction, pending] = useActionState(addPriceAction, {} as PriceFormState);
  const errors = state.fieldErrors ?? {};
  // Voice «قل السعر»: fills only the fields the owner has not touched, then the form is rebuilt with them.
  const v = priceVoiceAr;
  const voiceFill = useVoiceFill(PRICE_VOICE_FIELDS, FIELDS, v);
  // What the form is rebuilt with: the server's values after a refusal, or the voice's proposal (the latest of the two).
  const [shown, setShown] = useState<Values | undefined>(undefined);
  useEffect(() => {
    if (state.values) setShown(state.values);
  }, [state.values]);
  useEffect(() => {
    if (voiceFill.filledValues) setShown(voiceFill.filledValues);
  }, [voiceFill.filledValues]);
  const values: Values = shown ?? { material: start?.material ?? '', unit: start?.unit ?? '', kind: 'paid', recordedOn: today };
  const invalid = (name: PriceField) => ({
    'aria-invalid': errors[name] ? (true as const) : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const errorOf = (name: PriceField) =>
    errors[name] && (
      <p id={`${name}-error`} className={styles.fieldError}>
        {errors[name]}
      </p>
    );
  const star = <span aria-hidden="true">*</span>;
  const optional = <small className={styles.optional}>({t.optional})</small>;

  const text = (name: 'material' | 'unit' | 'supplier' | 'note', label: string, required: boolean, list?: string) => (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label} {required ? star : optional}
      </label>
      <input
        id={name}
        name={name}
        type="text"
        autoComplete="off"
        list={list}
        required={required}
        className={styles.input}
        defaultValue={values[name] ?? ''}
        {...invalid(name)}
      />
      {errorOf(name)}
    </div>
  );
  const amount = (name: 'price' | 'transport', label: string, required: boolean) => (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label} {required ? star : optional}
      </label>
      <input
        id={name}
        name={name}
        type="text"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        required={required}
        className={styles.input}
        defaultValue={values[name] ?? ''}
        {...invalid(name)}
      />
      {errorOf(name)}
    </div>
  );

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={priceTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {voice && (
          <VoiceCapture
            backup={voice.backup}
            fromSpeech={proposePriceFromSpeechAction}
            fromRecording={proposePriceFromRecordingAction}
            onResult={voiceFill.apply}
            labels={v}
            classes={{ box: styles.voiceBox, button: styles.secondary, hint: styles.hint }}
            disabled={pending}
          />
        )}
        {voiceFill.note && (
          <div role="status" className={voiceFill.note.error ? styles.errorSummary : styles.info}>
            {voiceFill.note.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
        )}
        {/* key: rebuild the form with the values sent back (or proposed by voice), so the <select> keeps its choice. */}
        <form
          id={FORM_ID}
          ref={voiceFill.formRef}
          action={formAction}
          noValidate
          key={JSON.stringify(shown ?? {})}
          onInput={voiceFill.markTouched}
          onChange={voiceFill.markTouched}
        >
          {state.formError && (
            <p role="alert" className={styles.errorSummary}>
              {state.formError}
            </p>
          )}
          <p className={styles.hint}>{priceTextAr.requiredHint}</p>

          {text('material', t.material, true, 'known-materials')}
          <datalist id="known-materials">
            {knownMaterials.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          {text('unit', t.unit, true, 'known-units')}
          <datalist id="known-units">
            {knownUnits.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
          {amount('price', t.price, true)}

          <div className={styles.field}>
            <label htmlFor="kind" className={styles.label}>
              {t.kind} {star}
            </label>
            <select id="kind" name="kind" required className={styles.input} defaultValue={values.kind ?? 'paid'} {...invalid('kind')}>
              {PRICE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.kinds[k]}
                </option>
              ))}
            </select>
            {errorOf('kind')}
          </div>

          {text('supplier', t.supplier, false)}

          <div className={styles.field}>
            <label htmlFor="recordedOn" className={styles.label}>
              {t.date}
            </label>
            <input id="recordedOn" name="recordedOn" type="date" max={today} className={styles.input} defaultValue={values.recordedOn ?? today} {...invalid('recordedOn')} />
            {errorOf('recordedOn')}
          </div>

          <div className={styles.field}>
            <label htmlFor="expiresOn" className={styles.label}>
              {t.expiresOn} {optional}
            </label>
            <input id="expiresOn" name="expiresOn" type="date" className={styles.input} defaultValue={values.expiresOn ?? ''}
              aria-invalid={errors.expiresOn ? true : undefined}
              aria-describedby={errors.expiresOn ? 'expiresOn-hint expiresOn-error' : 'expiresOn-hint'}
            />
            <p id="expiresOn-hint" className={styles.hint}>
              {t.expiresOnHint}
            </p>
            {errorOf('expiresOn')}
          </div>

          {amount('transport', t.transport, false)}
          {text('note', t.note, false)}
        </form>
      </div>

      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={pending}>
          {pending ? t.submitting : t.submit}
        </button>
      </div>
    </main>
  );
}
