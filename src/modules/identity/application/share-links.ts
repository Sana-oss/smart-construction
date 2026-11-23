import { isUuid, todayInTripoli } from '@/shared-kernel';
import {
  expiryFrom,
  shareStatus,
  validateShareLink,
  type ShareError,
  type ShareLinkInput,
  type SharePeriod,
  type ShareScope,
  type ShareStatus,
} from '../domain/share-link';

// Use cases: the read-only share link (3.11, FR-ID-04, UC-28). Run on the server as the signed-in owner, under RLS (a link
// is the owner's alone, 0033). The database keeps only the HASH of the token; the token itself leaves here once, inside the
// link the owner copies.

export interface ShareLinkRecord {
  id: string;
  /** A name only the owner sees; null when none was given. */
  label: string | null;
  scope: ShareScope[];
  /** ISO timestamp */
  expiresAt: string;
  revoked: boolean;
  /** ISO timestamp; null while the link is not revoked. */
  revokedAt: string | null;
  createdAt: string;
  /** S05 «الفترة» (0040): the month whose activity is shown; null = the whole project. */
  period: SharePeriod | null;
}

export interface NewShareLinkRecord {
  projectId: string;
  /** The signed-in owner (created_by; the database checks it is the caller). */
  createdBy: string;
  /** sha-256 of the token, hex. */
  tokenHash: string;
  expiresAt: string;
  label: string | null;
  scope: ShareScope[];
  period: SharePeriod | null;
}

export type ShareFailure = 'not_allowed' | 'not_found' | 'rejected' | 'unavailable';
export type ShareOutcome = { status: 'done' } | { status: 'failed'; reason: ShareFailure };

/** Port. The Supabase adapter is infra/supabase-share-store.ts; tests use a fake. */
export interface ShareLinkStore {
  /** The project's links, newest first. Never the token hash. */
  list(projectId: string): Promise<ShareLinkRecord[]>;
  add(link: NewShareLinkRecord): Promise<ShareOutcome>;
  /** Cancels a link: the database stamps the time, audits it, and a revoked link never comes back. */
  revoke(projectId: string, id: string): Promise<ShareOutcome>;
}

/** Port: makes a token and its hash. The adapter is infra/share-token.ts (random bytes, sha-256). */
export interface ShareTokenMaker {
  make(): { token: string; hash: string };
}

export type CreateShareResult =
  /** `token` is shown ONCE: it cannot be read back (only its hash is stored). */
  | { ok: true; token: string; expiresAt: string; label: string | null; scope: ShareScope[]; period: SharePeriod | null }
  | { ok: false; kind: 'invalid'; errors: ShareError[] }
  | { ok: false; kind: 'failed'; reason: ShareFailure };

export async function createShareLink(
  store: ShareLinkStore,
  maker: ShareTokenMaker,
  command: ShareLinkInput & { projectId: string; userId: string },
  now: Date,
): Promise<CreateShareResult> {
  if (!isUuid(command.projectId) || !isUuid(command.userId)) return { ok: false, kind: 'failed', reason: 'not_allowed' };
  const valid = validateShareLink(command, todayInTripoli(now));
  if (!valid.ok) return { ok: false, kind: 'invalid', errors: valid.errors };
  const { label, scope, days, period } = valid.value;

  const { token, hash } = maker.make();
  const expiresAt = expiryFrom(now.getTime(), days);
  const outcome = await store.add({
    projectId: command.projectId.toLowerCase(),
    createdBy: command.userId.toLowerCase(),
    tokenHash: hash,
    expiresAt,
    label,
    scope,
    period,
  });
  return outcome.status === 'done' ? { ok: true, token, expiresAt, label, scope, period } : { ok: false, kind: 'failed', reason: outcome.reason };
}

export interface ShareLinkRow extends ShareLinkRecord {
  status: ShareStatus;
}

/** The owner's list: every link with its status (active, expired or revoked) at `now`. */
export async function listShareLinks(store: ShareLinkStore, projectId: string, now: Date): Promise<ShareLinkRow[]> {
  const links = await store.list(projectId);
  return links.map((l) => ({ ...l, status: shareStatus(l, now) }));
}

export async function revokeShareLink(store: ShareLinkStore, command: { projectId: string; id: string }): Promise<{ ok: true } | { ok: false; reason: ShareFailure }> {
  if (!isUuid(command.projectId) || !isUuid(command.id)) return { ok: false, reason: 'not_found' };
  const outcome = await store.revoke(command.projectId.toLowerCase(), command.id.toLowerCase());
  return outcome.status === 'done' ? { ok: true } : { ok: false, reason: outcome.reason };
}
