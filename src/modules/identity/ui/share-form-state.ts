import type { ShareField, SharePeriod, ShareScope } from '../domain/share-link';

/** The state of the new-link form after a submit. The Server Action is in src/app/share/actions.ts (it needs the project). */
export interface ShareFormState {
  fieldErrors?: Partial<Record<ShareField, string>>;
  formError?: string;
  /** What the owner chose, sent back after a refusal: React resets a form after its action, and the answers must stay (S05). */
  values?: { label: string; scope: string[]; days: string; period: string; moneyConfirmed: boolean };
  /** The link just made: shown ONCE (only its hash is stored). */
  created?: { url: string; expiresAt: string; label: string | null; scope: ShareScope[]; period: SharePeriod | null };
}
