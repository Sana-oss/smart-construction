// «الدعم والتواصل» (FR-NTF-08; owner's decisions of 7 Dec 2026). Pure: what a message may be, and the mail that tells the team.

export const SUPPORT_KINDS = ['problem', 'suggestion', 'question'] as const;
export type SupportKind = (typeof SUPPORT_KINDS)[number];

/** Sanity limits, the same as the database's (0061). */
export const SUPPORT_MESSAGE_MIN = 10;
export const SUPPORT_MESSAGE_MAX = 2000;
/** Messages one user may send in an hour. The database enforces it (0062); this mirrors it for the message text only. */
export const SUPPORT_HOURLY_LIMIT = 5;

export type SupportErrorCode = 'kind_required' | 'too_short' | 'too_long';
export type SupportField = 'kind' | 'message';

export const isSupportKind = (v: unknown): v is SupportKind => typeof v === 'string' && (SUPPORT_KINDS as readonly string[]).includes(v);

/** Checks the kind and trims the message (length in characters, as the database counts them). */
export function validateSupportMessage(input: {
  kind?: string | null;
  message?: string | null;
}): { ok: true; value: { kind: SupportKind; message: string } } | { ok: false; errors: { field: SupportField; code: SupportErrorCode }[] } {
  const errors: { field: SupportField; code: SupportErrorCode }[] = [];
  const kind = input.kind ?? '';
  const message = (input.message ?? '').trim();
  const length = [...message].length;
  if (!isSupportKind(kind)) errors.push({ field: 'kind', code: 'kind_required' });
  if (length < SUPPORT_MESSAGE_MIN) errors.push({ field: 'message', code: 'too_short' });
  else if (length > SUPPORT_MESSAGE_MAX) errors.push({ field: 'message', code: 'too_long' });
  if (errors.length > 0 || !isSupportKind(kind)) return { ok: false, errors };
  return { ok: true, value: { kind, message } };
}

/** Who sent it and from where, for the team to answer. Never an identity number (FR-ID-06). */
export interface SupportSender {
  fullName: string;
  /** As its owner types it (0912345678), or null. */
  phone: string | null;
  projectName: string;
  /** The sender's role in that project, already in Arabic. */
  roleAr: string;
  /** The app's version and build code, as «عن ركيزة» shows them. */
  appVersion: string;
}

export interface SupportMail {
  to: string;
  subject: string;
  text: string;
}

export const SUPPORT_KIND_AR: Record<SupportKind, string> = {
  problem: 'مشكلة',
  suggestion: 'اقتراح',
  question: 'سؤال',
};

/** The notice mailed to the team's support address. `sentAt` is already formatted (Africa/Tripoli). */
export function buildSupportMail(to: string, msg: { kind: SupportKind; message: string }, sender: SupportSender, sentAt: string): SupportMail {
  const lines = [
    `النوع: ${SUPPORT_KIND_AR[msg.kind]}`,
    `من: ${sender.fullName || '—'}`,
    `الهاتف: ${sender.phone ?? '—'}`,
    `المشروع: ${sender.projectName} (${sender.roleAr})`,
    `النسخة: ${sender.appVersion}`,
    `الوقت: ${sentAt}`,
    '',
    msg.message,
    '',
    '— رسالة من شاشة «الدعم والتواصل» في ركيزة. الرد يكون بالهاتف أو البريد، خارج التطبيق.',
  ];
  return { to, subject: `ركيزة · ${SUPPORT_KIND_AR[msg.kind]} من ${sender.fullName || 'مستخدم'}`, text: lines.join('\n') };
}
