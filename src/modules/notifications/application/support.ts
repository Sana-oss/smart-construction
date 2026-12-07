// Use cases of «الدعم والتواصل» (FR-NTF-08). The store works as the signed-in user (RLS 0061: one's own messages only). The mail to the
// team is a notice only: the saved row is the record, so a mail that fails does not fail the message.

import {
  buildSupportMail,
  validateSupportMessage,
  type SupportErrorCode,
  type SupportField,
  type SupportKind,
  type SupportMail,
  type SupportSender,
} from '../domain/support';

export interface SupportRow {
  kind: SupportKind;
  message: string;
  createdAt: string;
}

/** 'refused': not a member of the project (RLS); 'rate_limited': the hourly limit of the database (0062). */
export type SupportAddResult = 'saved' | 'refused' | 'rate_limited';

export interface SupportStore {
  add(projectId: string, kind: SupportKind, message: string): Promise<SupportAddResult>;
  /** The caller's own messages, newest first. */
  listMine(limit: number): Promise<SupportRow[]>;
}

export type SendSupportResult =
  | { ok: true; mailed: boolean }
  | { ok: false; kind: 'invalid'; errors: { field: SupportField; code: SupportErrorCode }[] }
  | { ok: false; kind: 'failed' }
  | { ok: false; kind: 'rate_limited' };

export interface SupportNotice {
  /** The team's address (SUPPORT_EMAIL), or null when it is not set: then nothing is mailed. */
  to: string | null;
  send: ((mail: SupportMail) => Promise<void>) | null;
  /** Called only when there is someone to tell: reading the sender costs a query or two. */
  sender: () => Promise<SupportSender>;
  sentAt: string;
}

export async function sendSupportMessage(
  store: SupportStore,
  projectId: string,
  input: { kind?: string | null; message?: string | null },
  notice: SupportNotice,
): Promise<SendSupportResult> {
  const checked = validateSupportMessage(input);
  if (!checked.ok) return { ok: false, kind: 'invalid', errors: checked.errors };
  try {
    const added = await store.add(projectId, checked.value.kind, checked.value.message);
    if (added === 'rate_limited') return { ok: false, kind: 'rate_limited' };
    if (added !== 'saved') return { ok: false, kind: 'failed' };
  } catch {
    return { ok: false, kind: 'failed' };
  }
  if (!notice.to || !notice.send) return { ok: true, mailed: false };
  try {
    await notice.send(buildSupportMail(notice.to, checked.value, await notice.sender(), notice.sentAt));
    return { ok: true, mailed: true };
  } catch {
    return { ok: true, mailed: false };
  }
}

export async function listMySupportMessages(store: SupportStore, limit = 20): Promise<SupportRow[]> {
  try {
    return await store.listMine(limit);
  } catch {
    return [];
  }
}
