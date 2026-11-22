import type { InviteError } from '../domain/member-role';

/** The state of the invitation and edit forms after a submit. The Server Actions are in src/app/members/actions.ts (they need the project). */
export interface MemberFormState {
  fieldErrors?: Partial<Record<'phone' | 'role', string>>;
  formError?: string;
  /** What the owner typed, sent back after an error (React resets a form after its action). */
  values?: { phone?: string; role?: string; canSeeMoney?: boolean };
  errorCodes?: InviteError[];
}
