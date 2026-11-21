// The read-only share link for the engineer (3.11, FR-ID-04, UC-28; owner's decisions of 21 Nov 2026, change register).
// Pure: no React, no database, no clock of its own (the time is always given). The link carries a secret token; the database
// keeps only its hash, so the token exists in full only in the link the owner copies at the moment it is made.

/** The sections a link can show, in the order they are listed. Money, contracts, identity and photos are NEVER among them. */
export const SHARE_SCOPES = ['phases', 'checklists', 'issues', 'concrete'] as const;
export type ShareScope = (typeof SHARE_SCOPES)[number];
export const isShareScope = (v: unknown): v is ShareScope => (SHARE_SCOPES as readonly unknown[]).includes(v);

/** How long a link works: the owner picks one of these (the database refuses more than 31 days). */
export const SHARE_DURATIONS_DAYS = [7, 14, 30] as const;
export type ShareDays = (typeof SHARE_DURATIONS_DAYS)[number];
export const SHARE_DEFAULT_DAYS: ShareDays = 7;
export const SHARE_LABEL_MAX = 60;

/** 32 random bytes in base64url are 43 characters of letters, digits, "-" and "_". */
export const SHARE_TOKEN_LENGTH = 43;
export const isShareToken = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);

export type ShareField = 'label' | 'scope' | 'days';
export type ShareErrorCode = 'too_long' | 'required' | 'unknown_choice';
export interface ShareError {
  field: ShareField;
  code: ShareErrorCode;
}

export interface ShareLinkInput {
  /** A name only the owner sees («المهندس أحمد»), so they know which link to cancel. Optional. */
  label?: string | null;
  /** The checked sections (a form sends one value per box). */
  scope?: string | readonly string[] | null;
  /** "7", "14" or "30"; empty = 7. */
  days?: string | null;
}

export interface NewShareLink {
  label: string | null;
  scope: ShareScope[];
  days: ShareDays;
}

const clean = (s: string | null | undefined) => (s ?? '').trim().replace(/\s+/g, ' ');

export function validateShareLink(input: ShareLinkInput): { ok: true; value: NewShareLink } | { ok: false; errors: ShareError[] } {
  const errors: ShareError[] = [];

  const label = clean(input.label) || null;
  if (label !== null && [...label].length > SHARE_LABEL_MAX) errors.push({ field: 'label', code: 'too_long' });

  const given = input.scope == null ? [] : typeof input.scope === 'string' ? [input.scope] : [...input.scope];
  const picked = given.map((s) => s.trim()).filter((s) => s !== '');
  let scope: ShareScope[] = [];
  if (picked.length === 0) errors.push({ field: 'scope', code: 'required' });
  else if (!picked.every(isShareScope)) errors.push({ field: 'scope', code: 'unknown_choice' });
  else scope = SHARE_SCOPES.filter((s) => picked.includes(s)); // each once, in the list's order

  const daysRaw = clean(input.days);
  const n = daysRaw === '' ? SHARE_DEFAULT_DAYS : Number(daysRaw);
  const days = (SHARE_DURATIONS_DAYS as readonly number[]).includes(n) && /^\d+$/.test(daysRaw === '' ? String(SHARE_DEFAULT_DAYS) : daysRaw) ? (n as ShareDays) : null;
  if (days === null) errors.push({ field: 'days', code: 'unknown_choice' });

  if (errors.length > 0 || days === null) return { ok: false, errors };
  return { ok: true, value: { label, scope, days } };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** When a link made at `nowMs` stops working. */
export const expiryFrom = (nowMs: number, days: ShareDays): string => new Date(nowMs + days * DAY_MS).toISOString();

export type ShareStatus = 'active' | 'expired' | 'revoked';

/** Revoked wins over expired: a cancelled link is cancelled, whatever its date. */
export function shareStatus(link: { revoked: boolean; expiresAt: string }, now: Date): ShareStatus {
  if (link.revoked) return 'revoked';
  return new Date(link.expiresAt).getTime() > now.getTime() ? 'active' : 'expired';
}

/** Whole days left (rounded up, so «اليوم الأخير» is 1); 0 when it is no longer active. */
export function daysLeft(expiresAt: string, now: Date): number {
  const left = new Date(expiresAt).getTime() - now.getTime();
  return left <= 0 ? 0 : Math.ceil(left / DAY_MS);
}
