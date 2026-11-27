'use client';

// «قل المصروف»: the owner speaks and the quick-expense form gets a PROPOSAL for its empty fields (owner's decisions of 27 Nov 2026).
// 1. The phone's own speech recognition (free, no key) turns the words into text; when the browser cannot (no support, refused, or
//    no service), and the server has a speech-to-text backup, a short recording is sent instead (Whisper).
// 2. The server asks the model chain (or, when none answers, the local reader) for the fields and checks the answer (voice-actions.ts).
//    Nothing is saved here: the form
//    fills only the fields the owner has not touched, says which, and the owner reviews and saves.

import { useRef, useState } from 'react';
import { proposeFromRecordingAction, proposeFromSpeechAction, type VoiceActionResult } from './voice-actions';
import { voiceTextAr as t } from './messages.ar';
import styles from './expense.module.css';

// The Web Speech API is not in TypeScript's DOM types: the few members used here.
interface RecognitionEvent {
  results: { [i: number]: { [j: number]: { transcript: string } }; length: number };
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecognitionCtor = new () => Recognition;

const recognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** The longest recording sent to the backup, in milliseconds. */
const RECORD_MS = 15_000;

type Step = 'idle' | 'listening' | 'recording' | 'thinking';

/** The server's answer, or the one failure that happens in the browser: the microphone was refused. */
export type VoiceOutcome = VoiceActionResult | { ok: false; reason: 'no_microphone' };

interface Props {
  /** The server has a speech-to-text backup (Whisper) configured. */
  backup: boolean;
  /** Called with the server's answer (a checked proposal, or why there is none). */
  onResult: (result: VoiceOutcome) => void;
  disabled?: boolean;
}

export function VoiceFill({ backup, onResult, disabled = false }: Props) {
  const [step, setStep] = useState<Step>('idle');
  const recognition = useRef<Recognition | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  async function send(result: Promise<VoiceActionResult>) {
    setStep('thinking');
    try {
      onResult(await result);
    } catch {
      onResult({ ok: false, reason: 'unavailable' });
    }
    setStep('idle');
  }

  /** The backup: record up to 15 seconds and send the recording. */
  async function record() {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onResult({ ok: false, reason: 'no_microphone' });
      setStep('idle');
      return;
    }
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream);
    recorder.current = r;
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      recorder.current = null;
      const form = new FormData();
      form.append('audio', new Blob(chunks, { type: r.mimeType || 'audio/webm' }), 'speech.webm');
      void send(proposeFromRecordingAction(form));
    };
    r.start();
    setStep('recording');
    window.setTimeout(() => {
      if (r.state === 'recording') r.stop();
    }, RECORD_MS);
  }

  function start() {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      if (backup) void record();
      else onResult({ ok: false, reason: 'unavailable' });
      return;
    }
    const r = new Ctor();
    r.lang = 'ar-LY';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.continuous = false;
    let heard = '';
    let fallBack = false;
    r.onresult = (e) => {
      heard = e.results[0]?.[0]?.transcript ?? '';
    };
    r.onerror = (e) => {
      // The browser cannot transcribe here (refused, no service, language not offered): the recording backup, if there is one.
      if (['not-allowed', 'service-not-allowed', 'network', 'language-not-supported'].includes(e.error) && backup) fallBack = true;
      else if (e.error === 'not-allowed') onResult({ ok: false, reason: 'no_microphone' });
    };
    r.onend = () => {
      recognition.current = null;
      if (fallBack) return void record();
      if (heard.trim() !== '') return void send(proposeFromSpeechAction(heard));
      setStep('idle');
    };
    recognition.current = r;
    setStep('listening');
    try {
      r.start();
    } catch {
      setStep('idle');
      if (backup) void record();
    }
  }

  function stop() {
    recognition.current?.stop();
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }

  const busy = step === 'thinking';
  const live = step === 'listening' || step === 'recording';
  return (
    <div className={styles.voiceBox}>
      <button type="button" className={styles.secondary} onClick={live ? stop : start} disabled={disabled || busy} aria-pressed={live}>
        {live ? t.stop : t.button}
      </button>
      <p className={styles.hint} role="status">
        {step === 'listening' ? t.listening : step === 'recording' ? t.recording : step === 'thinking' ? t.thinking : t.buttonNote}
      </p>
      <p className={styles.hint}>{t.privacy}</p>
    </div>
  );
}
