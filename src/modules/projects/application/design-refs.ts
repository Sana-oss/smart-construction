// Use cases: read and save the project's design references (engineering review §5.4). The store works with the signed-in user's
// session: every member reads them, only the owner writes them (RLS, migration 0048).

import { validateDesignRefs, type DesignRefErrorCode, type DesignRefField, type DesignRefs } from '../domain/design-refs';

export interface DesignRefsStore {
  /** null when nothing was saved yet (or the caller may not read the project). */
  get(projectId: string): Promise<(DesignRefs & { updatedAt: string }) | null>;
  /** Insert or replace; false when the database refused (not the owner). */
  save(projectId: string, refs: DesignRefs): Promise<boolean>;
}

export async function getDesignRefs(store: DesignRefsStore, projectId: string) {
  try {
    return await store.get(projectId);
  } catch {
    return null;
  }
}

export type SaveDesignRefsResult =
  | { ok: true }
  | { ok: false; kind: 'invalid'; errors: { field: DesignRefField; code: DesignRefErrorCode }[] }
  | { ok: false; kind: 'failed' };

export async function saveDesignRefs(
  store: DesignRefsStore,
  projectId: string,
  input: Partial<Record<DesignRefField, string | null>>,
  today: string,
): Promise<SaveDesignRefsResult> {
  const checked = validateDesignRefs(input, today);
  if (!checked.ok) return { ok: false, kind: 'invalid', errors: checked.errors };
  try {
    return (await store.save(projectId, checked.value)) ? { ok: true } : { ok: false, kind: 'failed' };
  } catch {
    return { ok: false, kind: 'failed' };
  }
}
