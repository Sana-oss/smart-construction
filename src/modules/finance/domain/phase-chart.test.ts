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
  it('measures every bar against the largest amount of any phase', () => {
    const chart = phaseChart(rows({ [A]: '100000', [B]: '50000', [C]: '20000' }, { [A]: '25000', [B]: '50000' }));
    expect(chart.scale.toFixed(3)).toBe('100000.000');
    expect(chart.bars).toEqual([
      { phaseId: A, allocatedPct: 100, spentPct: 25, over: false },
      { phaseId: B, allocatedPct: 50, spentPct: 50, over: false },
      { phaseId: C, allocatedPct: 20, spentPct: 0, over: false },
    ]);
  });

  it('lets spending over the allocation set the scale, and keeps the plan’s FR-FIN-11 warning', () => {
    const chart = phaseChart(rows({ [A]: '40000', [B]: '20000' }, { [A]: '50000', [B]: '21000' }));
    expect(chart.scale.toFixed(3)).toBe('50000.000');
    expect(chart.bars[0]).toEqual({ phaseId: A, allocatedPct: 80, spentPct: 100, over: true });
    // 21000 is 5% over 20000: within D5, so no warning.
    expect(chart.bars[1]).toEqual({ phaseId: B, allocatedPct: 40, spentPct: 42, over: false });
  });

  it('shows a phase with spending but no allocation, and leaves out a phase with neither', () => {
    const chart = phaseChart(rows({ [A]: '30000' }, { [B]: '10000' }));
    expect(chart.bars.map((b) => b.phaseId)).toEqual([A, B]);
    expect(chart.bars[1]).toEqual({ phaseId: B, allocatedPct: null, spentPct: 33.3, over: false });
  });

  it('draws nothing when no phase has an allocation or spending', () => {
    const chart = phaseChart(rows({}, {}));
    expect(chart.bars).toEqual([]);
    expect(chart.scale.isZero()).toBe(true);
  });

  it('draws nothing when the only allocations are zero and nothing is spent', () => {
    expect(phaseChart(rows({ [A]: '0' }, {})).bars).toEqual([]);
  });
});
