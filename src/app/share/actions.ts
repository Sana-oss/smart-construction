'use server';

// Server Actions for the share links (3.11, FR-ID-04). In the app layer because they need the project (projects module) and the
// identity module's link use cases; identity may not import projects (same level). The project comes from the session, never
// from the form; the link is made as the signed-in owner, under RLS (a link is the owner's alone, 0033).

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  cancelShareLink,
  getSignedInUserId,
  makeShareLink,
  SHARE_PATH,
  shareErrorsAr,
  shareFailedAr,
  sharedReportPath,
  type ShareFormState,
} from '@/modules/identity';
import { getMyProject } from '@/modules/projects';

/** The address the owner's browser uses, so the link works wherever the app runs (the preview, the real site, a laptop). */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export async function createShareLinkAction(_prev: ShareFormState, form: FormData): Promise<ShareFormState> {
  const userId = await getSignedInUserId();
  const project = await getMyProject();
  if (!userId || !project) return { formError: shareFailedAr.no_project };

  const values = {
    label: String(form.get('label') ?? ''),
    scope: form.getAll('scope').map(String),
    days: String(form.get('days') ?? ''),
    period: String(form.get('period') ?? ''),
    moneyConfirmed: form.get('moneyConfirmed') === 'yes',
  };
  const result = await makeShareLink({ projectId: project.id, userId, ...values, moneyConfirmed: values.moneyConfirmed ? 'yes' : '' });
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: shareFailedAr[result.reason], values };
    const fieldErrors: ShareFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= shareErrorsAr[e.field][e.code];
    return { fieldErrors, values };
  }
  revalidatePath(SHARE_PATH);
  return { created: { url: `${await siteOrigin()}${sharedReportPath(result.token)}`, expiresAt: result.expiresAt, label: result.label, scope: result.scope, period: result.period } };
}

/** Bound to one link: cancel it. It stops working at once and cannot come back. */
export async function revokeShareLinkAction(id: string): Promise<void> {
  const project = await getMyProject();
  if (!project) redirect(SHARE_PATH);
  const result = await cancelShareLink({ projectId: project.id, id });
  revalidatePath(SHARE_PATH);
  redirect(result.ok ? `${SHARE_PATH}?done=revoked` : SHARE_PATH);
}
