import { isUuid, todayInTripoli } from '@/shared-kernel';
import { validateNewExpense, type ExpenseError, type NewExpenseInput } from './expense';

// Quick expense with no signal (3.20, slice 1; FR-FIN-02, NFR-REL-01; design S33.1 «حالة المزامنة»; owner's decisions of 23 Nov
// 2026, change register). Pure: no React, no browser storage, no database.
//
// An expense typed with no connection waits on the phone, then is sent when the signal returns. Decisions:
//   * the six fields and the foreign currency, and (slice 2, 23 Nov) the receipt photo: kept on the phone with the expense and
//     uploaded just before it is sent; the two always go together (an expense is never sent without the photo it was saved with);
//   * each waiting expense belongs to the user and the project it was typed for, and is sent only while that user is signed in;
//   * an expense the server refuses stays, marked refused with the reason, until the owner deletes it (nothing is lost silently);
//   * it keeps its client_op_id from the moment it was typed, so sending it again never stores it twice (NFR-REL-01).

/** The answers of the quick-expense form, as typed (strings). */
export type QueuedExpenseValues = Required<{ [K in keyof Omit<NewExpenseInput, 'clientOpId'>]: string }>;

export type QueuedExpenseStatus = 'waiting' | 'refused';

/** Why the server refused it. 'invalid' = the domain rules (e.g. a date that became wrong); the rest are ExpenseFailure. */
export type RefusalReason = 'invalid' | 'not_allowed' | 'unknown_reference' | 'rejected';

export interface QueuedExpense {
  clientOpId: string;
  userId: string;
  projectId: string;
  /** When it was typed (ISO timestamp, from the phone's clock). */
  savedAt: string;
  values: QueuedExpenseValues;
  status: QueuedExpenseStatus;
  reason: RefusalReason | null;
  /** How many times sending failed for lack of a connection (shown as information only). */
  attempts: number;
  /** Slice 2: a receipt photo is kept on the phone with it (stored apart, under the same client_op_id). */
  hasReceipt: boolean;
}

const FIELDS: (keyof QueuedExpenseValues)[] = ['title', 'amount', 'expenseType', 'phaseId', 'payee', 'paidOn', 'currency', 'originalAmount', 'rate'];

/**
 * Checks the answers with the same rules as the server (validateNewExpense) and makes the waiting expense. An empty date
 * becomes the day it was typed, in Libya: sent tomorrow, it is still today's expense.
 */
export function queueExpense(
  input: { values: Partial<Record<keyof QueuedExpenseValues, string | null>>; clientOpId: string; userId: string; projectId: string; hasReceipt?: boolean },
  now: Date,
): { ok: true; entry: QueuedExpense } | { ok: false; errors: ExpenseError[] } {
  const today = todayInTripoli(now);
  const values = Object.fromEntries(FIELDS.map((f) => [f, (input.values[f] ?? '').trim()])) as QueuedExpenseValues;
  if (values.paidOn === '') values.paidOn = today;
  const checked = validateNewExpense({ ...values, clientOpId: input.clientOpId }, today);
  if (!checked.ok) return { ok: false, errors: checked.errors };
  if (!isUuid(input.userId) || !isUuid(input.projectId)) return { ok: false, errors: [{ field: 'clientOpId', code: 'invalid_id' }] };
  return {
    ok: true,
    entry: {
      clientOpId: checked.value.clientOpId,
      userId: input.userId.toLowerCase(),
      projectId: input.projectId.toLowerCase(),
      savedAt: now.toISOString(),
      values,
      status: 'waiting',
      reason: null,
      attempts: 0,
      hasReceipt: input.hasReceipt === true,
    },
  };
}

/** What happened when one waiting expense was sent. */
export type SendOutcome =
  /** Stored (or it had been stored before: the same client_op_id). */
  | { kind: 'stored' }
  /** The server said no: keep it, marked refused, until the owner deletes it. */
  | { kind: 'refused'; reason: RefusalReason }
  /** No connection, the server could not answer, or the user is not signed in: try again later. */
  | { kind: 'unreachable' };

/** The waiting expense after a send: null = remove it from the phone. */
export function afterSend(entry: QueuedExpense, outcome: SendOutcome): QueuedExpense | null {
  if (outcome.kind === 'stored') return null;
  if (outcome.kind === 'refused') return { ...entry, status: 'refused', reason: outcome.reason };
  return { ...entry, attempts: entry.attempts + 1 };
}

/** The expenses to send now: this user's waiting ones, oldest first. Refused ones are never sent again by themselves. */
export function toSend(entries: QueuedExpense[], userId: string): QueuedExpense[] {
  const me = userId.toLowerCase();
  return entries
    .filter((e) => e.userId === me && e.status === 'waiting')
    .sort((a, b) => Date.parse(a.savedAt) - Date.parse(b.savedAt) || a.clientOpId.localeCompare(b.clientOpId));
}

export interface SyncSummary {
  waiting: number;
  refused: number;
  /** This user's entries, newest first, for the screen. */
  entries: QueuedExpense[];
}

/** Design S33.1: what is waiting on this phone for this user. Another user's entries are never counted or shown. */
export function syncSummary(entries: QueuedExpense[], userId: string): SyncSummary {
  const mine = entries
    .filter((e) => e.userId === userId.toLowerCase())
    .sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt) || b.clientOpId.localeCompare(a.clientOpId));
  return {
    waiting: mine.filter((e) => e.status === 'waiting').length,
    refused: mine.filter((e) => e.status === 'refused').length,
    entries: mine,
  };
}
