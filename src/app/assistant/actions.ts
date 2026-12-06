'use server';

// The assistant's Server Action (3.6 slice 2; FR-KNW-03). Composed here because it joins two modules on the same level rule (R2):
// the dashboard writes the facts sheet (it may read finance, materials and quality), the knowledge module asks and checks. The project
// and the user come from the session, never from the browser; the facts are read with the user's own rights (RLS), so a member without
// money gets no money line. The AI writes nothing (R7): the only write is the user's own review log row.
// The app guide (2 Dec 2026, read only): the screens this user may open (their access, D11, and the flags that are on, R6) come from the
// app's registry, never from the browser; the assistant may only point to one of them.
// The references (D16, 6 Dec 2026, read only): the list templates (quality) and the trade packs' mistakes (trades) go with the question
// as unreviewed entries with their source (./references.ts); the packs only while the flag 'trades' is on (R6). A failed read only
// leaves them out.

import { todayInTripoli } from '@/shared-kernel';
import { getAssistantFacts } from '@/modules/dashboard';
import { getSignedInUserId } from '@/modules/identity';
import { answerQuestion, type AssistantState } from '@/modules/knowledge';
import { getMyProject } from '@/modules/projects';
import { getAllChecklistTemplates } from '@/modules/quality';
import { getPacks } from '@/modules/trades';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { getVisibleScreens } from '../_shell/screen-registry';
import { assistantReferences } from './references';

export async function askAssistantAction(_prev: AssistantState, form: FormData): Promise<AssistantState> {
  const [userId, project, on] = await Promise.all([getSignedInUserId(), getMyProject(), isFeatureEnabled('assistant')]);
  if (!userId || !project || !on) return { reply: null, error: 'not_allowed' };
  const raw = form.get('question');
  const question = typeof raw === 'string' ? raw : '';
  const { canSeeMoney, canWriteMoney, isOwner } = project.access;
  const [facts, screens, templates, packs] = await Promise.all([
    getAssistantFacts(project, todayInTripoli()),
    getVisibleScreens({ canSeeMoney, canWriteMoney, isOwner }),
    getAllChecklistTemplates().catch(() => []),
    isFeatureEnabled('trades').then((tradesOn) => (tradesOn ? getPacks() : [])).catch(() => []),
  ]);
  const references = assistantReferences(templates, packs);
  const reply = await answerQuestion({ userId, projectId: project.id, question, facts, screens, references });
  return { reply, error: null };
}
