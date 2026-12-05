'use server';

// Server Actions of the voice fill-in of «مهمة جديدة» (owner's request of 6 Dec 2026). They PROPOSE values and never save anything
// (rule R7); the user saves with addTaskAction, which checks everything again under RLS. The user comes from the session (Supabase
// auth: projects may not import identity, which is on the same level, rule R2), the project from the session's choice.

import { spokenFormContext } from '@/shared-kernel';
import { proposeFromAudio, proposeFromText, toVoiceFormResult, type VoiceFormResult } from '@/platform/ai/voice-proposal';
import { voiceComplete, voiceTranscribe } from '@/platform/ai/voice-ports';
import { createServerSupabase } from '@/platform/supabase/server';
import { taskVoiceReader } from '../application/task-voice';
import type { TaskVoiceField } from '../domain/task-voice';
import { getMyProject } from './queries';

export type TaskVoiceResult = VoiceFormResult<TaskVoiceField>;

async function context() {
  const supabase = await createServerSupabase();
  const [{ data }, project] = await Promise.all([supabase.auth.getUser(), getMyProject()]);
  const userId = data.user?.id;
  // Members who plan the work (not the read-only viewer); the database decides the save itself.
  if (!userId || !project || project.access.role === 'viewer') return null;
  return { userId, reader: taskVoiceReader(spokenFormContext(project.phases)) };
}

export async function proposeTaskFromSpeechAction(said: string): Promise<TaskVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromText(voiceComplete(c.userId), said, c.reader));
}

export async function proposeTaskFromRecordingAction(form: FormData): Promise<TaskVoiceResult> {
  const c = await context();
  if (!c) return { ok: false, reason: 'not_allowed' };
  return toVoiceFormResult(await proposeFromAudio(voiceTranscribe(c.userId), voiceComplete(c.userId), form.get('audio'), c.reader));
}
