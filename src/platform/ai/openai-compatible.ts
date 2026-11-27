// Calls to an AI provider behind the OpenAI-compatible API (owner's decisions of 27 Nov 2026: free models, e.g. OpenRouter for text and
// Groq's Whisper for speech). Several models can be chained, tried in order (owner's decision of 27 Nov 2026). SERVER ONLY: the keys are read from server environment variables, never NEXT_PUBLIC_* (rule R8), and are
// never logged. Which provider and model is configuration, not code: changing AI_CHAT_* or AI_STT_* switches provider without a change
// here. No library: two plain HTTP requests. A missing key means «not configured» and the feature is simply not offered.

export type AiFailure = 'not_configured' | 'quota' | 'unavailable';
export type AiResult = { ok: true; text: string } | { ok: false; reason: AiFailure };

interface Endpoint {
  baseUrl: string;
  model: string;
  key: string;
}

const clean = (v: string | undefined) => v?.trim() ?? '';
const valid = (e: Endpoint) => e.baseUrl !== '' && e.model !== '' && e.key !== '' && /^https:\/\//.test(e.baseUrl);

/**
 * The chain of text models, in order (owner's decision of 27 Nov 2026: «never stop the experience»):
 *   AI_CHAT_BASE_URL + AI_CHAT_API_KEY with AI_CHAT_MODELS (a comma-separated list, e.g. several free OpenRouter models) or AI_CHAT_MODEL;
 *   then AI_CHAT_2_*, AI_CHAT_3_* (BASE_URL, API_KEY, MODELS or MODEL): other providers, if any are configured.
 */
function chatChain(): Endpoint[] {
  const chain: Endpoint[] = [];
  for (const prefix of ['AI_CHAT', 'AI_CHAT_2', 'AI_CHAT_3']) {
    const baseUrl = clean(process.env[`${prefix}_BASE_URL`]).replace(/\/+$/, '');
    const key = clean(process.env[`${prefix}_API_KEY`]);
    const models = clean(process.env[`${prefix}_MODELS`] || process.env[`${prefix}_MODEL`]).split(',').map((m) => m.trim()).filter(Boolean);
    for (const model of models) {
      const e = { baseUrl, model, key };
      if (valid(e)) chain.push(e);
    }
  }
  return chain;
}

function sttEndpoint(): Endpoint | null {
  const e = { baseUrl: clean(process.env.AI_STT_BASE_URL).replace(/\/+$/, ''), model: clean(process.env.AI_STT_MODEL), key: clean(process.env.AI_STT_API_KEY) };
  return valid(e) ? e : null;
}

/** Is at least one text model configured? (Without one, the voice fill-in uses only the local reader.) */
export const isAiChatConfigured = (): boolean => chatChain().length > 0;
/** Is the speech-to-text backup configured? (Without it, only the browser's own recognition is used.) */
export const isAiSpeechConfigured = (): boolean => sttEndpoint() !== null;

const failureOf = (status: number): AiFailure => (status === 429 ? 'quota' : status === 401 || status === 403 ? 'not_configured' : 'unavailable');

/**
 * A model that just failed is skipped for a while, so the owner does not wait for it on every try: 10 minutes after «quota used up»,
 * 1 minute after no answer. Kept in this server instance's memory only (a new instance simply tries again).
 */
const restingUntil = new Map<string, number>();
const REST_MS: Record<AiFailure, number> = { quota: 10 * 60_000, unavailable: 60_000, not_configured: 10 * 60_000 };
const idOf = (e: Endpoint) => `${e.baseUrl}|${e.model}`;

async function chatOnce(e: Endpoint, system: string, user: string): Promise<AiResult> {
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
      // Short: if this model is slow, the next one (or the local reader) answers instead.
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      // Why a model did not answer, for the server log: the model's name and the HTTP status only (never the key or the sentence).
      console.warn(`[ai] ${e.model} answered HTTP ${res.status}`);
      return { ok: false, reason: failureOf(res.status) };
    }
    const body = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const text = body.choices?.[0]?.message?.content;
    if (typeof text === 'string' && text.trim() !== '') return { ok: true, text };
    console.warn(`[ai] ${e.model} answered with no text`);
    return { ok: false, reason: 'unavailable' };
  } catch (error) {
    console.warn(`[ai] ${e.model} gave no answer (${error instanceof Error ? error.name : 'error'})`);
    return { ok: false, reason: 'unavailable' };
  }
}

/**
 * One chat completion from the first model of the chain that answers; temperature 0 (copy, don't invent). Every model failing gives
 * the last reason (the caller then uses the local reader). `accept` lets the caller refuse an answer it cannot use (no JSON), so the
 * next model is tried.
 */
export async function aiChat(system: string, user: string, accept: (text: string) => boolean = () => true): Promise<AiResult> {
  const chain = chatChain();
  if (chain.length === 0) return { ok: false, reason: 'not_configured' };
  let last: AiFailure = 'unavailable';
  for (const e of chain) {
    if ((restingUntil.get(idOf(e)) ?? 0) > Date.now()) continue;
    const r = await chatOnce(e, system, user);
    if (r.ok && accept(r.text)) return r;
    last = r.ok ? 'unavailable' : r.reason;
    restingUntil.set(idOf(e), Date.now() + REST_MS[last]);
  }
  return { ok: false, reason: last };
}

/** Speech to text (Whisper). `language` is an ISO 639-1 code ("ar"). Times out after 30 seconds. */
export async function aiTranscribe(audio: Blob, language: string): Promise<AiResult> {
  const e = sttEndpoint();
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
