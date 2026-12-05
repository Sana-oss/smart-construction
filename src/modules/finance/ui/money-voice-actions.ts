'use server';

// Server Actions of the voice fill-in of four money forms (owner's request of 6 Dec 2026): a cash movement, a contract, a contract
// payment and an extra work. They PROPOSE values and never save anything (rule R7); the owner reviews the fields and saves with the
// form's own action, which checks everything again under RLS. The project and its phases come from the session, never the browser.

import { spokenFormContext, type SpokenFormContext, type SpokenProposal } from '@/shared-kernel';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { proposeFromAudio, proposeFromText, toVoiceFormResult, type VoiceFormReader, type VoiceFormResult } from '@/platform/ai/voice-proposal';
import { voiceComplete, voiceTranscribe } from '@/platform/ai/voice-ports';
import { contractVoiceReader, extraVoiceReader, movementVoiceReader, paymentVoiceReader } from '../application/money-voice';
import type { ContractVoiceField, ExtraVoiceField, MovementVoiceField, PaymentVoiceField } from '../domain/money-voice';

export type MovementVoiceResult = VoiceFormResult<MovementVoiceField>;
export type ContractVoiceResult = VoiceFormResult<ContractVoiceField>;
export type PaymentVoiceResult = VoiceFormResult<PaymentVoiceField>;
export type ExtraVoiceResult = VoiceFormResult<ExtraVoiceField>;

type ReaderOf<F extends string> = (ctx: SpokenFormContext) => VoiceFormReader<SpokenProposal<F>>;

async function context(): Promise<{ userId: string; ctx: SpokenFormContext } | null> {
  const [userId, project] = await Promise.all([getSignedInUserId(), getMyProject()]);
  // Money: those who write money (the owner, the old editor), as the database decides for the save.
  if (!userId || !project || !project.access.canWriteMoney) return null;
  return { userId, ctx: spokenFormContext(project.phases) };
}

async function fromText<F extends string>(reader: ReaderOf<F>, said: string): Promise<VoiceFormResult<F>> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(c.userId), said, reader(c.ctx)));
}

async function fromAudio<F extends string>(reader: ReaderOf<F>, form: FormData): Promise<VoiceFormResult<F>> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(c.userId), voiceComplete(c.userId), form.get('audio'), reader(c.ctx)));
}

export async function proposeMovementFromSpeechAction(said: string): Promise<MovementVoiceResult> {
  return fromText(movementVoiceReader, said);
}
export async function proposeMovementFromRecordingAction(form: FormData): Promise<MovementVoiceResult> {
  return fromAudio(movementVoiceReader, form);
}
export async function proposeContractFromSpeechAction(said: string): Promise<ContractVoiceResult> {
  return fromText(contractVoiceReader, said);
}
export async function proposeContractFromRecordingAction(form: FormData): Promise<ContractVoiceResult> {
  return fromAudio(contractVoiceReader, form);
}
export async function proposePaymentFromSpeechAction(said: string): Promise<PaymentVoiceResult> {
  return fromText(paymentVoiceReader, said);
}
export async function proposePaymentFromRecordingAction(form: FormData): Promise<PaymentVoiceResult> {
  return fromAudio(paymentVoiceReader, form);
}
export async function proposeExtraFromSpeechAction(said: string): Promise<ExtraVoiceResult> {
  return fromText(extraVoiceReader, said);
}
export async function proposeExtraFromRecordingAction(form: FormData): Promise<ExtraVoiceResult> {
  return fromAudio(extraVoiceReader, form);
}
