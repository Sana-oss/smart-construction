// The state the apply action returns to ApplyPackForm. In its own file (not the client component) so the server can import it too.
export interface ApplyPackState {
  /** Plaster gaps in the screen's words, when the owner must confirm first (FR-TRD-03). */
  gaps: string[] | null;
  /** May this user confirm them (the owner, the old editor: those who may write the project)? */
  canConfirm: boolean;
  error: string | null;
}
export const APPLY_INITIAL: ApplyPackState = { gaps: null, canConfirm: false, error: null };
