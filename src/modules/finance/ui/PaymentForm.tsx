'use client';

// Add a payment to a contract's schedule, or edit an unpaid one (FR-FIN-09; editing: 3.16 deepening): name, amount, the phase it falls due after, and the retained part
// the owner typed (D9: never suggested). No design screen: built from the design's form fields (change register).

import Link from 'next/link';
import { useActionState } from 'react';
import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { VoiceNote } from '@/platform/voice/VoiceNote';
import { useShownValues, useVoiceFill } from '@/platform/voice/use-voice-fill';
import type { PaymentField } from '../domain/contracts';
import { PAYMENT_VOICE_FIELDS } from '../domain/money-voice';
import type { PaymentFormState } from './contract-actions';
import { proposePaymentFromRecordingAction, proposePaymentFromSpeechAction } from './money-voice-actions';
import { BackIcon } from './icons';
import { contractsTextAr, expenseTextAr, paymentVoiceAr } from './messages.ar';
import styles from './expense.module.css';

const add = contractsTextAr.paymentForm;
const edit = contractsTextAr.editPaymentForm;
const FORM_ID = 'payment-form';
const FIELDS = ['title', 'amount', 'phaseId', 'retained'] as const;

interface Props {
  /** The Server Action, bound by the page to the contract (adding) or to the payment (editing). */
  action: (prev: PaymentFormState, form: FormData) => Promise<PaymentFormState>;
  contractTitle: string;
  phases: { id: string; name: string }[];
  backHref: string;
  mode?: 'add' | 'edit';
  /** The saved values when editing. */
  initial?: Partial<Record<'title' | 'amount' | 'phaseId' | 'retained', string>>;
  /** Voice fill-in (adding only), while the flag 'voice' is on; backup = the server has speech-to-text for browsers that cannot transcribe. */
  voice?: { backup: boolean } | null;
}

export function PaymentForm({ action, contractTitle, phases, backHref, mode = 'add', initial, voice = null }: Props) {
  const t = mode === 'edit' ? { ...add, ...edit } : add;
  const [state, formAction, pending] = useActionState(action, {} as PaymentFormState);
  const errors = state.fieldErrors ?? {};
  // Voice fill-in «قل الدفعة» (6 Dec 2026): proposes values for the fields not touched; nothing is saved by it.
  const voiceFill = useVoiceFill(PAYMENT_VOICE_FIELDS, FIELDS, paymentVoiceAr);
  const shown = useShownValues(state.values, voiceFill.filledValues);
  const values = shown ?? initial ?? {};
  const invalid = (name: PaymentField) => ({
    'aria-invalid': errors[name] ? (true as const) : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const errorOf = (name: PaymentField) =>
    errors[name] && (
      <p id={`${name}-error`} className={styles.fieldError}>
        {errors[name]}
      </p>
    );
  const star = <span aria-hidden="true">*</span>;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={contractsTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle(contractTitle)}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {voice && (
          <VoiceCapture
            backup={voice.backup}
            fromSpeech={proposePaymentFromSpeechAction}
            fromRecording={proposePaymentFromRecordingAction}
            onResult={voiceFill.apply}
            labels={paymentVoiceAr}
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
          <p className={styles.hint}>{expenseTextAr.requiredHint}</p>

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>
              {t.titleLabel} {star}
            </label>
            <input id="title" name="title" type="text" autoComplete="off" placeholder={t.titleHint} className={styles.input} defaultValue={values.title ?? ''} {...invalid('title')} />
            {errorOf('title')}
          </div>

          <div className={styles.field}>
            <label htmlFor="amount" className={styles.label}>
              {t.amount} {star}
            </label>
            <input id="amount" name="amount" type="text" inputMode="decimal" dir="ltr" autoComplete="off" className={styles.input} defaultValue={values.amount ?? ''} {...invalid('amount')} />
            {errorOf('amount')}
          </div>

          <div className={styles.field}>
            <label htmlFor="phaseId" className={styles.label}>
              {t.phase}
            </label>
            <select id="phaseId" name="phaseId" className={styles.input} defaultValue={values.phaseId ?? ''} {...invalid('phaseId')}>
              <option value="">{t.noPhase}</option>
              {phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {errorOf('phaseId')}
          </div>

          <div className={styles.field}>
            <label htmlFor="retained" className={styles.label}>
              {t.retained} <small className={styles.optional}>({contractsTextAr.optional})</small>
            </label>
            <input id="retained" name="retained" type="text" inputMode="decimal" dir="ltr" autoComplete="off" className={styles.input} defaultValue={values.retained ?? ''} {...invalid('retained')} />
            <p className={styles.hint}>{t.retainedHint}</p>
            {errorOf('retained')}
          </div>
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
