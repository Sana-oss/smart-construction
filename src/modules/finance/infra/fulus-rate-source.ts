import type { RateSource } from '../application/record-market-rate';

// The outside source of the dollar's market rate: Fulus (fulus.ly), one day of readings from /rates/history (FR-FIN-14, D12).
// SERVER ONLY. The key is the server environment variable FULUS_API_KEY (never NEXT_PUBLIC_, never in code or logs: R8).
// Their terms (3.1(h)) forbid redistributing the data: the app shows it to its own users and keeps it out of the repository.
const BASE = 'https://fulus.ly/api/v1';
const TIMEOUT_MS = 15_000;

export const fulusRateSource = (): RateSource => ({
  async fetchDay(date, currency) {
    const key = process.env.FULUS_API_KEY;
    if (!key) return { ok: false, reason: 'unavailable' };
    const url = `${BASE}/rates/history?date=${encodeURIComponent(date)}&currency=${encodeURIComponent(currency)}&rate_type=cash`;
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: 'no-store',
      });
      if (res.status === 404) return { ok: false, reason: 'no_data' };
      if (!res.ok) return { ok: false, reason: 'unavailable' };
      return { ok: true, body: (await res.json()) as unknown };
    } catch {
      return { ok: false, reason: 'unavailable' };
    }
  },
});
