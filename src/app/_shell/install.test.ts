import { describe, expect, it } from 'vitest';
import { installOffer, isIos } from './install';

describe('installOffer', () => {
  it('says installed once the app is opened from the home screen', () => {
    expect(installOffer({ installed: true, canPrompt: true, ios: false })).toBe('installed');
    expect(installOffer({ installed: true, canPrompt: false, ios: true })).toBe('installed');
  });

  it('offers the install button when the browser allows it', () => {
    expect(installOffer({ installed: false, canPrompt: true, ios: false })).toBe('button');
  });

  it('shows the Share → Add to Home Screen hint on iOS', () => {
    expect(installOffer({ installed: false, canPrompt: false, ios: true })).toBe('ios-hint');
  });

  it('offers nothing when the browser cannot install', () => {
    expect(installOffer({ installed: false, canPrompt: false, ios: false })).toBe('none');
  });
});

describe('isIos', () => {
  it('knows iPhone and iPad (also the iPad that says Macintosh)', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
  });

  it('is false for Android and a Mac without touch', () => {
    expect(isIos('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 5)).toBe(false);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
  });
});
