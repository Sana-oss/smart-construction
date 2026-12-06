'use server';

// Server Actions of the voice fill-in of «تكاليف السيناريوهات» (owner's request of 6 Dec 2026). They PROPOSE figures and never save
// anything (rule R7); the owner reviews the fields and saves with «حفظ الأرقام», which checks everything again under RLS. The project
// and its phases come from the session, never the browser.

import { spokenFormContext, type SpokenFormContext } from '@/shared-kernel';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { proposeFromAudio, proposeFromText, toVoiceFormResult, type VoiceFormResult } from '@/platform/ai/voice-proposal';
import { voiceComplete, voiceTranscribe } from '@/platform/ai/voice-ports';
import { scenarioVoiceReader } from '../application/scenario-voice';
import type { ScenarioVoiceField } from '../domain/scenario-voice';

export type ScenarioVoiceResult = VoiceFormResult<ScenarioVoiceField>;

async function context(): Promise<{ userId: string; ctx: SpokenFormContext } | null> {
  const [userId, project] = await Promise.all([getSignedInUserId(), getMyProject()]);
  // Money: those who write money, as for the other money forms.
  if (!userId || !project || !project.access.canWriteMoney) return null;
  return { userId, ctx: spokenFormContext(project.phases) };
}

export async function proposeScenarioFromSpeechAction(said: string): Promise<ScenarioVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(c.userId), said, scenarioVoiceReader(c.ctx)));
}

export async function proposeScenarioFromRecordingAction(form: FormData): Promise<ScenarioVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(c.userId), voiceComplete(c.userId), form.get('audio'), scenarioVoiceReader(c.ctx)));
}
