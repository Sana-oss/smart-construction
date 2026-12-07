import { describe, expect, it } from 'vitest';
import { formatDegrees, geoUri, openStreetMapUrl, validateSiteLocation } from './site-location';

describe('validateSiteLocation (FR-PRJ-07)', () => {
  it('accepts a point in Libya and keeps 6 decimal places', () => {
    expect(validateSiteLocation({ latitude: ' 32.8872004 ', longitude: '13.1913' })).toEqual({
      ok: true,
      value: { latitude: 32.8872, longitude: 13.1913 },
    });
  });

  it('reads Arabic-Indic digits and the Arabic decimal separator', () => {
    expect(validateSiteLocation({ latitude: '٣٢٫١١٥', longitude: '٢٠٫٠٦' })).toEqual({ ok: true, value: { latitude: 32.115, longitude: 20.06 } });
  });

  it('needs both numbers', () => {
    expect(validateSiteLocation({ latitude: '', longitude: null })).toEqual({
      ok: false,
      errors: [
        { field: 'latitude', code: 'required' },
        { field: 'longitude', code: 'required' },
      ],
    });
  });

  it('refuses text that is not decimal degrees', () => {
    const r = validateSiteLocation({ latitude: '32°53′N', longitude: '13,19' });
    expect(r).toEqual({
      ok: false,
      errors: [
        { field: 'latitude', code: 'not_a_number' },
        { field: 'longitude', code: 'not_a_number' },
      ],
    });
  });

  it('refuses a point outside Libya, such as swapped numbers', () => {
    expect(validateSiteLocation({ latitude: '13.19', longitude: '32.88' })).toEqual({
      ok: false,
      errors: [
        { field: 'latitude', code: 'outside_libya' },
        { field: 'longitude', code: 'outside_libya' },
      ],
    });
  });
});

describe('links to the site', () => {
  const site = { latitude: 32.8872, longitude: 13.1913 };

  it('writes degrees with 6 decimal places', () => {
    expect(formatDegrees(site.latitude)).toBe('32.887200');
  });

  it('opens the point on openstreetmap.org', () => {
    expect(openStreetMapUrl(site)).toBe('https://www.openstreetmap.org/?mlat=32.887200&mlon=13.191300#map=18/32.887200/13.191300');
  });

  it('opens the point in the phone maps app', () => {
    expect(geoUri(site)).toBe('geo:32.887200,13.191300?q=32.887200,13.191300');
  });
});
