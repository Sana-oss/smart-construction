// Where the plot is (FR-PRJ-07; owner's decisions of 7 Dec 2026). Pure: what may be stored and how a point is written.
// A point is a latitude and a longitude in degrees (WGS 84, what OpenStreetMap and the phone's GPS use), kept to 6 decimal
// places (about 10 cm: far finer than a pin placed by a finger).

export interface SiteLocation {
  latitude: number;
  longitude: number;
}

export type SiteLocationErrorCode = 'required' | 'not_a_number' | 'outside_libya';

/**
 * A rectangle around Libya, a little wider than its borders on purpose (Libya lies roughly between 19.5° and 33.2° N and 9.3° and
 * 25.2° E). Only to catch a slip of the finger or swapped numbers, not to draw the border: a point near the border is accepted.
 */
export const LIBYA_BOUNDS = { south: 19, north: 34, west: 9, east: 26 } as const;

/** Where the map opens when no pin was saved yet: Libya as a whole. */
export const LIBYA_CENTER: SiteLocation = { latitude: 27, longitude: 17 };

const DECIMAL = /^[+-]?\d{1,3}(\.\d+)?$/;
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** Arabic-Indic digits and the Arabic decimal separator, as a phone keyboard may type them, to ASCII. */
function toAsciiNumber(s: string): string {
  return s
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.');
}

function parseDegrees(raw: string | null | undefined): number | 'required' | 'not_a_number' {
  const s = toAsciiNumber(raw ?? '');
  if (s === '') return 'required';
  if (!DECIMAL.test(s)) return 'not_a_number';
  return round6(Number(s));
}

/** Checks a point typed or picked by the owner: both numbers present, decimal degrees, and inside Libya. */
export function validateSiteLocation(
  input: { latitude?: string | null; longitude?: string | null },
): { ok: true; value: SiteLocation } | { ok: false; errors: { field: keyof SiteLocation; code: SiteLocationErrorCode }[] } {
  const errors: { field: keyof SiteLocation; code: SiteLocationErrorCode }[] = [];
  const lat = parseDegrees(input.latitude);
  const lng = parseDegrees(input.longitude);
  if (typeof lat === 'string') errors.push({ field: 'latitude', code: lat });
  if (typeof lng === 'string') errors.push({ field: 'longitude', code: lng });
  if (typeof lat === 'number' && (lat < LIBYA_BOUNDS.south || lat > LIBYA_BOUNDS.north)) errors.push({ field: 'latitude', code: 'outside_libya' });
  if (typeof lng === 'number' && (lng < LIBYA_BOUNDS.west || lng > LIBYA_BOUNDS.east)) errors.push({ field: 'longitude', code: 'outside_libya' });
  if (errors.length > 0 || typeof lat !== 'number' || typeof lng !== 'number') return { ok: false, errors };
  return { ok: true, value: { latitude: lat, longitude: lng } };
}

/** The point as the owner reads and types it: "32.887200, 13.191300" (latitude first, the usual order). */
export const formatDegrees = (n: number) => n.toFixed(6);

/** A link that opens the point on openstreetmap.org (a pin and zoom 18: the street level). */
export function openStreetMapUrl({ latitude, longitude }: SiteLocation): string {
  const lat = formatDegrees(latitude);
  const lng = formatDegrees(longitude);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

/** A geo: link, which a phone opens in its own maps app (to get directions to the site). */
export function geoUri({ latitude, longitude }: SiteLocation): string {
  const point = `${formatDegrees(latitude)},${formatDegrees(longitude)}`;
  return `geo:${point}?q=${point}`;
}
