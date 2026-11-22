import { isUuid } from '@/shared-kernel';
import { loginEmailForPhone } from '../domain/login-identifier';
import { isMemberRole, validateInvite, type InviteError, type InviteInput, type MemberRole } from '../domain/member-role';

// Use cases: the members of a project (3.11 «أعضاء المشروع», S03.1/S03.2, FR-ID-03; owner's decision D11). Run on the server as the
// signed-in OWNER, under RLS (only the owner manages members, 0001/0035). The database decides who may do what; this layer validates
// what the owner typed and says what happened.

/** The roles a row can hold: the two the app offers, and the old two of 0001 (shown, never offered). */
export type StoredRole = MemberRole | 'editor' | 'viewer';

export interface MemberRow {
  userId: string;
  /** The name from the member's profile (never an identity number or a phone). */
  fullName: string;
  role: StoredRole;
  canSeeMoney: boolean;
  /** ISO timestamp */
  createdAt: string;
}

export type MemberFailure =
  | 'no_account' // no phone login with this number (or the caller is not the owner: the same answer)
  | 'already_member'
  | 'is_owner'
  | 'too_many'
  | 'not_allowed'
  | 'rejected'
  | 'unavailable';
export type MemberOutcome = { status: 'done' } | { status: 'failed'; reason: MemberFailure };

/** Port. The Supabase adapter is infra/supabase-member-store.ts; tests use a fake. */
export interface MemberStore {
  /** The project's members, oldest first (the owner's view: names only). */
  list(projectId: string): Promise<MemberRow[]>;
  add(projectId: string, loginEmail: string, role: MemberRole, canSeeMoney: boolean): Promise<MemberOutcome>;
  change(projectId: string, userId: string, role: MemberRole, canSeeMoney: boolean): Promise<MemberOutcome>;
  remove(projectId: string, userId: string): Promise<MemberOutcome>;
  /** The signed-in member removes THEIR OWN membership (0036: the policy lets a member delete only their own row). */
  leave(projectId: string, userId: string): Promise<MemberOutcome>;
}

export async function listMembers(store: MemberStore, projectId: string): Promise<MemberRow[]> {
  return store.list(projectId);
}

export type InviteResult =
  | { ok: true }
  | { ok: false; kind: 'invalid'; errors: InviteError[] }
  | { ok: false; kind: 'failed'; reason: MemberFailure };

/** Invite an account by its phone number with a role. Money stays hidden unless the owner says so. */
export async function inviteMember(store: MemberStore, projectId: string, input: InviteInput): Promise<InviteResult> {
  const checked = validateInvite(input);
  if (!checked.ok) return { ok: false, kind: 'invalid', errors: checked.errors };
  const { phoneE164, role, canSeeMoney } = checked.value;
  const outcome = await store.add(projectId, loginEmailForPhone(phoneE164), role, canSeeMoney);
  return outcome.status === 'done' ? { ok: true } : { ok: false, kind: 'failed', reason: outcome.reason };
}

export type ChangeResult = { ok: true } | { ok: false; kind: 'invalid' } | { ok: false; kind: 'failed'; reason: MemberFailure };

/** Change a member's role and whether they see money. */
export async function changeMember(
  store: MemberStore,
  command: { projectId: string; userId: string; role: string; canSeeMoney: boolean },
): Promise<ChangeResult> {
  if (!isUuid(command.userId) || !isMemberRole(command.role)) return { ok: false, kind: 'invalid' };
  const outcome = await store.change(command.projectId, command.userId, command.role, command.canSeeMoney === true);
  return outcome.status === 'done' ? { ok: true } : { ok: false, kind: 'failed', reason: outcome.reason };
}

/** Remove a member: they lose the project at once. */
export async function removeMember(store: MemberStore, command: { projectId: string; userId: string }): Promise<ChangeResult> {
  if (!isUuid(command.userId)) return { ok: false, kind: 'invalid' };
  const outcome = await store.remove(command.projectId, command.userId);
  return outcome.status === 'done' ? { ok: true } : { ok: false, kind: 'failed', reason: outcome.reason };
}

/** A member leaves the project by themselves. The caller is the signed-in member; the database lets them delete only their own row and logs it. */
export async function leaveProject(store: MemberStore, command: { projectId: string; userId: string }): Promise<ChangeResult> {
  if (!isUuid(command.userId) || !isUuid(command.projectId)) return { ok: false, kind: 'invalid' };
  const outcome = await store.leave(command.projectId, command.userId);
  return outcome.status === 'done' ? { ok: true } : { ok: false, kind: 'failed', reason: outcome.reason };
}

