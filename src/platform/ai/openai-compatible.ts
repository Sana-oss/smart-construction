// Calls to AI providers behind the OpenAI-compatible API (owner's decisions of 27 Nov 2026: free models from several providers, for the
// whole project). The chain's rules (order per task, limit per user, total wait, resting models) live in chain.ts and are unit-tested;
// this file only wires them to fetch and to the environment. SERVER ONLY: the keys are read from server environment variables, never
// NEXT_PUBLIC_* (rule R8), and are never logged. Which provider and model is configuration, not code. No library: plain HTTP requests.
// A missing key means «not configured»: each feature then uses its own fallback (the voice: the local reader).

import {
  DEFAULT_TOTAL_WAIT_MS,
  DEFAULT_USER_HOURLY_LIMIT,
  UserLimiter,
  isValidEndpoint,
  orderForTask,
  orderVariable,
  positiveInt,
  readProviders,
  runChain,
  type AiFailure,
  type AiTask,
  type AttemptResult,
  type Endpoint,
} from './chain';

export type { AiFailure, AiTask } from './chain';
/** On success, also which provider (its number) and model answered: for a feature's own review log (FR-KNW-05). */
export type AiResult = { ok: true; text: string; provider?: number; model?: string } | { ok: false; reason: AiFailure };

const clean = (v: string | undefined) => v?.trim() ?? '';

function sttEndpoint() {
  const e = { baseUrl: clean(process.env.AI_STT_BASE_URL).replace(/\/+$/, ''), model: clean(process.env.AI_STT_MODEL), key: clean(process.env.AI_STT_API_KEY) };
  return isValidEndpoint(e) ? e : null;
}

/** Is at least one text model configured? */
export const isAiChatConfigured = (): boolean => readProviders(process.env).length > 0;
/** Is the speech-to-text backup configured? (Without it, only the browser's own recognition is used.) */
export const isAiSpeechConfigured = (): boolean => sttEndpoint() !== null;

// 402 «payment required» (e.g. a free plan not activated yet, seen with Mistral on 27 Nov 2026) rests like a used-up quota.
const failureOf = (status: number): AiFailure =>
  status === 429 || status === 402 ? 'quota' : status === 401 || status === 403 ? 'not_configured' : 'unavailable';

// Kept in this server instance's memory only (a new instance simply starts fresh).
const resting = new Map<string, number>();
let limiter: UserLimiter | null = null;
let limiterSize = 0;

/** One request counted for this user; false when the user's hourly limit is reached. */
function withinUserLimit(userId: string, task: AiTask): boolean {
  const limit = positiveInt(process.env.AI_USER_HOURLY_LIMIT, DEFAULT_USER_HOURLY_LIMIT);
  if (!limiter || limiterSize !== limit) {
    limiter = new UserLimiter(limit);
    limiterSize = limit;
  }
  if (limiter.take(userId, Date.now())) return true;
  console.warn(`[ai] ${task}: a user reached the hourly limit (${limit})`);
  return false;
}

async function chatOnce(e: Endpoint, system: string, user: string, timeoutMs: number): Promise<AttemptResult> {
  try {
    const res = await fetch(`${e.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: e.model,
        temperature: 0,
        // Room for «thinking» models (Gemini 3, Nemotron): with 400 their thinking used it all and no answer came (27 Nov 2026).
        max_tokens: 1500,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      // Why a model did not answer, for the server log: the model's name and the HTTP status only (never the key or the text).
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

export interface AiChatRequest {
  /** Which feature asks: decides the providers' order (AI_ORDER_<TASK>) and names the request in the log. */
  task: AiTask;
  /** The signed-in user (for the hourly limit). Never logged. */
  userId: string;
  system: string;
  user: string;
  /** Whether an answer is usable (e.g. it holds JSON); an unusable one makes the chain try its next model. */
  accept?: (text: string) => boolean;
}

/**
 * One chat completion from the first model of the task's chain that answers usably; temperature 0 (copy, don't invent). Fails with
 * 'quota' when the user's hourly limit is reached, and with the last model's reason when none answered in time: the caller then uses
 * its own fallback.
 */
export async function aiChat(req: AiChatRequest): Promise<AiResult> {
  const chain = orderForTask(readProviders(process.env), process.env[orderVariable(req.task)]);
  if (chain.length === 0) return { ok: false, reason: 'not_configured' };
  if (!withinUserLimit(req.userId, req.task)) return { ok: false, reason: 'quota' };
  let answered: Endpoint | null = null;
  const r = await runChain(chain, {
    attempt: (e, timeoutMs) => chatOnce(e, req.system, req.user, timeoutMs),
    accept: req.accept ?? (() => true),
    resting,
    totalWaitMs: positiveInt(process.env.AI_TOTAL_WAIT_MS, DEFAULT_TOTAL_WAIT_MS),
    now: Date.now,
    // Usage log: which feature, which model, the outcome and the time (no user, no text, no key).
    onTry: (e, outcome, ms) => {
      if (outcome === 'ok') answered = e;
      console.info(`[ai] ${req.task}: provider ${e.provider} ${e.model} -> ${outcome} in ${ms} ms`);
    },
  });
  const by = answered as Endpoint | null;
  return r.ok && by ? { ...r, provider: by.provider, model: by.model } : r;
}

/** Speech to text (Whisper). `language` is an ISO 639-1 code ("ar"). Counts toward the user's hourly limit. Times out after 30 s. */
export async function aiTranscribe(req: { task: AiTask; userId: string; audio: Blob; language: string }): Promise<AiResult> {
  const e = sttEndpoint();
  if (!e) return { ok: false, reason: 'not_configured' };
  if (!withinUserLimit(req.userId, req.task)) return { ok: false, reason: 'quota' };
  try {
    const form = new FormData();
    form.append('file', req.audio, 'speech.webm');
    form.append('model', e.model);
    form.append('language', req.language);
    form.append('response_format', 'json');
    const res = await fetch(`${e.baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.key}` },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.warn(`[ai] ${req.task}: speech-to-text ${e.model} answered HTTP ${res.status}`);
      return { ok: false, reason: failureOf(res.status) };
    }
    const body = (await res.json()) as { text?: unknown };
    return typeof body.text === 'string' && body.text.trim() !== '' ? { ok: true, text: body.text } : { ok: false, reason: 'unavailable' };
  } catch (error) {
    console.warn(`[ai] ${req.task}: speech-to-text gave no answer (${error instanceof Error ? error.name : 'error'})`);
    return { ok: false, reason: 'unavailable' };
  }
}
