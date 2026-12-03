import { describe, expect, it } from 'vitest';
import { marketDayFrom } from './market-rate';

// Made-up readings in the shape of the source's answer (test fixtures, not market data).
const body = {
  data: [
    { currency: 'USD', rate: 7.25, timestamp: '2026-11-26T09:00:00Z' },
    { currency: 'EUR', rate: 8.1, timestamp: '2026-11-26T09:00:00Z' },
    { currency: 'USD', rate: '7.4', timestamp: '2026-11-26T18:00:00Z' },
    { currency: 'USD', rate: 7.1, timestamp: '2026-11-26T12:00:00Z' },
  ],
};

describe('marketDayFrom', () => {
  it("keeps the day's latest reading, its lowest and highest, and how many, for the currency asked", () => {
    expect(marketDayFrom(body, '2026-11-26')).toEqual({ observedOn: '2026-11-26', close: '7.4000', low: '7.1000', high: '7.4000', readings: 3 });
    expect(marketDayFrom(body, '2026-11-26', 'EUR')).toMatchObject({ close: '8.1000', readings: 1 });
  });

  it('ignores readings that are not a positive rate with a time, and says null when none is left', () => {
    const bad = { data: [{ currency: 'USD', rate: 0, timestamp: 't' }, { currency: 'USD', rate: 'abc', timestamp: 't' }, { currency: 'USD', rate: 7 }, null] };
    expect(marketDayFrom(bad, '2026-11-26')).toBeNull();
    expect(marketDayFrom({ data: [...bad.data, { currency: 'USD', rate: '7.5', timestamp: 't' }] }, '2026-11-26')).toMatchObject({ close: '7.5000', readings: 1 });
  });

  it('says null for an answer of the wrong shape or a bad date', () => {
    expect(marketDayFrom(null, '2026-11-26')).toBeNull();
    expect(marketDayFrom({ data: 'x' }, '2026-11-26')).toBeNull();
    expect(marketDayFrom({}, '2026-11-26')).toBeNull();
    expect(marketDayFrom(body, '26/11/2026')).toBeNull();
  });
});
