import { describe, expect, it, vi } from 'vitest';
import { MARKET_RATE_SOURCE, recordTodaysRate, type RateSource, type RateStore } from './record-market-rate';

// 2026-12-03 21:00 UTC = 23:00 on 3 Dec in Tripoli.
const NOW = new Date('2026-12-03T21:00:00Z');
const answer = { data: [{ currency: 'USD', rate: 7.3, timestamp: '2026-12-03T10:00:00Z' }] }; // test fixture

const store = (enabled = true): RateStore & { recordRate: ReturnType<typeof vi.fn> } => ({
  forecastEnabled: vi.fn(async () => enabled),
  recordRate: vi.fn(async () => undefined),
});
const source = (result: Awaited<ReturnType<RateSource['fetchDay']>>): RateSource & { fetchDay: ReturnType<typeof vi.fn> } => ({
  fetchDay: vi.fn(async () => result),
});

describe('recordTodaysRate', () => {
  it("records today's dollar rate (Tripoli's date) with its source", async () => {
    const s = store();
    const src = source({ ok: true, body: answer });
    const r = await recordTodaysRate(src, s, NOW);
    expect(r).toMatchObject({ status: 'recorded', day: { observedOn: '2026-12-03', close: '7.3000' } });
    expect(src.fetchDay).toHaveBeenCalledWith('2026-12-03', 'USD');
    expect(s.recordRate).toHaveBeenCalledWith(expect.objectContaining({ observedOn: '2026-12-03' }), 'USD', MARKET_RATE_SOURCE);
  });

  it('does nothing when the forecast is switched off (R6)', async () => {
    const s = store(false);
    const src = source({ ok: true, body: answer });
    expect(await recordTodaysRate(src, s, NOW)).toEqual({ status: 'switched_off' });
    expect(src.fetchDay).not.toHaveBeenCalled();
    expect(s.recordRate).not.toHaveBeenCalled();
  });

  it('records nothing when the source has no reading, is down, or answers in another shape', async () => {
    for (const [src, status] of [
      [source({ ok: false, reason: 'no_data' }), 'no_data'],
      [source({ ok: false, reason: 'unavailable' }), 'unavailable'],
      [source({ ok: true, body: { data: [] } }), 'no_data'],
    ] as const) {
      const s = store();
      expect((await recordTodaysRate(src, s, NOW)).status).toBe(status);
      expect(s.recordRate).not.toHaveBeenCalled();
    }
  });

  it('says unavailable when the database fails, without throwing', async () => {
    const s = store();
    s.recordRate.mockRejectedValueOnce(new Error('connection refused'));
    expect(await recordTodaysRate(source({ ok: true, body: answer }), s, NOW)).toEqual({ status: 'unavailable' });
  });
});
