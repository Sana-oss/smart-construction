import { describe, expect, it } from 'vitest';
import type { KbEntry } from '../domain/phase-guide';
import { getPhaseGuide, type KbStore } from './phase-guide';

const approved: KbEntry = {
  id: 'e1',
  phasePosition: 1,
  kind: 'common_mistakes',
  title: 'عنوان تجريبي',
  content: 'نص تجريبي',
  source: 'مصدر تجريبي',
  status: 'approved',
  reviewedBy: 'م. مراجع',
  reviewedOn: '2026-11-28',
  position: 1,
};

describe('getPhaseGuide', () => {
  it('asks the store for the phase position and returns its guide', async () => {
    const asked: number[] = [];
    const store: KbStore = { listForPhase: async (p) => (asked.push(p), [approved]) };
    const g = await getPhaseGuide(store, 1);
    expect(asked).toEqual([1]);
    expect(g.count).toBe(1);
    expect(g.sections[0].kind).toBe('common_mistakes');
  });

  it('gives an empty guide when the read fails, so the phase page still opens', async () => {
    const store: KbStore = {
      listForPhase: async () => {
        throw new Error('down');
      },
    };
    expect(await getPhaseGuide(store, 1)).toEqual({ sections: [], count: 0 });
  });
});
