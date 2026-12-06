'use client';

// The owner's figures for the three scenarios (no design screen yet: built from the design's fields and styles, change
// register 20 Nov 2026). Every field is optional: what is left empty shows as «ناقص» in S18.1 (FR-DEC-03). The system
// never suggests a cost: protection, storage and restart are the owner's (or their engineer's) estimates.
// Voice «قل التكاليف» (owner's request of 6 Dec 2026) only copies the figures the owner SAYS into the fields not changed by hand.

import Link from 'next/link';
import { useActionState } from 'react';
import { formatAmount } from '@/shared-kernel';
import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { VoiceNote } from '@/platform/voice/VoiceNote';
import { useShownValues, useVoiceFill } from '@/platform/voice/use-voice-fill';
import { SCENARIO_VOICE_FIELDS } from '../domain/scenario-voice';
import type { StoredComparison } from '../application/comparison';
import type { ComparisonField } from '../domain/scenarios';
import { saveComparisonAction, type ComparisonFormState } from './actions';
import { BackIcon } from './icons';
import { decisionTextAr, scenarioVoiceAr } from './messages.ar';
import { proposeScenarioFromRecordingAction, proposeScenarioFromSpeechAction } from './scenario-voice-actions';
import styles from './decisions.module.css';

const t = decisionTextAr.form;
const FORM_ID = 'comparison-form';
/** "200000.000" -> "200000" for the form (the stored value is canonical). */
const plain = (v: string | null | undefined) => (v ? v.replace(/\.?0+$/, '') : '');

interface Props {
  stored: StoredComparison['inputs'] | null;
  phases: { id: string; name: string }[];
  backHref: string;
  /**
   * 3.14: the current phase's stop plan, with the sum of the owner's protection cost estimates ("2000.500"). It fills
   * «الحماية» when no protection cost is saved yet; the owner can still change it.
   */
  planProtection?: { phaseName: string; total: string; href: string } | null;
  /**
   * FR-DEC-09: the completion forecast's expected cost ("150000.000"), computed again by the page. It fills «الأعمال المتبقية» in
   * place of the saved figure, with a note; nothing is saved until the owner presses «حفظ».
   */
  fromCompletion?: string | null;
  /** Voice fill-in, while the flag 'voice' is on, for those who write money; backup = the server has speech-to-text. */
  voice?: { backup: boolean } | null;
}

export function ComparisonForm({ stored, phases, backHref, planProtection = null, fromCompletion = null, voice = null }: Props) {
  const [state, formAction, pending] = useActionState(saveComparisonAction, {} as ComparisonFormState);
  const errors = state.fieldErrors ?? {};
  const voiceFill = useVoiceFill(SCENARIO_VOICE_FIELDS, SCENARIO_VOICE_FIELDS, scenarioVoiceAr);
  const shown = useShownValues(state.values, voiceFill.filledValues);
  const values = shown ?? {
    remainingWorks: plain(fromCompletion ?? stored?.remainingWorks),
    materialsOnHand: plain(stored?.materialsOnHand),
    phaseId: stored?.phaseId ?? '',
    phaseCost: plain(stored?.phaseCost),
    protection: plain(stored?.protection ?? planProtection?.total),
    storage: plain(stored?.storage),
    restart: plain(stored?.restart),
    priceChangePct: stored?.priceChangePct ?? '0',
  };
  const describe = (name: ComparisonField, hint?: boolean) => {
    const ids = [hint ? `${name}-hint` : null, errors[name] ? `${name}-error` : null].filter(Boolean).join(' ');
    return { 'aria-invalid': errors[name] ? (true as const) : undefined, 'aria-describedby': ids || undefined };
  };
  const errorOf = (name: ComparisonField) =>
    errors[name] && (
      <p id={`${name}-error`} className={styles.fieldError}>
        {errors[name]}
      </p>
    );
  const amount = (name: ComparisonField, label: string, hint?: string) => (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="text"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        className={styles.input}
        defaultValue={values[name as keyof typeof values] ?? ''}
        {...describe(name, Boolean(hint))}
      />
      {hint && (
        <p id={`${name}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {errorOf(name)}
    </div>
  );

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={decisionTextAr.back}>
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
            fromSpeech={proposeScenarioFromSpeechAction}
            fromRecording={proposeScenarioFromRecordingAction}
            onResult={voiceFill.apply}
            labels={scenarioVoiceAr}
            classes={{ box: styles.voiceBox, button: styles.secondary, hint: styles.hint }}
            disabled={pending}
          />
        )}
        <VoiceNote note={voiceFill.note} classes={{ info: styles.info, error: styles.errorSummary }} />
        <form id={FORM_ID} ref={voiceFill.formRef} onInput={voiceFill.markTouched} onChange={voiceFill.markTouched} action={formAction} noValidate key={JSON.stringify(shown ?? {})}>
          {state.formError && (
            <p role="alert" className={styles.errorSummary}>
              {state.formError}
            </p>
          )}
          {fromCompletion && !shown && (
            <p role="status" className={styles.info}>
              {t.fromCompletion(formatAmount(fromCompletion))}
            </p>
          )}
          {amount('remainingWorks', t.remainingWorks, t.remainingWorksHint)}
          {amount('materialsOnHand', t.materialsOnHand, t.materialsOnHandHint)}

          <div className={styles.field}>
            <label htmlFor="phaseId" className={styles.label}>
              {t.phase}
            </label>
            <select id="phaseId" name="phaseId" className={styles.input} defaultValue={values.phaseId ?? ''} {...describe('phaseId')}>
              <option value="">{t.noPhase}</option>
              {phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {errorOf('phaseId')}
          </div>
          {amount('phaseCost', t.phaseCost)}

          <p className={styles.label}>{t.pauseGroup}</p>
          <p className={styles.hint}>{t.pauseHint}</p>
          {amount('protection', t.protection, planProtection ? t.protectionFromPlan(planProtection.phaseName, plain(planProtection.total)) : undefined)}
          {planProtection && (
            <Link href={planProtection.href} className={styles.hint}>
              {t.openPlan}
            </Link>
          )}
          {amount('storage', t.storage)}
          {amount('restart', t.restart)}

          {amount('priceChangePct', t.priceChangePct, t.priceChangeHint)}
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
