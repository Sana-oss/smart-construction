import { aiChat, aiTranscribe } from '@/platform/ai/openai-compatible';
import type { SpeechToText, TextModel } from '../application/voice-fill';

// The voice fill-in ports (application/voice-fill.ts) on the platform's OpenAI-compatible client. SERVER ONLY (the keys are server
// environment variables). Which provider and model is configuration (AI_CHAT_*, AI_STT_*), not code.
export const aiTextModel: TextModel = { complete: aiChat };
export const aiSpeechToText: SpeechToText = { transcribe: aiTranscribe };
