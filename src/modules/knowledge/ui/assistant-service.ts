// The assistant behind the app's Server Action (3.6 slice 2). SERVER ONLY: the user's session (RLS) reads the approved entries and
// writes the review log; the model chain's keys are server variables. The caller passes the facts sheet (composed by the dashboard).

import { createServerSupabase } from '@/platform/supabase/server';
import { askAssistant, type AssistantReply } from '../application/ask-assistant';
import type { GuideScreen } from '../domain/app-guide';
import type { FactLine } from '../domain/assistant';
import { aiAssistantModel } from '../infra/ai-assistant';
import { writeAssistantLog } from '../infra/supabase-assistant-log';
import { listApprovedEntries } from '../infra/supabase-kb-store';

export async function answerQuestion(input: {
  userId: string;
  projectId: string;
  question: string;
  facts: FactLine[];
  /** The app screens this user may open (the app guide); the app filters them. */
  screens?: GuideScreen[];
}): Promise<AssistantReply> {
  const client = await createServerSupabase();
  return askAssistant(
    {
      listApproved: () => listApprovedEntries(client),
      ask: aiAssistantModel(input.userId),
      log: (row) => writeAssistantLog(client, row),
    },
    { projectId: input.projectId, question: input.question, facts: input.facts, screens: input.screens },
  );
}
