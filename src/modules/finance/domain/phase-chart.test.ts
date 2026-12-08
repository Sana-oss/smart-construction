import { describe, expect, it } from 'vitest';
import { money } from '@/shared-kernel';
import { budgetPlan } from './allocation';
import { phaseChart } from './phase-chart';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

/** The plan's rows for three phases, built the same way the budget screen builds them. */
function rows(alloc: Record<string, string | null>, spent: Record<string, string>) {
  const ids = [A, B, C];
  return budgetPlan({
    phases: ids.map((id) => ({ id })),
    allocations: new Map(ids.map((id) => [id, alloc[id] == null ? null : money(alloc[id]!)])),
    spentByPhase: new Map(Object.entries(spent)),
    total: '300000',
    contingency: '30000',
  }).rows;
}

describe('phaseChart (S15.2, the allocated against spent chart)', () => {
  it('fills each bar with the share of its own allocation spent', () => {
    const chart = phaseChart(rows({ [A]: '60000', [B]: '50000', [C]: '20000' }, { [A]: '58000', [B]: '12000' }));
    expect(chart.bars).toEqual([
      { phaseId: A, fillPct: 96.7, over: false },
      { phaseId: B, fillPct: 24, over: false },
      { phaseId: C, fillPct: 0, over: false },
    ]);
  });

  it('stops the fill at a full bar and keeps the plan’s FR-FIN-11 warning', () => {
    const chart = phaseChart(rows({ [A]: '140000', [B]: '20000' }, { [A]: '161000', [B]: '21000' }));
    expect(chart.bars[0]).toEqual({ phaseId: A, fillPct: 100, over: true });
    // 21000 is 5% over 20000: a full bar, but within D5, so no warning.
    expect(chart.bars[1]).toEqual({ phaseId: B, fillPct: 100, over: false });
  });

  it('shows a phase with spending but no allocation without a fill, and leaves out a phase with neither', () => {
    const chart = phaseChart(rows({ [A]: '30000' }, { [B]: '10000' }));
    expect(chart.bars).toEqual([
      { phaseId: A, fillPct: 0, over: false },
      { phaseId: B, fillPct: null, over: false },
    ]);
  });

  it('treats a zero allocation as none', () => {
    expect(phaseChart(rows({ [A]: '0' }, {})).bars).toEqual([]);
    expect(phaseChart(rows({ [A]: '0' }, { [A]: '500' })).bars).toEqual([{ phaseId: A, fillPct: null, over: false }]);
  });

  it('draws nothing when no phase has an allocation or spending', () => {
    expect(phaseChart(rows({}, {})).bars).toEqual([]);
  });
});
