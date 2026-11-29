// Use cases of the trade packs (3.22 slice 1; FR-TRD-01, FR-TRD-02, FR-TRD-03). The packs come from trade_templates (this module's
// table); the lists' progress comes from quality's public query (L3 may read L2; it never touches the checklists table).

import { gapsBeforeApplying, packState, type PackState, type PlasterGap, type TradeKey, type TradeListState } from '../domain/packs';

export interface PackRecord {
  trade: TradeKey;
  title: string;
  position: number;
  /** The review's common mistakes for this trade. */
  mistakes: string[];
  /** Weak reference to quality's checklist template («before covering»). */
  checklistTemplateId: string | null;
  status: 'unreviewed' | 'approved';
  reviewedBy: string | null;
  reviewedOn: string | null;
  source: string | null;
}

/** A trade list as quality reports it. */
export interface TradeListRecord {
  id: string;
  phaseId: string;
  templateId: string;
  checked: number;
  total: number;
  complete: boolean;
}

export type ApplyFailure = 'not_allowed' | 'unknown' | 'rejected' | 'unavailable';

export interface TradeStore {
  listPacks(): Promise<PackRecord[]>;
  /** apply_trade_pack (0045): the pack's list for the phase (the same one if it exists); gaps are logged when not empty. */
  apply(projectId: string, phaseId: string, trade: TradeKey, gaps: string[]): Promise<{ status: 'done'; checklistId: string } | { status: 'failed'; reason: ApplyFailure }>;
}

/** The lists of the project, tagged with their pack (a list whose template is no pack's is left out). */
export function tradeLists(packs: readonly PackRecord[], lists: readonly TradeListRecord[]): (TradeListState & { id: string })[] {
  const byTemplate = new Map(packs.filter((p) => p.checklistTemplateId).map((p) => [p.checklistTemplateId as string, p.trade]));
  const out: (TradeListState & { id: string })[] = [];
  for (const l of lists) {
    const trade = byTemplate.get(l.templateId);
    if (trade) out.push({ id: l.id, trade, phaseId: l.phaseId, checked: l.checked, total: l.total, complete: l.complete });
  }
  return out;
}

export interface PhasePackView {
  pack: PackRecord;
  state: PackState;
  /** The pack's list in this phase, when applied. */
  checklistId: string | null;
}

/** The five packs in their order, each with its state in this phase (design S29.1). */
export function phasePacks(packs: readonly PackRecord[], lists: readonly TradeListRecord[], phaseId: string): PhasePackView[] {
  const tagged = tradeLists(packs, lists);
  return [...packs]
    .sort((a, b) => a.position - b.position)
    .map((pack) => ({
      pack,
      state: packState(tagged, pack.trade, phaseId),
      checklistId: tagged.find((l) => l.trade === pack.trade && l.phaseId === phaseId)?.id ?? null,
    }));
}

/** What is missing before this pack starts in the project (only plaster has a rule, FR-TRD-03). */
export function gapsFor(trade: TradeKey, packs: readonly PackRecord[], lists: readonly TradeListRecord[]): PlasterGap[] {
  return gapsBeforeApplying(trade, tradeLists(packs, lists));
}

export type ApplyResult =
  | { kind: 'done'; checklistId: string }
  /** Gaps found and not confirmed: nothing was saved; the screen lists them and asks (D2). */
  | { kind: 'needs_confirmation'; gaps: PlasterGap[] }
  | { kind: 'failed'; reason: ApplyFailure };

/**
 * Applies a pack to a phase. With gaps, it saves only when `confirmed`; the gaps are then sent as text (`gapText`, the screen's own
 * words) so the database logs exactly what the owner saw.
 */
export async function applyPack(
  store: TradeStore,
  input: { projectId: string; phaseId: string; trade: TradeKey; confirmed: boolean; lists: readonly TradeListRecord[] },
  gapText: (g: PlasterGap, packs: readonly PackRecord[]) => string,
): Promise<ApplyResult> {
  const packs = await store.listPacks();
  if (!packs.some((p) => p.trade === input.trade)) return { kind: 'failed', reason: 'unknown' };
  const gaps = gapsFor(input.trade, packs, input.lists);
  if (gaps.length > 0 && !input.confirmed) return { kind: 'needs_confirmation', gaps };
  const r = await store.apply(input.projectId, input.phaseId, input.trade, gaps.map((g) => gapText(g, packs)));
  return r.status === 'done' ? { kind: 'done', checklistId: r.checklistId } : { kind: 'failed', reason: r.reason };
}
