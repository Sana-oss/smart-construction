// What the signed-in user is in the project they work on (decision D11, slice 3, 22 Nov 2026). Pure rules. The DATABASE decides (RLS,
// migration 0035); this only tells the screens what to show: the money screens, the owner's buttons, the member's dashboard.

/** 'owner' owns the project; the others are its members (engineer and contractor are offered, editor and viewer are old and never offered). */
export type ProjectRole = 'owner' | 'engineer' | 'contractor' | 'editor' | 'viewer';

export interface ProjectAccess {
  role: ProjectRole;
  isOwner: boolean;
  /** May READ money (the owner, a member the owner allowed, and the old editor and viewer). */
  canSeeMoney: boolean;
  /** May WRITE money, phases and quantities: the owner and the old editor. Reading money never gives this. */
  canWriteMoney: boolean;
}

export function isProjectRole(value: unknown): value is ProjectRole {
  return value === 'owner' || value === 'engineer' || value === 'contractor' || value === 'editor' || value === 'viewer';
}

/** From the header the database gives every member (my_role, can_see_money). An unknown role is the least one: a viewer without money. */
export function projectAccess(role: unknown, canSeeMoney: boolean): ProjectAccess {
  const known = isProjectRole(role);
  const r: ProjectRole = known ? role : 'viewer';
  const isOwner = r === 'owner';
  return {
    role: r,
    isOwner,
    canSeeMoney: isOwner || r === 'editor' || (known && r === 'viewer') || canSeeMoney === true,
    canWriteMoney: isOwner || r === 'editor',
  };
}
