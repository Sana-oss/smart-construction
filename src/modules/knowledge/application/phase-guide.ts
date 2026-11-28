// Use case: the guide of one phase (3.6 slice 1; FR-KNW-02). The store reads kb_entries with the signed-in user's session
// (RLS: approved entries only, migration 0042); the domain keeps only what may be shown and orders it.

import { phaseGuide, type KbEntry, type PhaseGuide } from '../domain/phase-guide';

export interface KbStore {
  /** The entries the user may read that explain the phase at this template position. */
  listForPhase(phasePosition: number): Promise<KbEntry[]>;
}

/** A failed read gives an empty guide: the phase page still works, and says there is no approved information yet. */
export async function getPhaseGuide(store: KbStore, phasePosition: number): Promise<PhaseGuide> {
  try {
    return phaseGuide(await store.listForPhase(phasePosition), phasePosition);
  } catch {
    return { sections: [], count: 0 };
  }
}
