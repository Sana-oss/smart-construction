import { aiChat, aiTranscribe } from '@/platform/ai/openai-compatible';
import type { SpeechToText, TextModel } from '../application/voice-fill';

// The voice fill-in ports (application/voice-fill.ts) on the platform's shared model chain, as the task 'voice' (its providers' order:
// AI_ORDER_VOICE) and for one signed-in user (the hourly limit is per user). SERVER ONLY (the keys are server environment variables).
export const aiTextModel = (userId: string): TextModel => ({
  complete: (system, user, accept) => aiChat({ task: 'voice', userId, system, user, accept }),
});
export const aiSpeechToText = (userId: string): SpeechToText => ({
  transcribe: (audio, language) => aiTranscribe({ task: 'voice', userId, audio, language }),
});
