// The assistant behind the app's Server Action (3.6 slice 2). SERVER ONLY: the user's session (RLS) reads the knowledge entries (approved, and sourced drafts since 0058, D16) and
// writes the review log; the model chain's keys are server variables. The caller passes the facts sheet (composed by the dashboard).

import { createServerSupabase } from '@/platform/supabase/server';
import { askAssistant, type AssistantReply } from '../application/ask-assistant';
import type { GuideScreen } from '../domain/app-guide';
import type { FactLine } from '../domain/assistant';
import { aiAssistantModel } from '../infra/ai-assistant';
import { writeAssistantLog } from '../infra/supabase-assistant-log';
import type { KbEntry } from '../domain/phase-guide';
import { listAssistantEntries } from '../infra/supabase-kb-store';

export async function answerQuestion(input: {
  userId: string;
  projectId: string;
  question: string;
  facts: FactLine[];
  /** The app screens this user may open (the app guide); the app filters them. */
  screens?: GuideScreen[];
  /** Unreviewed content the app composed from other modules (the trade packs, D16), as draft entries with a source. */
  references?: KbEntry[];
}): Promise<AssistantReply> {
  const client = await createServerSupabase();
  return askAssistant(
    {
      listEntries: () => listAssistantEntries(client),
      ask: aiAssistantModel(input.userId),
      log: (row) => writeAssistantLog(client, row),
    },
    { projectId: input.projectId, question: input.question, facts: input.facts, screens: input.screens, references: input.references },
  );
}
