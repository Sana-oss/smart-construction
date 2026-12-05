'use client';

// Record a pour (design S27.2 «تسجيل صبة»; FR-QLT-04): the element, date, supplier, quantity, cube samples, the design's
// mix reference and delivery note, the phase, and the engineer's two dates (FR-QLT-05), copied by the owner. One id per
// form (0002's client_op_id): a resent form records nothing new.
// Voice fill-in «قل الصبة» (6 Dec 2026, as the quick expense's): proposes the pour's own values for the fields not touched, never
// the engineer's (grade, curing and formwork dates, inspection, results); nothing is saved by it.

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { useVoiceFill } from '@/platform/voice/use-voice-fill';
import { POUR_ELEMENT_TYPES, type PourField } from '../domain/concrete';
import { POUR_VOICE_FIELDS } from '../domain/pour-voice';
import { addPourAction, type PourFormState } from './concrete-actions';
import { proposePourFromRecordingAction, proposePourFromSpeechAction } from './field-voice-actions';
import { BackIcon } from './icons';
import { concreteTextAr, pourVoiceAr } from './messages.ar';
import styles from './quality.module.css';

const t = concreteTextAr.form;
const FORM_ID = 'pour-form';
const FIELDS = [
  'element', 'elementType', 'designGrade', 'pouredOn', 'supplier', 'qtyM3', 'cubeSamples', 'mixRef', 'deliveryRef', 'phaseId',
  'curingUntil', 'formworkOn', 'inspectedBy', 'inspectedOn', 'testResults', 'note', 'clientOpId',
] as const;
type Values = Partial<Record<(typeof FIELDS)[number], string>>;

interface Props {
  phases: { id: string; name: string }[];
  phaseId: string | null;
  today: string;
  backHref: string;
  /** The phase's photos (documents module), for the review's photos before, during and after the pour (§5.2). */
  photosHref?: string | null;
  /** Voice fill-in, while the flag 'voice' is on; backup = the server has speech-to-text for browsers that cannot transcribe. */
  voice?: { backup: boolean } | null;
}

export function PourForm({ phases, phaseId, today, backHref, photosHref = null, voice = null }: Props) {
  const [state, formAction, pending] = useActionState(addPourAction, {} as PourFormState);
  const [clientOpId, setClientOpId] = useState('');
  useEffect(() => {
    setClientOpId(crypto.randomUUID());
  }, []);
  const errors = state.fieldErrors ?? {};
  const voiceFill = useVoiceFill(POUR_VOICE_FIELDS, FIELDS, pourVoiceAr);
  // What the form is rebuilt with: the server's values after a refusal, or the voice's proposal (the latest of the two).
  const [shown, setShown] = useState<Values | undefined>(undefined);
  useEffect(() => {
    if (state.values) setShown(state.values);
  }, [state.values]);
  useEffect(() => {
    if (voiceFill.filledValues) setShown(voiceFill.filledValues);
  }, [voiceFill.filledValues]);
  const values: Values = shown ?? { pouredOn: today, phaseId: phaseId ?? '' };
  const opId = state.values?.clientOpId || clientOpId;
  const star = <span aria-hidden="true">*</span>;
  const optional = <small className={styles.optional}>({concreteTextAr.optional})</small>;

  const field = (
    name: Exclude<PourField, 'phaseId' | 'clientOpId'>,
    label: string,
    opts: { required?: boolean; type?: 'text' | 'date'; numeric?: boolean; max?: string; hint?: string } = {},
  ) => (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label} {opts.required ? star : optional}
      </label>
      <input
        id={name}
        name={name}
        type={opts.type ?? 'text'}
        max={opts.max}
        inputMode={opts.numeric ? 'decimal' : undefined}
        dir={opts.numeric ? 'ltr' : undefined}
        autoComplete="off"
        className={styles.input}
        defaultValue={values[name] ?? ''}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={[errors[name] && `${name}-error`, opts.hint && `${name}-hint`].filter(Boolean).join(' ') || undefined}
      />
      {opts.hint && (
        <p id={`${name}-hint`} className={styles.hint}>
          {opts.hint}
        </p>
      )}
      {errors[name] && (
        <p id={`${name}-error`} className={styles.fieldError}>
          {errors[name]}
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
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {voice && (
          <VoiceCapture
            backup={voice.backup}
            fromSpeech={proposePourFromSpeechAction}
            fromRecording={proposePourFromRecordingAction}
            onResult={voiceFill.apply}
            labels={pourVoiceAr}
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
          <input type="hidden" name="clientOpId" value={opId} />
          <p className={styles.hint}>{concreteTextAr.requiredHint}</p>
          {field('element', t.element, { required: true, hint: t.elementHint })}
          {/* Engineering review §5.2: the element's type and the grade the design asks for (typed, no default). */}
          <div className={styles.field}>
            <label htmlFor="elementType" className={styles.label}>
              {t.elementType} {optional}
            </label>
            <select id="elementType" name="elementType" className={styles.input} defaultValue={values.elementType ?? ''}>
              <option value="">{t.noElementType}</option>
              {POUR_ELEMENT_TYPES.map((k) => (
                <option key={k} value={k}>
                  {t.elementTypes[k]}
                </option>
              ))}
            </select>
            {errors.elementType && <p className={styles.fieldError}>{errors.elementType}</p>}
          </div>
          {field('designGrade', t.designGrade, { hint: t.designGradeHint })}
          {field('pouredOn', t.pouredOn, { required: true, type: 'date', max: today })}
          {field('supplier', t.supplier, { required: true })}
          {field('qtyM3', t.qtyM3, { required: true, numeric: true })}
          {field('cubeSamples', t.cubeSamples, { numeric: true })}
          {field('mixRef', t.mixRef, { hint: t.mixRefHint })}
          {field('deliveryRef', t.deliveryRef)}
          <div className={styles.field}>
            <label htmlFor="phaseId" className={styles.label}>
              {t.phase} {optional}
            </label>
            <select id="phaseId" name="phaseId" className={styles.input} defaultValue={values.phaseId ?? ''}>
              <option value="">{t.noPhase}</option>
              {phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {errors.phaseId && <p className={styles.fieldError}>{errors.phaseId}</p>}
          </div>

          <p className={styles.label}>{t.engineerGroup}</p>
          <p className={styles.hint}>{t.engineerHint}</p>
          {field('curingUntil', t.curingUntil, { type: 'date' })}
          {field('formworkOn', t.formworkOn, { type: 'date' })}
          <p className={styles.label}>{t.inspectionGroup}</p>
          {field('inspectedBy', t.inspectedBy)}
          {field('inspectedOn', t.inspectedOn, { type: 'date', max: today })}
          {field('testResults', t.testResults, { hint: t.testResultsHint })}
          {field('note', t.note)}
          <p className={styles.hint}>{t.docsNote}</p>
          <p className={styles.hint}>
            {t.photosHint} {photosHref && <Link href={photosHref}>{t.photosLink}</Link>}
          </p>
        </form>
      </div>

      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={pending || opId === ''}>
          {pending ? t.submitting : t.submit}
        </button>
      </div>
    </main>
  );
}
