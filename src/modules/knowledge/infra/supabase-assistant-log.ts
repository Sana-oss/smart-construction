import type { SupabaseClient } from '@supabase/supabase-js';
import type { AssistantLogRow } from '../application/ask-assistant';

// The review log of the assistant (assistant_logs, 0042; FR-KNW-05). Written with the signed-in user's client: RLS lets a user write
// only their own row in a project they belong to, and the database stamps who and when. The server log never holds the text.
export async function writeAssistantLog(client: SupabaseClient, row: AssistantLogRow): Promise<void> {
  const { error } = await client.from('assistant_logs').insert({
    project_id: row.projectId,
    task: 'assistant',
    question: row.question,
    answer: row.answer,
    kb_entry_ids: row.kbEntryIds,
    provider: row.provider,
    model: row.model,
    outcome: row.outcome,
  });
  if (error) {
    console.warn(`[assistant] the review log was not written (${error.code ?? 'error'})`);
    throw new Error('assistant_logs insert failed');
  }
}
