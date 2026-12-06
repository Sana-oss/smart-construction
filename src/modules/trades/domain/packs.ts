// Trade packs «حزم التشطيب» (3.22 slice 1; FR-TRD-01, FR-TRD-03; owner's decisions of 29 Nov 2026). Pure: no database, no React.
//
// A pack is applied to a phase as an inspection list «before covering» on the quality engine. The trades module never touches the
// checklists table: it reads each pack's list state through quality's public queries and decides two things here:
//  - the state of a pack in a phase (not applied / in progress / complete);
//  - the plaster rule (FR-TRD-03): plaster covers the pipes and cables, so starting it while the plumbing or electrical check is
//    missing or incomplete anywhere in the project is a GAP. The owner sees the gaps and may confirm; the confirmation is logged
//    (decision D2: warn, confirm, log, never block).

// Since 6 Dec 2026 (D15, migration 0056) also the two gypsum trades: «الجبس العربي» (ceilings, cornices) and «الجبسن بورد» (boards).
export type TradeKey = 'plumbing' | 'electrical' | 'waterproofing' | 'plaster' | 'flooring' | 'gypsum_plaster' | 'gypsum_board';

export const TRADE_KEYS: readonly TradeKey[] = ['plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring', 'gypsum_plaster', 'gypsum_board'];

/** The packs whose work the plaster covers (FR-TRD-03). */
export const COVERED_BY_PLASTER: readonly TradeKey[] = ['plumbing', 'electrical'];

export const isTradeKey = (v: unknown): v is TradeKey => typeof v === 'string' && (TRADE_KEYS as readonly string[]).includes(v);

/** One applied pack's inspection list, as quality counts it. */
export interface TradeListState {
  trade: TradeKey;
  phaseId: string;
  checked: number;
  total: number;
  complete: boolean;
}

export type PackState = { kind: 'not_applied' } | { kind: 'in_progress'; checked: number; total: number } | { kind: 'complete'; total: number };

/** The state of one pack in one phase. */
export function packState(lists: readonly TradeListState[], trade: TradeKey, phaseId: string): PackState {
  const list = lists.find((l) => l.trade === trade && l.phaseId === phaseId);
  if (!list) return { kind: 'not_applied' };
  return list.complete ? { kind: 'complete', total: list.total } : { kind: 'in_progress', checked: list.checked, total: list.total };
}

export type PlasterGap = { trade: TradeKey; kind: 'not_created' } | { trade: TradeKey; kind: 'incomplete'; checked: number; total: number };

/**
 * What is missing before plaster starts, over the WHOLE project (pipes of one phase may be plastered in another). A covered pack with
 * no list is «not created»; one with any incomplete list is «incomplete», its counts summed over its incomplete lists. Empty = none.
 */
export function plasterGaps(lists: readonly TradeListState[]): PlasterGap[] {
  const gaps: PlasterGap[] = [];
  for (const trade of COVERED_BY_PLASTER) {
    const ofTrade = lists.filter((l) => l.trade === trade);
    if (ofTrade.length === 0) {
      gaps.push({ trade, kind: 'not_created' });
      continue;
    }
    const open = ofTrade.filter((l) => !l.complete);
    if (open.length > 0) {
      gaps.push({
        trade,
        kind: 'incomplete',
        checked: open.reduce((s, l) => s + l.checked, 0),
        total: open.reduce((s, l) => s + l.total, 0),
      });
    }
  }
  return gaps;
}

/** Only the plaster pack has a sequencing rule (FR-TRD-03). */
export const gapsBeforeApplying = (trade: TradeKey, lists: readonly TradeListState[]): PlasterGap[] =>
  trade === 'plaster' ? plasterGaps(lists) : [];
