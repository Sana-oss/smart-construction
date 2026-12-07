import type { SupportField } from '../domain/support';

/** The state of the support form after a submit. The Server Action is in src/app/support/actions.ts (it needs the project and the sender). */
export interface SupportFormState {
  fieldErrors?: Partial<Record<SupportField, string>>;
  formError?: string;
  sent?: boolean;
  /** What the user typed, sent back after an error (React resets a form after its action). */
  values?: { kind: string; message: string };
}
