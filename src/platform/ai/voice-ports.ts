import { aiChat, aiTranscribe } from './openai-compatible';
import type { CompleteText, TranscribeAudio } from './voice-proposal';

// The voice pipeline's model and speech-to-text on the platform's shared chain, as the task 'voice' (providers' order: AI_ORDER_VOICE)
// and for one signed-in user (the hourly limit is per user; the id is never sent to a model or logged). SERVER ONLY.
export const voiceComplete =
  (userId: string): CompleteText =>
  (system, user, accept) =>
    aiChat({ task: 'voice', userId, system, user, accept });

export const voiceTranscribe =
  (userId: string): TranscribeAudio =>
  (audio, language) =>
    aiTranscribe({ task: 'voice', userId, audio, language });
