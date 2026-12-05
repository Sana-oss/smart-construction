'use client';

// Add or edit an extra work or change (FR-FIN-10): description, value, date, phase, status, note. No design screen: built from
// the design's form fields (change register). Editing (owner's decision of 22 Nov 2026): every field, at any time; an approved work whose
// value changes, or that stops being approved, asks for a confirmation first (D2).

import Link from 'next/link';
import { useActionState, type ReactNode } from 'react';
import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { VoiceNote } from '@/platform/voice/VoiceNote';
import { useShownValues, useVoiceFill } from '@/platform/voice/use-voice-fill';
import { EXTRA_STATUSES, type ExtraField } from '../domain/extras';
import { EXTRA_VOICE_FIELDS } from '../domain/money-voice';
import { addExtraAction, type ExtraFormState } from './extra-actions';
import { proposeExtraFromRecordingAction, proposeExtraFromSpeechAction } from './money-voice-actions';
import { BackIcon } from './icons';
import { expenseTextAr, extraVoiceAr, extrasTextAr } from './messages.ar';
import styles from './expense.module.css';

const t = extrasTextAr.form;
const FORM_ID = 'extra-form';
const FIELDS = ['title', 'cost', 'status', 'phaseId', 'contractId', 'occurredOn', 'note'] as const;

export function ExtraForm({
  phases,
  contracts,
  today,
  backHref,
  edit,
  notice = null,
  voice = null,
}: {
  phases: { id: string; name: string }[];
  /** The project's contracts, to link the work to one (optional; 3.16). */
  contracts: { id: string; title: string }[];
  today: string;
  backHref: string;
  /** Editing one work: its action (bound to it by the page) and its current values. */
  edit?: { action: (prev: ExtraFormState, form: FormData) => Promise<ExtraFormState>; initial: NonNullable<ExtraFormState['values']> };
  /** What the page places above the form: the structural-change warning (engineering review §5.3), from the projects module. */
  notice?: ReactNode;
  /** Voice fill-in (adding only), while the flag 'voice' is on; backup = the server has speech-to-text for browsers that cannot transcribe. */
  voice?: { backup: boolean } | null;
}) {
  const [state, formAction, pending] = useActionState(edit ? edit.action : addExtraAction, {} as ExtraFormState);
  const errors = state.fieldErrors ?? {};
  // Voice fill-in «قل العمل الإضافي» (6 Dec 2026): proposes values for the fields not touched; nothing is saved by it.
  const voiceFill = useVoiceFill(EXTRA_VOICE_FIELDS, FIELDS, extraVoiceAr);
  const shown = useShownValues(state.values, voiceFill.filledValues);
  const values = shown ?? edit?.initial ?? { occurredOn: today, status: 'proposed' };
  const f = edit ? extrasTextAr.edit : t;
  const invalid = (name: ExtraField) => ({
    'aria-invalid': errors[name] ? (true as const) : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const errorOf = (name: ExtraField) =>
    errors[name] && (
      <p id={`${name}-error`} className={styles.fieldError}>
        {errors[name]}
      </p>
    );
  const star = <span aria-hidden="true">*</span>;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={extrasTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{f.title}</h1>
          <p className={styles.subtitle}>{f.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {voice && (
          <VoiceCapture
            backup={voice.backup}
            fromSpeech={proposeExtraFromSpeechAction}
            fromRecording={proposeExtraFromRecordingAction}
            onResult={voiceFill.apply}
            labels={extraVoiceAr}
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
          {state.needsConfirmation && (
            <div role="alert" className={styles.errorSummary}>
              <p>{extrasTextAr.edit.confirmNeeded}</p>
              <label className={styles.checkRow}>
                <input type="checkbox" name="confirmed" />
                <span>{extrasTextAr.edit.confirm}</span>
              </label>
            </div>
          )}
          {notice}
          <p className={styles.hint}>{expenseTextAr.requiredHint}</p>

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>
              {t.titleLabel} {star}
            </label>
            <input id="title" name="title" type="text" autoComplete="off" className={styles.input} defaultValue={values.title ?? ''} {...invalid('title')} />
            {errorOf('title')}
          </div>

          <div className={styles.field}>
            <label htmlFor="cost" className={styles.label}>
              {t.cost} {star}
            </label>
            <input id="cost" name="cost" type="text" inputMode="decimal" dir="ltr" autoComplete="off" className={styles.input} defaultValue={values.cost ?? ''} {...invalid('cost')} />
            {errorOf('cost')}
          </div>

          <div className={styles.field}>
            <label htmlFor="status" className={styles.label}>
              {t.status}
            </label>
            <select id="status" name="status" className={styles.input} defaultValue={values.status ?? 'proposed'} {...invalid('status')}>
              {EXTRA_STATUSES.filter((s) => edit || s !== 'rejected').map((s) => (
                <option key={s} value={s}>
                  {extrasTextAr.status[s]}
                </option>
              ))}
            </select>
            {errorOf('status')}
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
            <label htmlFor="contractId" className={styles.label}>
              {t.contract} <small className={styles.optional}>({t.optional})</small>
            </label>
            <select id="contractId" name="contractId" className={styles.input} defaultValue={values.contractId ?? ''} {...invalid('contractId')}>
              <option value="">{t.noContract}</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            {errorOf('contractId')}
          </div>

          <div className={styles.field}>
            <label htmlFor="occurredOn" className={styles.label}>
              {t.date}
            </label>
            <input id="occurredOn" name="occurredOn" type="date" max={today} className={styles.input} defaultValue={values.occurredOn ?? today} {...invalid('occurredOn')} />
            {errorOf('occurredOn')}
          </div>

          <div className={styles.field}>
            <label htmlFor="note" className={styles.label}>
              {t.note} <small className={styles.optional}>({t.optional})</small>
            </label>
            <input id="note" name="note" type="text" autoComplete="off" className={styles.input} defaultValue={values.note ?? ''} {...invalid('note')} />
            {errorOf('note')}
          </div>
        </form>
      </div>

      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={pending}>
          {pending ? t.submitting : f.submit}
        </button>
      </div>
    </main>
  );
}
