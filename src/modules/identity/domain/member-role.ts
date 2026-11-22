import { normalizeLibyanMobile } from './phone';

// Project members and what each role may write (3.11 «أعضاء المشروع», S03.1/S03.2, FR-ID-03; owner's decision D11 of 21 Nov 2026).
// Pure rules. The DATABASE is the one that decides (private.can_write_area, migration 0035); this file mirrors it so the screens can say
// what a role does and so the two cannot drift unnoticed (the test below states the same table the SQL test checks).

/** The roles the owner can give. (The old 'editor' and 'viewer' of migration 0001 stay valid in the database but are never offered.) */
export const MEMBER_ROLES = ['engineer', 'contractor'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

/** Areas a member can write. Everything else (money, phases, quantities, the project itself) is the owner's. */
export const WRITE_AREAS = ['checklists', 'issues', 'concrete', 'photos', 'documents', 'tasks', 'stock'] as const;
export type WriteArea = (typeof WRITE_AREAS)[number];

/** At most this many members in one project (the database enforces the same number). */
export const MAX_MEMBERS = 10;

const WRITES: Record<MemberRole, readonly WriteArea[]> = {
  // 'stock': the stock count «جرد المتبقي» (3.23; owner's decision of 22 Nov 2026; migration 0038).
  engineer: ['checklists', 'issues', 'concrete', 'photos', 'documents', 'tasks', 'stock'],
  contractor: ['tasks', 'issues', 'photos'],
};

/** May a member of this role write in this area? (Reading is the same for both: everything except money, unless the owner grants it.) */
export function canWriteArea(role: MemberRole, area: WriteArea): boolean {
  return WRITES[role].includes(area);
}

export function isMemberRole(value: unknown): value is MemberRole {
  return typeof value === 'string' && (MEMBER_ROLES as readonly string[]).includes(value);
}

export type InviteError = 'phone_required' | 'phone_invalid' | 'role_required';

export interface InviteInput {
  phone: string;
  role: string;
  /** Does the owner let this member see money? Default false. */
  canSeeMoney?: boolean;
}

export type InviteResult =
  | { ok: true; value: { phoneE164: string; role: MemberRole; canSeeMoney: boolean } }
  | { ok: false; errors: InviteError[] };

/** Checks what the owner typed in «دعوة عضو»: a Libyan mobile number and one of the two roles. */
export function validateInvite(input: InviteInput): InviteResult {
  const errors: InviteError[] = [];
  const phone = normalizeLibyanMobile(input.phone);
  if (!phone.ok) errors.push(phone.error);
  const role = isMemberRole(input.role) ? input.role : null;
  if (role === null) errors.push('role_required');
  if (!phone.ok || role === null) return { ok: false, errors };
  return { ok: true, value: { phoneE164: phone.value, role, canSeeMoney: input.canSeeMoney === true } };
}
