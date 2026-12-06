import { describe, expect, it } from 'vitest';
import { gapsBeforeApplying, isTradeKey, packState, plasterGaps, type TradeListState } from './packs';

const list = (over: Partial<TradeListState>): TradeListState => ({ trade: 'plumbing', phaseId: 'p3', checked: 0, total: 7, complete: false, ...over });

describe('isTradeKey', () => {
  it('knows the seven packs (five + two gypsum, D15) and nothing else', () => {
    expect(['plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring', 'gypsum_plaster', 'gypsum_board'].every(isTradeKey)).toBe(true);
    expect(isTradeKey('gypsum')).toBe(false);
    expect(isTradeKey(3)).toBe(false);
  });
});

describe('packState', () => {
  it('says not applied, in progress or complete for this phase only', () => {
    const lists = [list({ checked: 3 }), list({ trade: 'electrical', phaseId: 'p3', checked: 7, complete: true })];
    expect(packState(lists, 'plumbing', 'p3')).toEqual({ kind: 'in_progress', checked: 3, total: 7 });
    expect(packState(lists, 'electrical', 'p3')).toEqual({ kind: 'complete', total: 7 });
    expect(packState(lists, 'plumbing', 'p4')).toEqual({ kind: 'not_applied' });
  });
});

describe('plasterGaps (FR-TRD-03)', () => {
  it('lists both covered packs when neither was applied', () => {
    expect(plasterGaps([])).toEqual([
      { trade: 'plumbing', kind: 'not_created' },
      { trade: 'electrical', kind: 'not_created' },
    ]);
  });

  it('sums the incomplete lists of a pack over the whole project', () => {
    const gaps = plasterGaps([
      list({ phaseId: 'p3', checked: 2 }),
      list({ phaseId: 'p4', checked: 7, complete: true }),
      list({ phaseId: 'p5', checked: 1, total: 7 }),
      list({ trade: 'electrical', checked: 7, complete: true }),
    ]);
    expect(gaps).toEqual([{ trade: 'plumbing', kind: 'incomplete', checked: 3, total: 14 }]);
  });

  it('is empty when plumbing and electrical are complete; other packs do not count', () => {
    expect(
      plasterGaps([list({ checked: 7, complete: true }), list({ trade: 'electrical', checked: 7, complete: true }), list({ trade: 'flooring' })]),
    ).toEqual([]);
  });
});

describe('gapsBeforeApplying', () => {
  it('applies the rule to plaster only', () => {
    expect(gapsBeforeApplying('plaster', [])).toHaveLength(2);
    expect(gapsBeforeApplying('flooring', [])).toEqual([]);
  });
});
