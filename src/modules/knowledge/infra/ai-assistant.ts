import { aiChat } from '@/platform/ai/openai-compatible';
import type { AssistantDeps } from '../application/ask-assistant';

// The assistant's model port on the platform's shared chain, as the task 'assistant' (its providers' order: AI_ORDER_ASSISTANT) and for
// one signed-in user (the hourly limit is per user). SERVER ONLY (the keys are server environment variables, rule R8).
export const aiAssistantModel = (userId: string): AssistantDeps['ask'] => (prompt, accept) =>
  aiChat({ task: 'assistant', userId, system: prompt.system, user: prompt.user, accept });
