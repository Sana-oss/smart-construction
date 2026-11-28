'use server';

// The assistant's Server Action (3.6 slice 2; FR-KNW-03). Composed here because it joins two modules on the same level rule (R2):
// the dashboard writes the facts sheet (it may read finance, materials and quality), the knowledge module asks and checks. The project
// and the user come from the session, never from the browser; the facts are read with the user's own rights (RLS), so a member without
// money gets no money line. The AI writes nothing (R7): the only write is the user's own review log row.

import { todayInTripoli } from '@/shared-kernel';
import { getAssistantFacts } from '@/modules/dashboard';
import { getSignedInUserId } from '@/modules/identity';
import { answerQuestion, type AssistantState } from '@/modules/knowledge';
import { getMyProject } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';

export async function askAssistantAction(_prev: AssistantState, form: FormData): Promise<AssistantState> {
  const [userId, project, on] = await Promise.all([getSignedInUserId(), getMyProject(), isFeatureEnabled('assistant')]);
  if (!userId || !project || !on) return { reply: null, error: 'not_allowed' };
  const raw = form.get('question');
  const question = typeof raw === 'string' ? raw : '';
  const facts = await getAssistantFacts(project, todayInTripoli());
  const reply = await answerQuestion({ userId, projectId: project.id, question, facts });
  return { reply, error: null };
}
