import type { AssistantReply } from '../application/ask-assistant';

// The state the assistant's Server Action returns to AssistantScreen. In its own file (not the client component) so the server can
// import it too.
export interface AssistantState {
  reply: AssistantReply | null;
  error: 'too_short' | 'too_long' | 'not_allowed' | null;
}
export const ASSISTANT_INITIAL: AssistantState = { reply: null, error: null };
