// The read-only share link for the engineer (3.11, FR-ID-04, UC-28; owner's decisions of 21 Nov 2026, change register).
// Pure: no React, no database, no clock of its own (the time is always given). The link carries a secret token; the database
// keeps only its hash, so the token exists in full only in the link the owner copies at the moment it is made.

/**
 * The sections a link can show, in the order they are listed. S05/S06 (owner's decisions of 23 Nov 2026, change register) added
 * 'materials' (quantities only, never prices or suppliers) and 'money' (TOTALS only: budget, spent so far, spent in the period;
 * never an expense, a contract, a price or a payee). 'money' is off by default and needs the owner's explicit confirmation: it
 * reverses the decision of 21 Nov «the link never shows money». Contracts, identity and photos are NEVER among them.
 */
export const SHARE_SCOPES = ['phases', 'checklists', 'issues', 'concrete', 'materials', 'money'] as const;
/** Sections the form leaves unticked. */
export const SHARE_SCOPES_OFF_BY_DEFAULT: readonly ShareScope[] = ['money'];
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

export type ShareField = 'label' | 'scope' | 'days' | 'period';
/** money_unconfirmed: 'money' was ticked without ticking «I understand the recipient will see my budget and spending». */
export type ShareErrorCode = 'too_long' | 'required' | 'unknown_choice' | 'money_unconfirmed';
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
  /** S05 «الفترة»: "YYYY-MM" (one month, at most the current one) or empty for the whole project. */
  period?: string | null;
  /** "yes" when the owner confirmed sharing money totals. */
  moneyConfirmed?: string | null;
}

/** Calendar dates, "YYYY-MM-DD", both included. */
export interface SharePeriod {
  from: string;
  to: string;
}

export interface NewShareLink {
  label: string | null;
  scope: ShareScope[];
  days: ShareDays;
  /** null = the whole project. */
  period: SharePeriod | null;
}

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "2026-02" -> 1 to 28 February 2026 (leap years counted). null for anything that is not a month. */
export function monthRange(month: string): SharePeriod | null {
  const m = MONTH.exec(month);
  if (!m) return null;
  const year = Number(m[1]);
  const mm = Number(m[2]);
  const last = new Date(Date.UTC(year, mm, 0)).getUTCDate();
  return { from: `${m[1]}-${m[2]}-01`, to: `${m[1]}-${m[2]}-${String(last).padStart(2, '0')}` };
}

/** The months offered in «الفترة»: this month and the `count - 1` before it, newest first. `today` is "YYYY-MM-DD" in Libya. */
export function recentMonths(today: string, count = 6): string[] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

const clean = (s: string | null | undefined) => (s ?? '').trim().replace(/\s+/g, ' ');

/** @param today "YYYY-MM-DD" in Libya: a period cannot be a month after this one. Without it, any month is accepted. */
export function validateShareLink(input: ShareLinkInput, today?: string): { ok: true; value: NewShareLink } | { ok: false; errors: ShareError[] } {
  const errors: ShareError[] = [];

  const label = clean(input.label) || null;
  if (label !== null && [...label].length > SHARE_LABEL_MAX) errors.push({ field: 'label', code: 'too_long' });

  const given = input.scope == null ? [] : typeof input.scope === 'string' ? [input.scope] : [...input.scope];
  const picked = given.map((s) => s.trim()).filter((s) => s !== '');
  let scope: ShareScope[] = [];
  if (picked.length === 0) errors.push({ field: 'scope', code: 'required' });
  else if (!picked.every(isShareScope)) errors.push({ field: 'scope', code: 'unknown_choice' });
  else scope = SHARE_SCOPES.filter((s) => picked.includes(s)); // each once, in the list's order
  if (scope.includes('money') && clean(input.moneyConfirmed) !== 'yes') errors.push({ field: 'scope', code: 'money_unconfirmed' });

  const periodRaw = clean(input.period);
  const period = periodRaw === '' ? null : monthRange(periodRaw);
  if (periodRaw !== '' && (period === null || (today !== undefined && period.from > today))) errors.push({ field: 'period', code: 'unknown_choice' });

  const daysRaw = clean(input.days);
  const n = daysRaw === '' ? SHARE_DEFAULT_DAYS : Number(daysRaw);
  const days = (SHARE_DURATIONS_DAYS as readonly number[]).includes(n) && /^\d+$/.test(daysRaw === '' ? String(SHARE_DEFAULT_DAYS) : daysRaw) ? (n as ShareDays) : null;
  if (days === null) errors.push({ field: 'days', code: 'unknown_choice' });

  if (errors.length > 0 || days === null) return { ok: false, errors };
  return { ok: true, value: { label, scope, days, period } };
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
