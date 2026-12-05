'use server';

// Server Actions of the voice fill-in of «تسجيل شراء» (owner's request of 6 Dec 2026). They PROPOSE values and never save anything
// (rule R7); the owner saves with recordPurchaseAction, which checks everything again. The line (its material and unit) is read from
// the session's project by its id, never taken from the browser.

import { spokenFormContext } from '@/shared-kernel';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { proposeFromAudio, proposeFromText, toVoiceFormResult, type VoiceFormResult } from '@/platform/ai/voice-proposal';
import { voiceComplete, voiceTranscribe } from '@/platform/ai/voice-ports';
import { purchaseVoiceReader } from '../application/purchase-voice';
import type { PurchaseVoiceField } from '../domain/purchase-voice';
import { getItemDetailView } from './queries';

export type PurchaseVoiceResult = VoiceFormResult<PurchaseVoiceField>;

async function context(itemId: string) {
  const [userId, project] = await Promise.all([getSignedInUserId(), getMyProject()]);
  // A purchase is money (it makes an expense): those who write money, as the database decides for the save.
  if (!userId || !project || !project.access.canWriteMoney) return null;
  const detail = await getItemDetailView(project.id, itemId);
  if (!detail) return null;
  return { userId, reader: purchaseVoiceReader(spokenFormContext(project.phases), { material: detail.item.material, unit: detail.item.unit }) };
}

/** Bound to one line on the page (itemId). The browser transcribed: from its text to a proposal. */
export async function proposePurchaseFromSpeechAction(itemId: string, said: string): Promise<PurchaseVoiceResult> {
  const c = await context(itemId);
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(c.userId), said, c.reader));
}

/** Bound to one line on the page (itemId). The backup: the browser could not transcribe, so it sends the recording. */
export async function proposePurchaseFromRecordingAction(itemId: string, form: FormData): Promise<PurchaseVoiceResult> {
  const c = await context(itemId);
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(c.userId), voiceComplete(c.userId), form.get('audio'), c.reader));
}
