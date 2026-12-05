'use client';

// The voice button of the entry forms («قل المصروف» since 27 Nov 2026; price, issue and pour since 6 Dec 2026). It only CAPTURES
// what the user says and hands it to the form's own server action, which returns a checked proposal:
// 1. The phone's own speech recognition (free, no key) turns the words into text; when the browser cannot (no support, refused, or
//    no service) and the server has a speech-to-text backup, a short recording is sent instead.
// 2. The form fills only the fields the user has not touched and says which. Nothing is saved here.
// Labels and classes come from the form's module (modules keep their own words and styles).

import { useRef, useState } from 'react';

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

/** The failures that happen in the browser, added to whatever the form's action may answer. */
export type CaptureFailure = { ok: false; reason: 'no_microphone' | 'unavailable' };

export interface VoiceCaptureLabels {
  button: string;
  buttonNote: string;
  listening: string;
  recording: string;
  stop: string;
  thinking: string;
  privacy: string;
}

export interface VoiceCaptureClasses {
  box: string;
  button: string;
  hint: string;
}

interface Props<R> {
  /** The server has a speech-to-text backup configured. */
  backup: boolean;
  /** The form's server action for text the browser transcribed. */
  fromSpeech: (said: string) => Promise<R>;
  /** The form's server action for a recording (field "audio"). */
  fromRecording: (form: FormData) => Promise<R>;
  /** Called with the action's answer, or a failure in the browser. */
  onResult: (result: R | CaptureFailure) => void;
  labels: VoiceCaptureLabels;
  classes: VoiceCaptureClasses;
  disabled?: boolean;
}

export function VoiceCapture<R>({ backup, fromSpeech, fromRecording, onResult, labels: t, classes, disabled = false }: Props<R>) {
  const [step, setStep] = useState<Step>('idle');
  const recognition = useRef<Recognition | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  async function send(result: Promise<R>) {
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
      void send(fromRecording(form));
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
      if (heard.trim() !== '') return void send(fromSpeech(heard));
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
    <div className={classes.box}>
      <button type="button" className={classes.button} onClick={live ? stop : start} disabled={disabled || busy} aria-pressed={live}>
        {live ? t.stop : t.button}
      </button>
      <p className={classes.hint} role="status">
        {step === 'listening' ? t.listening : step === 'recording' ? t.recording : step === 'thinking' ? t.thinking : t.buttonNote}
      </p>
      <p className={classes.hint}>{t.privacy}</p>
    </div>
  );
}
