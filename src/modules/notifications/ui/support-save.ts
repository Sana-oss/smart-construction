// Server-only wiring of «الدعم والتواصل» (FR-NTF-08): the use cases with the signed-in user's client (RLS 0061), the team's address from
// the server environment (SUPPORT_EMAIL, never in the repository: it is public) and the weekly report's Gmail (D17).

import { createServerSupabase } from '@/platform/supabase/server';
import { listMySupportMessages, sendSupportMessage } from '../application/support';
import type { SupportSender } from '../domain/support';
import { isMailerConfigured, smtpMailer } from '../infra/smtp-mailer';
import { supabaseSupportStore } from '../infra/supabase-support-store';

const nowInTripoli = () =>
  new Intl.DateTimeFormat('ar-LY', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Tripoli' }).format(new Date());

export async function sendSupport(projectId: string, input: { kind?: string | null; message?: string | null }, sender: () => Promise<SupportSender>) {
  const to = process.env.SUPPORT_EMAIL?.trim() || null;
  const send = to && isMailerConfigured() ? smtpMailer() : null;
  return sendSupportMessage(supabaseSupportStore(await createServerSupabase()), projectId, input, { to, send, sender, sentAt: nowInTripoli() });
}

export async function getMySupportMessages() {
  return listMySupportMessages(supabaseSupportStore(await createServerSupabase()));
}
