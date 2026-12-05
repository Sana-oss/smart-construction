'use client';

// «قل المصروف»: the owner speaks and the quick-expense form gets a PROPOSAL for its empty fields (owner's decisions of 27 Nov 2026).
// The capture (browser speech recognition, or a recording as backup) is the platform's VoiceCapture (shared with the price, issue
// and pour forms since 6 Dec 2026); this module gives it its words, its styles and its server actions (voice-actions.ts), which
// check the answer. Nothing is saved here: the form fills only the fields the owner has not touched, says which, and the owner saves.

import { VoiceCapture } from '@/platform/voice/VoiceCapture';
import { proposeFromRecordingAction, proposeFromSpeechAction, type VoiceActionResult } from './voice-actions';
import { voiceTextAr as t } from './messages.ar';
import styles from './expense.module.css';

/** The server's answer, or a failure in the browser (the microphone refused, or no way to transcribe). */
export type VoiceOutcome = VoiceActionResult | { ok: false; reason: 'no_microphone' | 'unavailable' };

interface Props {
  /** The server has a speech-to-text backup (Whisper) configured. */
  backup: boolean;
  /** Called with the server's answer (a checked proposal, or why there is none). */
  onResult: (result: VoiceOutcome) => void;
  disabled?: boolean;
}

export function VoiceFill({ backup, onResult, disabled = false }: Props) {
  return (
    <VoiceCapture
      backup={backup}
      fromSpeech={proposeFromSpeechAction}
      fromRecording={proposeFromRecordingAction}
      onResult={onResult}
      labels={t}
      classes={{ box: styles.voiceBox, button: styles.secondary, hint: styles.hint }}
      disabled={disabled}
    />
  );
}
