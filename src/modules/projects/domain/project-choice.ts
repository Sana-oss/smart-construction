// Which project the owner works on (3.2 «مشاريعي», S08.1; owner's decision D11 of 21 Nov 2026). Pure rules, no storage.
// An owner may have several projects; the one in use is remembered in a cookie (the active project). The cookie is only a
// preference: it is checked against the projects the signed-in user can actually read (RLS), never trusted.

/** At most this many ACTIVE projects per owner (archived ones do not count). The database enforces the same number (0034). */
export const MAX_ACTIVE_PROJECTS = 5;

export type ProjectStatus = 'active' | 'archived';

export type ProjectChoice =
  | { kind: 'none' } // no active project: the wizard
  | { kind: 'use'; id: string } // this one
  | { kind: 'pick' }; // several and no valid saved choice: the owner picks from «مشاريعي»

/**
 * @param activeIds ids of the active projects the user can read, oldest first
 * @param savedId   the id kept in the cookie, or null
 */
export function chooseProject(activeIds: readonly string[], savedId: string | null): ProjectChoice {
  if (activeIds.length === 0) return { kind: 'none' };
  if (savedId !== null && activeIds.includes(savedId)) return { kind: 'use', id: savedId };
  if (activeIds.length === 1) return { kind: 'use', id: activeIds[0]! };
  return { kind: 'pick' };
}

/** May the owner add (or restore) one more active project? */
export function canAddProject(activeOwnedCount: number): boolean {
  return activeOwnedCount < MAX_ACTIVE_PROJECTS;
}

/** A project id is a uuid; anything else in the cookie is ignored. */
export function isProjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
