// Calls to an AI provider behind the OpenAI-compatible API (owner's decisions of 27 Nov 2026: free models, e.g. OpenRouter for text and
// Groq's Whisper for speech). SERVER ONLY: the keys are read from server environment variables, never NEXT_PUBLIC_* (rule R8), and are
// never logged. Which provider and model is configuration, not code: changing AI_CHAT_* or AI_STT_* switches provider without a change
// here. No library: two plain HTTP requests. A missing key means «not configured» and the feature is simply not offered.

export type AiFailure = 'not_configured' | 'quota' | 'unavailable';
export type AiResult = { ok: true; text: string } | { ok: false; reason: AiFailure };

interface Endpoint {
  baseUrl: string;
  model: string;
  key: string;
}

function endpoint(prefix: 'AI_CHAT' | 'AI_STT'): Endpoint | null {
  const baseUrl = process.env[`${prefix}_BASE_URL`]?.trim();
  const model = process.env[`${prefix}_MODEL`]?.trim();
  const key = process.env[`${prefix}_API_KEY`]?.trim();
  if (!baseUrl || !model || !key || !/^https:\/\//.test(baseUrl)) return null;
  return { baseUrl: baseUrl.replace(/\/+$/, ''), model, key };
}

/** Is the text model configured? (The voice button is offered only then.) */
export const isAiChatConfigured = (): boolean => endpoint('AI_CHAT') !== null;
/** Is the speech-to-text backup configured? (Without it, only the browser's own recognition is used.) */
export const isAiSpeechConfigured = (): boolean => endpoint('AI_STT') !== null;

const failureOf = (status: number): AiFailure => (status === 429 ? 'quota' : status === 401 || status === 403 ? 'not_configured' : 'unavailable');

/** One chat completion; temperature 0 (copy, don't invent). Times out after 20 seconds. */
export async function aiChat(system: string, user: string): Promise<AiResult> {
  const e = endpoint('AI_CHAT');
  if (!e) return { ok: false, reason: 'not_configured' };
  try {
    const res = await fetch(`${e.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: e.model,
        temperature: 0,
        max_tokens: 400,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return { ok: false, reason: failureOf(res.status) };
    const body = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const text = body.choices?.[0]?.message?.content;
    return typeof text === 'string' && text.trim() !== '' ? { ok: true, text } : { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Speech to text (Whisper). `language` is an ISO 639-1 code ("ar"). Times out after 30 seconds. */
export async function aiTranscribe(audio: Blob, language: string): Promise<AiResult> {
  const e = endpoint('AI_STT');
  if (!e) return { ok: false, reason: 'not_configured' };
  try {
    const form = new FormData();
    form.append('file', audio, 'speech.webm');
    form.append('model', e.model);
    form.append('language', language);
    form.append('response_format', 'json');
    const res = await fetch(`${e.baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.key}` },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return { ok: false, reason: failureOf(res.status) };
    const body = (await res.json()) as { text?: unknown };
    return typeof body.text === 'string' && body.text.trim() !== '' ? { ok: true, text: body.text } : { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
