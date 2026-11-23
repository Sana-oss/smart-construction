'use server';

// Server Action: send ONE expense that waited on the phone (3.20; FR-FIN-02, NFR-REL-01). Called by the sync in the browser when
// the signal returns. Runs as the signed-in user, under RLS: the database decides whether this user may record an expense in that
// project. The payload comes from the phone and is checked again by the domain rules (sendQueuedExpense -> createExpense).

import { revalidatePath } from 'next/cache';
import { getSignedInUserId } from '@/modules/identity';
import { isUuid } from '@/shared-kernel';
import { createServerSupabase } from '@/platform/supabase/server';
import { supabaseFileStore } from '@/platform/supabase/storage';
import { receiptStoragePath } from '../domain/receipt';
import { sendQueuedExpense, type QueuedExpensePayload, type SendOutcome } from '../application/offline-expense';
import { supabaseExpenseGateway } from '../infra/supabase-expense-gateway';

export async function sendQueuedExpenseAction(payload: QueuedExpensePayload): Promise<SendOutcome> {
  if (typeof payload !== 'object' || payload === null) return { kind: 'refused', reason: 'rejected' };
  const userId = await getSignedInUserId();
  const supabase = await createServerSupabase();
  const outcome = await sendQueuedExpense(supabaseExpenseGateway(supabase), userId, payload, new Date(), supabaseFileStore(supabase));
  if (outcome.kind === 'stored') revalidatePath('/', 'layout');
  return outcome;
}

export type QueuedReceiptTicket = { ok: true; path: string; token: string } | { ok: false };

/**
 * Slice 2: a one-time upload token for the receipt photo of a waiting expense, in the folder of the project the expense was typed
 * for (not the project open now). The storage policies of 0013 refuse the token to anyone who may not write to that project.
 */
export async function prepareQueuedReceiptUploadAction(projectId: string): Promise<QueuedReceiptTicket> {
  if (!isUuid(projectId) || !(await getSignedInUserId())) return { ok: false };
  const path = receiptStoragePath(projectId.toLowerCase(), crypto.randomUUID());
  const ticket = await supabaseFileStore(await createServerSupabase()).uploadTicket(path);
  return ticket ? { ok: true, path, token: ticket.token } : { ok: false };
}
