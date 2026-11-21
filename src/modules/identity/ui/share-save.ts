// Server-only wiring of the share link: the owner's use cases with the signed-in user's client (RLS: a link is the owner's alone),
// and the public read with the token (anon, only the share_*_v views). Called by the Server Actions and pages in src/app/share.

import { createShareSupabase } from '@/platform/supabase/share';
import { createServerSupabase } from '@/platform/supabase/server';
import { createShareLink, listShareLinks, revokeShareLink } from '../application/share-links';
import { isShareToken, type ShareLinkInput } from '../domain/share-link';
import type { SharedReportData } from '../domain/shared-report';
import { shareTokenMaker } from '../infra/share-token';
import { supabaseShareStore } from '../infra/supabase-share-store';
import { readSharedReport } from '../infra/supabase-shared-reader';

export async function makeShareLink(command: ShareLinkInput & { projectId: string; userId: string }) {
  return createShareLink(supabaseShareStore(await createServerSupabase()), shareTokenMaker, command, new Date());
}

export async function getShareLinks(projectId: string) {
  return listShareLinks(supabaseShareStore(await createServerSupabase()), projectId, new Date());
}

export async function cancelShareLink(command: { projectId: string; id: string }) {
  return revokeShareLink(supabaseShareStore(await createServerSupabase()), command);
}

/** What the link opens, or null for a link that is not valid (a token of the wrong shape is refused before any request). */
export async function getSharedReport(token: string): Promise<SharedReportData | null> {
  if (!isShareToken(token)) return null;
  return readSharedReport(createShareSupabase(token));
}
