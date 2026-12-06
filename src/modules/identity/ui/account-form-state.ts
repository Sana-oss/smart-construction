import type { CredentialsField } from '../domain/credentials';

/** The state of the two «حسابي» forms after a submit (FR-ID-10). Passwords are never sent back. */
export interface AccountFormState {
  fieldErrors?: Partial<Record<CredentialsField, string>>;
  formError?: string;
  /** Shown after a successful save. */
  saved?: string;
  /** The name as typed (after an error) or as saved, so the form shows it again (React resets a form after its action). */
  fullName?: string;
}
