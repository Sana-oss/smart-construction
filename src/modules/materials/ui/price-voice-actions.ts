'use server';

// Server Actions of the voice fill-in of «إضافة سعر» (owner's request of 6 Dec 2026). They PROPOSE values for the form and never save
// anything (rule R7: the AI writes nothing); the owner reviews the fields and saves with addPriceAction, which checks everything again.
// The project and its log come from the session, never from the browser.

import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { proposeFromAudio, proposeFromText, toVoiceFormResult, type VoiceFormResult } from '@/platform/ai/voice-proposal';
import { voiceComplete, voiceTranscribe } from '@/platform/ai/voice-ports';
import { priceVoiceReader } from '../application/price-voice';
import type { PriceVoiceField } from '../domain/price-voice';
import { getProjectPriceLog } from './queries';

export type PriceVoiceResult = VoiceFormResult<PriceVoiceField>;

async function context() {
  const [userId, project] = await Promise.all([getSignedInUserId(), getMyProject()]);
  // Prices are money: those who write money (the owner, the old editor), as the database decides for the save.
  if (!userId || !project || !project.access.canWriteMoney) return null;
  const now = new Date();
  const today = todayInTripoli(now);
  const log = await getProjectPriceLog(project.id, today);
  return {
    userId,
    reader: priceVoiceReader({
      today,
      yesterday: todayInTripoli(new Date(now.getTime() - 24 * 60 * 60 * 1000)),
      knownMaterials: log.knownMaterials,
      knownUnits: log.knownUnits,
    }),
  };
}

/** The browser transcribed: from its text to a proposal. */
export async function proposePriceFromSpeechAction(said: string): Promise<PriceVoiceResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(ctx.userId), said, ctx.reader));
}

/** The backup: the browser could not transcribe, so it sends the recording. */
export async function proposePriceFromRecordingAction(form: FormData): Promise<PriceVoiceResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(ctx.userId), voiceComplete(ctx.userId), form.get('audio'), ctx.reader));
}
