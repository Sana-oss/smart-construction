import { stripInvisible } from '@/shared-kernel';

// The voice fill-in pipeline shared by the entry forms (quick expense since 27 Nov 2026; price, issue and pour since 6 Dec 2026).
// From what the user said to a CHECKED proposal for one form: the model chain is asked for a JSON object of the form's fields; when
// no model answers usably, the form's LOCAL reader reads the sentence by rules («the experience must never stop», 27 Nov 2026).
// Either way the form's own domain check decides what may reach the form. Nothing here saves anything (rule R7) or computes a
// value (R5): the model only copies what was said. SERVER ONLY (it is given the model, whose keys are server variables, R8).

/** Why there is no proposal. */
export type VoiceFailure =
  /** No model is configured (its key or address is missing). */
  | 'not_configured'
  /** The provider's free quota is used up for now. */
  | 'quota'
  /** The provider did not answer, or answered something unusable. */
  | 'unavailable'
  /** Nothing was said, or far too much. */
  | 'nothing_said';

/** A chat model behind the platform's chain. `accept`: whether an answer is usable (an unusable one tries the next model). */
export type CompleteText = (
  system: string,
  user: string,
  accept: (text: string) => boolean,
) => Promise<{ ok: true; text: string } | { ok: false; reason: Exclude<VoiceFailure, 'nothing_said'> }>;

/** Speech-to-text (the backup when the browser cannot transcribe). */
export type TranscribeAudio = (
  audio: Blob,
  language: string,
) => Promise<{ ok: true; text: string } | { ok: false; reason: Exclude<VoiceFailure, 'nothing_said'> }>;

/** What a user may say at most (a sentence or two). Longer text is refused before any request. */
export const VOICE_TEXT_MAX = 500;

/** At most this much audio for the backup (a few seconds of compressed speech is a few dozen KB). */
export const VOICE_AUDIO_MAX_BYTES = 900_000;

/** The first JSON object in the model's text (models sometimes wrap it in ``` fences or add words). null when there is none. */
export function extractJsonObject(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** One form's part of the pipeline. P = the form's checked proposal. */
export interface VoiceFormReader<P> {
  /** The instructions to the model: the form's fields as JSON keys, the allowed choices, today's date. */
  system: string;
  /** The form's domain check of a raw object (the model's or the local reader's). */
  check: (raw: unknown) => P;
  /** The form's local reader: the sentence -> a raw object with the same keys as the model's answer. */
  readLocally: (said: string) => Record<string, string>;
}

/** source: 'ai' = a model read it; 'local' = the local reader did (every model failed or none is configured). */
export type VoiceProposeResult<P> = { ok: true; proposal: P; heard: string; source: 'ai' | 'local' } | { ok: false; reason: VoiceFailure };

/** From the words to a checked proposal for one form. */
export async function proposeFromText<P>(complete: CompleteText, said: string, reader: VoiceFormReader<P>): Promise<VoiceProposeResult<P>> {
  const heard = stripInvisible(typeof said === 'string' ? said : '').trim().replace(/\s+/g, ' ');
  if (heard === '' || [...heard].length > VOICE_TEXT_MAX) return { ok: false, reason: 'nothing_said' };
  const answer = await complete(reader.system, heard, (text) => extractJsonObject(text) !== null);
  if (answer.ok) {
    const raw = extractJsonObject(answer.text);
    if (raw !== null) return { ok: true, heard, source: 'ai', proposal: reader.check(raw) };
  }
  return { ok: true, heard, source: 'local', proposal: reader.check(reader.readLocally(heard)) };
}

/** The backup path: a recording the browser could not transcribe -> text -> the same proposal. */
export async function proposeFromAudio<P>(
  transcribe: TranscribeAudio,
  complete: CompleteText,
  audio: unknown,
  reader: VoiceFormReader<P>,
): Promise<VoiceProposeResult<P>> {
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > VOICE_AUDIO_MAX_BYTES || !audio.type.startsWith('audio/')) {
    return { ok: false, reason: 'nothing_said' };
  }
  const text = await transcribe(audio, 'ar');
  if (!text.ok) return { ok: false, reason: text.reason };
  return proposeFromText(complete, text.text, reader);
}

/** What a form's voice server action returns to the browser: the checked values, or why there are none. */
export type VoiceFormResult<F extends string> =
  | { ok: true; heard: string; values: Partial<Record<F, string>>; dropped: F[]; futureDate?: string; source: 'ai' | 'local' }
  | { ok: false; reason: VoiceFailure | 'not_allowed' };

/** A pipeline result as a form result (the shape of the proposals: values, dropped, and maybe a future date). */
export function toVoiceFormResult<F extends string>(
  r: VoiceProposeResult<{ values: Partial<Record<F, string>>; dropped: F[]; futureDate?: string }>,
): VoiceFormResult<F> {
  if (!r.ok) return r;
  const { values, dropped, futureDate } = r.proposal;
  return { ok: true, heard: r.heard, values, dropped, ...(futureDate ? { futureDate } : {}), source: r.source };
}
