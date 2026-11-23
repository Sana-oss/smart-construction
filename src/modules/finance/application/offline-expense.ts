import { afterSend, type QueuedExpense, type QueuedExpenseValues, type RefusalReason, type SendOutcome } from '../domain/offline-expense';
import type { FileStore } from '@/platform/supabase/storage';
import { createExpense } from './create-expense';
import type { ExpenseGateway } from './expense-gateway';

// Use case: send one expense that waited on the phone (3.20, slice 1; FR-FIN-02, NFR-REL-01). Runs on the SERVER, as the
// signed-in user, under RLS. It is the same createExpense as the quick-expense form, with the project and the client_op_id the
// expense was typed with: a second send of the same expense stores nothing new (the database's unique client_op_id).
// Nothing from the phone is trusted: every answer is checked again by the domain rules and by the database.

export { afterSend };
export type { QueuedExpense, SendOutcome };

export interface QueuedExpensePayload {
  clientOpId: string;
  userId: string;
  projectId: string;
  values: QueuedExpenseValues;
  /** Slice 2: the receipt photo, uploaded by the phone just before this call ("<project id>/receipts/<id>.jpg"), or null. */
  receiptPath?: string | null;
}

const REFUSALS: RefusalReason[] = ['not_allowed', 'unknown_reference', 'rejected'];

/**
 * @param signedInUserId who is signed in now (null = nobody). An expense typed by another user is never sent under this
 *   session: it waits for its own user (owner's decision of 23 Nov 2026).
 */
export async function sendQueuedExpense(
  gateway: ExpenseGateway,
  signedInUserId: string | null,
  payload: QueuedExpensePayload,
  now: Date = new Date(),
  store?: FileStore,
): Promise<SendOutcome> {
  if (!signedInUserId || signedInUserId.toLowerCase() !== String(payload.userId).toLowerCase()) return { kind: 'unreachable' };
  const v = payload.values ?? ({} as QueuedExpenseValues);
  const result = await createExpense(
    gateway,
    {
      title: v.title,
      amount: v.amount,
      expenseType: v.expenseType,
      phaseId: v.phaseId,
      payee: v.payee,
      paidOn: v.paidOn,
      currency: v.currency,
      originalAmount: v.originalAmount,
      rate: v.rate,
      projectId: String(payload.projectId),
      clientOpId: String(payload.clientOpId),
      receiptPath: payload.receiptPath ?? null,
    },
    now,
    store,
  );
  if (result.ok) return { kind: 'stored' };
  if (result.kind === 'invalid') return { kind: 'refused', reason: 'invalid' };
  // The photo did not arrive whole (weak signal): createExpense has removed it; the phone uploads it again next time, with the
  // expense (owner's decision of 23 Nov 2026: the two always go together).
  if (result.reason === 'unavailable' || result.reason === 'receipt_missing') return { kind: 'unreachable' };
  return { kind: 'refused', reason: (REFUSALS as string[]).includes(result.reason) ? (result.reason as RefusalReason) : 'rejected' };
}
