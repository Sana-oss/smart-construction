// Use cases: read, save and remove where the plot is (FR-PRJ-07). The store works with the signed-in user's session: every member
// reads it, only the owner writes it (RLS, migration 0060).

import { validateSiteLocation, type SiteLocation, type SiteLocationErrorCode } from '../domain/site-location';

export interface SiteLocationStore {
  /** null when no pin was saved (or the caller may not read the project). */
  get(projectId: string): Promise<(SiteLocation & { updatedAt: string }) | null>;
  /** Insert or replace; false when the database refused (not the owner). */
  save(projectId: string, site: SiteLocation): Promise<boolean>;
  /** false when the database refused (not the owner). */
  remove(projectId: string): Promise<boolean>;
}

export async function getSiteLocation(store: SiteLocationStore, projectId: string) {
  try {
    return await store.get(projectId);
  } catch {
    return null;
  }
}

export type SaveSiteLocationResult =
  | { ok: true }
  | { ok: false; kind: 'invalid'; errors: { field: keyof SiteLocation; code: SiteLocationErrorCode }[] }
  | { ok: false; kind: 'failed' };

export async function saveSiteLocation(
  store: SiteLocationStore,
  projectId: string,
  input: { latitude?: string | null; longitude?: string | null },
): Promise<SaveSiteLocationResult> {
  const checked = validateSiteLocation(input);
  if (!checked.ok) return { ok: false, kind: 'invalid', errors: checked.errors };
  try {
    return (await store.save(projectId, checked.value)) ? { ok: true } : { ok: false, kind: 'failed' };
  } catch {
    return { ok: false, kind: 'failed' };
  }
}

export async function removeSiteLocation(store: SiteLocationStore, projectId: string): Promise<boolean> {
  try {
    return await store.remove(projectId);
  } catch {
    return false;
  }
}
