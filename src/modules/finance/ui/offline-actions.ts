'use server';

// Server Action: send ONE expense that waited on the phone (3.20; FR-FIN-02, NFR-REL-01). Called by the sync in the browser when
// the signal returns. Runs as the signed-in user, under RLS: the database decides whether this user may record an expense in that
// project. The payload comes from the phone and is checked again by the domain rules (sendQueuedExpense -> createExpense).

import { revalidatePath } from 'next/cache';
import { getSignedInUserId } from '@/modules/identity';
import { createServerSupabase } from '@/platform/supabase/server';
import { sendQueuedExpense, type QueuedExpensePayload, type SendOutcome } from '../application/offline-expense';
import { supabaseExpenseGateway } from '../infra/supabase-expense-gateway';

export async function sendQueuedExpenseAction(payload: QueuedExpensePayload): Promise<SendOutcome> {
  if (typeof payload !== 'object' || payload === null) return { kind: 'refused', reason: 'rejected' };
  const userId = await getSignedInUserId();
  const outcome = await sendQueuedExpense(supabaseExpenseGateway(await createServerSupabase()), userId, payload);
  if (outcome.kind === 'stored') revalidatePath('/', 'layout');
  return outcome;
}
