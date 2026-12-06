import { describe, expect, it } from 'vitest';
import { appVersion } from './app-version';

describe('appVersion («عن ركيزة»)', () => {
  it('shortens the Vercel commit to 7 characters', () => {
    expect(appVersion({ version: '0.1.0', commit: '01D292146F94885D97369D72D19FA193F133A11A', builtAt: '2026-12-07T10:00:00.000Z' })).toEqual({
      version: '0.1.0',
      build: '01d2921',
      builtAt: '2026-12-07T10:00:00.000Z',
    });
  });

  it('has no build code or date when they are missing or not real', () => {
    expect(appVersion({ version: '0.1.0', commit: '', builtAt: '' })).toEqual({ version: '0.1.0', build: null, builtAt: null });
    expect(appVersion({ version: '0.1.0', commit: 'not-a-sha', builtAt: 'yesterday' })).toEqual({ version: '0.1.0', build: null, builtAt: null });
  });

  it('never shows an empty version', () => {
    expect(appVersion({}).version).toBe('0.0.0');
  });
});
