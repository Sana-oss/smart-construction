'use server';

// Server Actions of the voice fill-in of «تسجيل عيب» and «تسجيل صبة» (owner's request of 6 Dec 2026). They PROPOSE values and never
// save anything (rule R7); the user reviews the fields and saves with the form's own action, which checks everything again under RLS.
// The project and its phases come from the session, never from the browser.

import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { proposeFromAudio, proposeFromText, toVoiceFormResult, type VoiceFormResult } from '@/platform/ai/voice-proposal';
import { voiceComplete, voiceTranscribe } from '@/platform/ai/voice-ports';
import { issueVoiceReader, pourVoiceReader, type FieldVoiceContext } from '../application/field-voice';
import type { IssueVoiceField } from '../domain/issue-voice';
import type { PourVoiceField } from '../domain/pour-voice';

export type IssueVoiceResult = VoiceFormResult<IssueVoiceField>;
export type PourVoiceResult = VoiceFormResult<PourVoiceField>;

const DAY_MS = 24 * 60 * 60 * 1000;

async function context(): Promise<{ userId: string; ctx: FieldVoiceContext } | null> {
  const [userId, project] = await Promise.all([getSignedInUserId(), getMyProject()]);
  // Members who record on site (not the old read-only viewer); the database decides the save itself.
  if (!userId || !project || project.access.role === 'viewer') return null;
  const now = new Date();
  return {
    userId,
    ctx: {
      phases: project.phases.map((p) => ({ id: p.id, name: p.name })),
      today: todayInTripoli(now),
      yesterday: todayInTripoli(new Date(now.getTime() - DAY_MS)),
      tomorrow: todayInTripoli(new Date(now.getTime() + DAY_MS)),
    },
  };
}

export async function proposeIssueFromSpeechAction(said: string): Promise<IssueVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(c.userId), said, issueVoiceReader(c.ctx)));
}

export async function proposeIssueFromRecordingAction(form: FormData): Promise<IssueVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(c.userId), voiceComplete(c.userId), form.get('audio'), issueVoiceReader(c.ctx)));
}

export async function proposePourFromSpeechAction(said: string): Promise<PourVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(c.userId), said, pourVoiceReader(c.ctx)));
}

export async function proposePourFromRecordingAction(form: FormData): Promise<PourVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(c.userId), voiceComplete(c.userId), form.get('audio'), pourVoiceReader(c.ctx)));
}
