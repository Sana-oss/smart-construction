'use server';

// Server Actions of the voice fill-in (owner's decisions of 27 Nov 2026). They PROPOSE values for the quick-expense form and never
// save anything (rule R7: the AI writes nothing); the owner reviews the fields and saves with createExpenseAction, which checks
// everything again. The project and its phases come from the session, never from the browser.

import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { proposeExpenseFromAudio, proposeExpenseFromText, type VoiceFailure } from '../application/voice-fill';
import type { VoiceField } from '../domain/voice-fill';
import { aiSpeechToText, aiTextModel } from '../infra/ai-voice';

export type VoiceActionResult =
  | {
      ok: true;
      heard: string;
      values: Partial<Record<VoiceField, string>>;
      dropped: VoiceField[];
      /** A date said but after today: not filled, explained to the owner. */
      futureDate?: string;
      source: 'ai' | 'local';
    }
  | { ok: false; reason: VoiceFailure | 'not_allowed' };

/** At most this much audio (a few seconds of compressed speech is a few dozen KB). */
const AUDIO_MAX_BYTES = 900_000;

async function context() {
  const [userId, project] = await Promise.all([getSignedInUserId(), getMyProject()]);
  // The quick expense is for those who write money (the owner, the old editor): the same check as its page.
  if (!userId || !project || !project.access.canWriteMoney) return null;
  const now = new Date();
  return {
    // For the AI's hourly limit per user (platform/ai): never sent to a model or logged.
    userId,
    phases: project.phases.map((p) => ({ id: p.id, name: p.name })),
    today: todayInTripoli(now),
    yesterday: todayInTripoli(new Date(now.getTime() - 24 * 60 * 60 * 1000)),
  };
}

/** The browser transcribed: from its text to a proposal. */
export async function proposeFromSpeechAction(said: string): Promise<VoiceActionResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, reason: 'not_allowed' };
  const r = await proposeExpenseFromText(aiTextModel(ctx.userId), typeof said === 'string' ? said : '', ctx);
  return r.ok ? { ok: true, heard: r.heard, values: r.proposal.values, dropped: r.proposal.dropped, futureDate: r.proposal.futureDate, source: r.source } : r;
}

/** The backup: the browser could not transcribe, so it sends the recording (Whisper, then the same proposal). */
export async function proposeFromRecordingAction(form: FormData): Promise<VoiceActionResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, reason: 'not_allowed' };
  const audio = form.get('audio');
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > AUDIO_MAX_BYTES || !audio.type.startsWith('audio/')) {
    return { ok: false, reason: 'nothing_said' };
  }
  const r = await proposeExpenseFromAudio(aiSpeechToText(ctx.userId), aiTextModel(ctx.userId), audio, ctx);
  return r.ok ? { ok: true, heard: r.heard, values: r.proposal.values, dropped: r.proposal.dropped, futureDate: r.proposal.futureDate, source: r.source } : r;
}
