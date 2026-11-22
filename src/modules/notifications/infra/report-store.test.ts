import { describe, expect, it } from 'vitest';
import { reportSaveFailure } from './supabase-report-store';

describe('reportSaveFailure', () => {
  it('names what the database said', () => {
    expect(reportSaveFailure({ code: '42501' })).toBe('not_allowed');
    expect(reportSaveFailure({ code: '23514' })).toBe('rejected');
    expect(reportSaveFailure({ code: '23503' })).toBe('rejected');
    expect(reportSaveFailure({ code: 'x' })).toBe('unavailable');
    expect(reportSaveFailure({})).toBe('unavailable');
  });
});
