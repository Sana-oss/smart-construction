'use client';

// Client pieces of the phase page (FR-PRJ-04): the "new task" form, and the delete button that asks first.

import { useActionState, useEffect } from 'react';
import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { VoiceNote } from '@/platform/voice/VoiceNote';
import { useShownValues, useVoiceFill } from '@/platform/voice/use-voice-fill';
import type { NewTaskField } from '../domain/tasks';
import { TASK_VOICE_FIELDS } from '../domain/task-voice';
import { phasePageTextAr as t, taskVoiceAr } from './messages.ar';
import { addTaskAction, deleteTaskAction, type TaskFormState } from './task-actions';
import { proposeTaskFromRecordingAction, proposeTaskFromSpeechAction } from './task-voice-actions';
import styles from './wizard.module.css';

const initialState: TaskFormState = {};
const FIELDS = ['title', 'dueDate'] as const;

export function NewTaskForm({ phaseId, voice = null }: { phaseId: string; voice?: { backup: boolean } | null }) {
  const [state, formAction, pending] = useActionState(addTaskAction.bind(null, phaseId), initialState);
  // Voice fill-in «قل المهمة» (6 Dec 2026): proposes the title and the due date; nothing is saved by it. After each task added the
  // form is new and empty, so what was said, filled and touched is forgotten.
  const voiceFill = useVoiceFill(TASK_VOICE_FIELDS, FIELDS, taskVoiceAr);
  const { reset } = voiceFill;
  useEffect(() => {
    if (state.added) reset(); // once per task added (reset is a new function each render, so it is not a dependency)
  }, [state.added]);
  const shown = useShownValues(state.values, voiceFill.filledValues);
  const errors = state.fieldErrors ?? {};
  const invalid = (f: NewTaskField) => ({
    'aria-invalid': errors[f] ? (true as const) : undefined,
    'aria-describedby': errors[f] ? `${f}-error` : undefined,
  });

  return (
    // key: a new, empty form after each task added; after an error the typed (or said) values come back instead.
    <form ref={voiceFill.formRef} onInput={voiceFill.markTouched} onChange={voiceFill.markTouched} action={formAction} noValidate key={`${state.added ?? 0}-${JSON.stringify(shown ?? {})}`}>
      <p className={styles.groupTitle}>{t.addTitle}</p>
      {voice && (
        <VoiceCapture
          backup={voice.backup}
          fromSpeech={proposeTaskFromSpeechAction}
          fromRecording={proposeTaskFromRecordingAction}
          onResult={voiceFill.apply}
          labels={taskVoiceAr}
          classes={{ box: styles.voiceBox, button: styles.secondary, hint: styles.hint }}
          disabled={pending}
        />
      )}
      <VoiceNote note={voiceFill.note} classes={{ info: styles.info, error: styles.errorSummary }} />
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}
      <div className={styles.field}>
        <label htmlFor="title" className={styles.label}>
          {t.taskTitle} <span aria-hidden="true">*</span>
        </label>
        <input
          id="title"
          name="title"
          type="text"
          autoComplete="off"
          required
          className={styles.input}
          defaultValue={shown?.title ?? ''}
          {...invalid('title')}
        />
        {errors.title && (
          <p id="title-error" className={styles.fieldError}>
            {errors.title}
          </p>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor="dueDate" className={styles.label}>
          {t.dueDate}
        </label>
        <input id="dueDate" name="dueDate" type="date" className={styles.input} defaultValue={shown?.dueDate ?? ''} {...invalid('dueDate')} />
        {errors.dueDate && (
          <p id="dueDate-error" className={styles.fieldError}>
            {errors.dueDate}
          </p>
        )}
      </div>
      <button type="submit" className={styles.secondary} disabled={pending}>
        {pending ? t.adding : t.add}
      </button>
    </form>
  );
}

/** Deleting cannot be undone, so the browser asks first. */
export function DeleteTaskButton({ phaseId, taskId, title }: { phaseId: string; taskId: string; title: string }) {
  return (
    <form
      action={deleteTaskAction.bind(null, phaseId, taskId)}
      onSubmit={(e) => {
        if (!window.confirm(t.deleteConfirm(title))) e.preventDefault();
      }}
    >
      <button type="submit" className={styles.taskButton} aria-label={`${t.delete}: ${title}`}>
        {t.delete}
      </button>
    </form>
  );
}
