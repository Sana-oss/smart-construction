import type { ShareField, ShareScope } from '../domain/share-link';

/** The state of the new-link form after a submit. The Server Action is in src/app/share/actions.ts (it needs the project). */
export interface ShareFormState {
  fieldErrors?: Partial<Record<ShareField, string>>;
  formError?: string;
  /** The link just made: shown ONCE (only its hash is stored). */
  created?: { url: string; expiresAt: string; label: string | null; scope: ShareScope[] };
}
