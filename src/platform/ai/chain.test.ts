import { describe, expect, it } from 'vitest';
import {
  ATTEMPT_MAX_MS,
  REST_MS,
  UserLimiter,
  orderForTask,
  orderVariable,
  positiveInt,
  readProviders,
  runChain,
  type AttemptResult,
  type Endpoint,
} from './chain';

// The model chain shared by every AI feature (owner's decisions of 27 Nov 2026): up to nine providers, an order per feature, a limit
// per user per hour, a total wait, and models that just failed are skipped for a while.

const env = {
  AI_CHAT_BASE_URL: 'https://openrouter.ai/api/v1/',
  AI_CHAT_API_KEY: 'k1',
  AI_CHAT_MODELS: 'a:free, b:free ,,',
  AI_CHAT_2_BASE_URL: 'https://api.groq.com/openai/v1',
  AI_CHAT_2_API_KEY: 'k2',
  AI_CHAT_2_MODEL: 'g',
  // provider 3 is missing: skipped, the numbers after it still count
  AI_CHAT_5_BASE_URL: 'https://api.mistral.ai/v1',
  AI_CHAT_5_API_KEY: 'k5',
  AI_CHAT_5_MODELS: 'm',
  AI_CHAT_9_BASE_URL: 'https://example.org/v1',
  AI_CHAT_9_API_KEY: 'k9',
  AI_CHAT_9_MODELS: 'z',
};
const names = (es: Endpoint[]) => es.map((e) => `${e.provider}:${e.model}`);

describe('readProviders', () => {
  it('reads up to nine providers in order, each provider\'s models as written', () => {
    expect(names(readProviders(env))).toEqual(['1:a:free', '1:b:free', '2:g', '5:m', '9:z']);
    expect(readProviders(env)[0].baseUrl).toBe('https://openrouter.ai/api/v1');
  });
  it('ignores a provider without a key, without a model, or not on https; a tenth provider is not read', () => {
    expect(
      readProviders({
        AI_CHAT_BASE_URL: 'https://x/v1', AI_CHAT_MODELS: 'a',
        AI_CHAT_2_BASE_URL: 'https://x/v1', AI_CHAT_2_API_KEY: 'k',
        AI_CHAT_3_BASE_URL: 'http://x/v1', AI_CHAT_3_API_KEY: 'k', AI_CHAT_3_MODELS: 'a',
        AI_CHAT_10_BASE_URL: 'https://x/v1', AI_CHAT_10_API_KEY: 'k', AI_CHAT_10_MODELS: 'a',
      }),
    ).toEqual([]);
  });
});

describe('orderForTask', () => {
  const all = readProviders(env);
  it('puts the named providers first, in that order, then the others as usual (the fallback stays shared)', () => {
    expect(names(orderForTask(all, '5,2'))).toEqual(['5:m', '2:g', '1:a:free', '1:b:free', '9:z']);
  });
  it('ignores unknown, repeated or wrong numbers; no order keeps the usual one', () => {
    expect(names(orderForTask(all, ' 2, 2, 0, 12, x, '))).toEqual(['2:g', '1:a:free', '1:b:free', '5:m', '9:z']);
    expect(names(orderForTask(all, undefined))).toEqual(names(all));
  });
  it('names the order variable after the task', () => {
    expect(orderVariable('voice')).toBe('AI_ORDER_VOICE');
  });
});

describe('positiveInt', () => {
  it('a positive whole number, else the default', () => {
    expect(positiveInt(' 30 ', 60)).toBe(30);
    expect([positiveInt(undefined, 60), positiveInt('0', 60), positiveInt('-3', 60), positiveInt('2.5', 60), positiveInt('x', 60)]).toEqual([60, 60, 60, 60, 60]);
  });
});

describe('UserLimiter', () => {
  it('allows the limit per user in a sliding hour; a refused request is not counted; users are counted apart', () => {
    const l = new UserLimiter(2);
    expect([l.take('u', 0), l.take('u', 1000), l.take('u', 2000)]).toEqual([true, true, false]);
    expect(l.take('other', 2000)).toBe(true);
    expect(l.take('u', 60 * 60_000)).toBe(true); // the first request left the window
    expect(l.take('u', 60 * 60_000 + 500)).toBe(false);
  });
});

describe('runChain', () => {
  const chain = readProviders(env);
  /** A fake clock and fake models: each model answers after `ms` with `result`. */
  function setup(answers: Record<string, { ms: number; result: AttemptResult }>, totalWaitMs = 25_000) {
    let clock = 0;
    const tried: { model: string; timeoutMs: number }[] = [];
    const resting = new Map<string, number>();
    const run = () =>
      runChain(chain, {
        attempt: async (e, timeoutMs) => {
          tried.push({ model: e.model, timeoutMs });
          const a = answers[e.model] ?? { ms: 100, result: { ok: false, reason: 'unavailable' } };
          clock += Math.min(a.ms, timeoutMs);
          return a.ms > timeoutMs ? { ok: false, reason: 'unavailable' } : a.result;
        },
        accept: (t) => t.startsWith('{'),
        resting,
        totalWaitMs,
        now: () => clock,
      });
    return { run, tried, resting, setClock: (t: number) => (clock = t) };
  }

  it('the first usable answer wins; an unusable one (no JSON) moves to the next model', async () => {
    const s = setup({ 'a:free': { ms: 100, result: { ok: true, text: 'sorry' } }, 'b:free': { ms: 100, result: { ok: true, text: '{}' } } });
    expect(await s.run()).toEqual({ ok: true, text: '{}' });
    expect(s.tried.map((t) => t.model)).toEqual(['a:free', 'b:free']);
  });

  it('a model that failed rests (10 min after quota, 1 min after no answer) and is skipped meanwhile', async () => {
    const s = setup({ 'a:free': { ms: 100, result: { ok: false, reason: 'quota' } }, g: { ms: 100, result: { ok: true, text: '{}' } } });
    await s.run();
    expect(s.tried.map((t) => t.model)).toEqual(['a:free', 'b:free', 'g']);
    s.tried.length = 0;
    await s.run();
    expect(s.tried.map((t) => t.model)).toEqual(['g']);
    // After one minute: b:free (no answer) is back, a:free (quota) still rests.
    s.setClock(400 + REST_MS.unavailable);
    s.tried.length = 0;
    await s.run();
    expect(s.tried.map((t) => t.model)).toEqual(['b:free', 'g']);
    // After ten minutes: a:free is back too.
    s.setClock(1_000 + REST_MS.quota);
    s.tried.length = 0;
    await s.run();
    expect(s.tried.map((t) => t.model)).toEqual(['a:free', 'b:free', 'g']);
  });

  it('never waits longer than the total: each try gets at most 12 s and only the time left; then it stops', async () => {
    const slow = { ms: 60_000, result: { ok: true, text: '{}' } as AttemptResult };
    const s = setup({ 'a:free': slow, 'b:free': slow, g: slow, m: slow, z: slow }, 25_000);
    expect(await s.run()).toEqual({ ok: false, reason: 'unavailable' });
    expect(s.tried.map((t) => t.timeoutMs)).toEqual([ATTEMPT_MAX_MS, ATTEMPT_MAX_MS]); // 24 s used, 1 s left: not worth a third try
  });

  it('an empty chain is «not configured»; every model failing gives the last reason', async () => {
    expect(await runChain([], { attempt: async () => ({ ok: true, text: '{}' }), accept: () => true, resting: new Map(), totalWaitMs: 1, now: () => 0 })).toEqual({
      ok: false,
      reason: 'not_configured',
    });
    const s = setup({ z: { ms: 100, result: { ok: false, reason: 'quota' } } });
    expect(await s.run()).toEqual({ ok: false, reason: 'quota' });
  });
});
