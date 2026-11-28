// The model chain shared by every AI feature of the project (owner's decision of 27 Nov 2026: the free models serve the WHOLE project,
// not only the voice fill-in). Pure: no network and no clock of its own (both are passed in), so every rule here is unit-tested.
// openai-compatible.ts wires it to fetch and to the server's environment variables.
//
// Rules (owner's decisions of 27 Nov 2026):
//  - Up to nine providers: AI_CHAT_* (provider 1), then AI_CHAT_2_* … AI_CHAT_9_*, each with BASE_URL, API_KEY and MODELS (or MODEL).
//  - Each feature («task») may put the providers in its own order: AI_ORDER_<TASK>, e.g. AI_ORDER_VOICE=2,1 (provider numbers).
//    Providers it does not name still follow, in the usual order: the fallback stays shared, so the experience never stops.
//  - A limit per user per hour, across all tasks (AI_USER_HOURLY_LIMIT), so one user cannot use up the free quota for everyone.
//  - A total wait per request (AI_TOTAL_WAIT_MS): after it the caller uses its own fallback (e.g. the voice's local reader).

export type AiFailure = 'not_configured' | 'quota' | 'unavailable';

/** The AI features. A new feature adds its name here (its order variable is AI_ORDER_<NAME in capitals>). */
// 'assistant' (28 Nov 2026): the assistant's answers (3.6 slice 2, FR-KNW-03); its order is AI_ORDER_ASSISTANT.
export type AiTask = 'voice' | 'assistant';

export interface Endpoint {
  /** 1 for AI_CHAT_*, 2 for AI_CHAT_2_*, … */
  provider: number;
  baseUrl: string;
  model: string;
  key: string;
}

export const MAX_PROVIDERS = 9;
const prefixOf = (n: number) => (n === 1 ? 'AI_CHAT' : `AI_CHAT_${n}`);
const clean = (v: string | undefined) => v?.trim() ?? '';

/** A usable endpoint: an https address, a model id and a key. Anything else is ignored (not configured). */
export const isValidEndpoint = (e: { baseUrl: string; model: string; key: string }) =>
  e.baseUrl !== '' && e.model !== '' && e.key !== '' && /^https:\/\//.test(e.baseUrl);

type Env = Record<string, string | undefined>;

/** Every configured model of every provider, provider 1 first, each provider's models in the order written. */
export function readProviders(env: Env): Endpoint[] {
  const out: Endpoint[] = [];
  for (let n = 1; n <= MAX_PROVIDERS; n += 1) {
    const prefix = prefixOf(n);
    const baseUrl = clean(env[`${prefix}_BASE_URL`]).replace(/\/+$/, '');
    const key = clean(env[`${prefix}_API_KEY`]);
    const models = clean(env[`${prefix}_MODELS`] || env[`${prefix}_MODEL`])
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    for (const model of models) {
      const e = { provider: n, baseUrl, model, key };
      if (isValidEndpoint(e)) out.push(e);
    }
  }
  return out;
}

/**
 * The chain for one task: the providers named in `order` («2,1»: provider numbers) first, in that order, then all the others in the
 * usual order. Unknown or repeated numbers are ignored; an empty or missing order keeps the usual order.
 */
export function orderForTask(endpoints: Endpoint[], order: string | undefined): Endpoint[] {
  const named: number[] = [];
  for (const part of clean(order).split(',')) {
    const n = Number(part.trim());
    if (Number.isInteger(n) && n >= 1 && n <= MAX_PROVIDERS && !named.includes(n)) named.push(n);
  }
  const rank = (p: number) => {
    const i = named.indexOf(p);
    return i >= 0 ? i : named.length + p;
  };
  // Array.prototype.sort is stable: the models of one provider keep their written order.
  return [...endpoints].sort((a, b) => rank(a.provider) - rank(b.provider));
}

/** The name of a task's order variable: AI_ORDER_VOICE for 'voice'. */
export const orderVariable = (task: AiTask) => `AI_ORDER_${task.toUpperCase()}`;

/** A whole number from an environment variable, or the default when it is missing or not a positive whole number. */
export function positiveInt(value: string | undefined, fallback: number): number {
  const n = Number(clean(value));
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export const DEFAULT_USER_HOURLY_LIMIT = 60;
export const DEFAULT_TOTAL_WAIT_MS = 25_000;
/** One model never gets more than this, even when the total wait allows more. */
export const ATTEMPT_MAX_MS = 12_000;
/** Not worth starting a model with less time than this left. */
export const ATTEMPT_MIN_MS = 1_500;

const HOUR_MS = 60 * 60_000;

/**
 * Requests per user in the last hour (a sliding window). Kept in this server instance's memory only: on Vercel several instances
 * may run, so the limit is approximate (it protects the free quota from one user; it is not a security boundary).
 */
export class UserLimiter {
  private readonly times = new Map<string, number[]>();
  constructor(private readonly limit: number) {}

  /** Counts one request and says whether it is within the limit. A refused request is not counted. */
  take(userId: string, now: number): boolean {
    const recent = (this.times.get(userId) ?? []).filter((t) => now - t < HOUR_MS);
    if (recent.length >= this.limit) {
      this.times.set(userId, recent);
      return false;
    }
    recent.push(now);
    this.times.set(userId, recent);
    // Forget users with nothing in the last hour, so the map does not grow forever.
    if (this.times.size > 5_000) {
      for (const [id, ts] of this.times) if (ts.every((t) => now - t >= HOUR_MS)) this.times.delete(id);
    }
    return true;
  }
}

/** How long a model that just failed is skipped: 10 minutes after «quota used up» or a refused key, 1 minute after no answer. */
export const REST_MS: Record<AiFailure, number> = { quota: 10 * 60_000, unavailable: 60_000, not_configured: 10 * 60_000 };
export const endpointId = (e: Endpoint) => `${e.baseUrl}|${e.model}`;

export type AttemptResult = { ok: true; text: string } | { ok: false; reason: AiFailure };

export interface RunOptions {
  /** One try of one model, given how long it may take. */
  attempt: (e: Endpoint, timeoutMs: number) => Promise<AttemptResult>;
  /** Whether an answer is usable; an unusable one makes the chain try its next model. */
  accept: (text: string) => boolean;
  /** Models resting after a failure (shared by all tasks: a used-up quota is the provider's, not the task's). */
  resting: Map<string, number>;
  totalWaitMs: number;
  now: () => number;
  /** Told about each try (for the server log). */
  onTry?: (e: Endpoint, outcome: 'ok' | 'refused' | AiFailure, ms: number) => void;
}

/** Tries the chain in order until a model gives a usable answer, skipping resting models, within the total wait. */
export async function runChain(chain: Endpoint[], o: RunOptions): Promise<AttemptResult> {
  if (chain.length === 0) return { ok: false, reason: 'not_configured' };
  const start = o.now();
  let last: AiFailure = 'unavailable';
  for (const e of chain) {
    const t0 = o.now();
    if ((o.resting.get(endpointId(e)) ?? 0) > t0) continue;
    const left = o.totalWaitMs - (t0 - start);
    if (left < ATTEMPT_MIN_MS) break;
    const r = await o.attempt(e, Math.min(ATTEMPT_MAX_MS, left));
    const ms = o.now() - t0;
    if (r.ok && o.accept(r.text)) {
      o.onTry?.(e, 'ok', ms);
      return r;
    }
    last = r.ok ? 'unavailable' : r.reason;
    o.onTry?.(e, r.ok ? 'refused' : r.reason, ms);
    o.resting.set(endpointId(e), o.now() + REST_MS[last]);
  }
  return { ok: false, reason: last };
}
