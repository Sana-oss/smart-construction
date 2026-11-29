import { describe, expect, it } from 'vitest';
import { applyPack, phasePacks, type PackRecord, type TradeListRecord, type TradeStore } from './packs';

const pack = (trade: PackRecord['trade'], position: number): PackRecord => ({
  trade,
  title: trade,
  position,
  mistakes: ['خطأ تجريبي'],
  checklistTemplateId: `tpl-${trade}`,
  status: 'unreviewed',
  reviewedBy: null,
  reviewedOn: null,
  source: 'مصدر تجريبي',
});
const PACKS = [pack('flooring', 5), pack('plumbing', 1), pack('electrical', 2), pack('waterproofing', 3), pack('plaster', 4)];
const list = (over: Partial<TradeListRecord>): TradeListRecord => ({ id: 'l1', phaseId: 'p3', templateId: 'tpl-plumbing', checked: 0, total: 7, complete: false, ...over });

function store(applied: { gaps: string[] }[] = []): TradeStore {
  return {
    listPacks: async () => PACKS,
    apply: async (_p, _ph, _t, gaps) => {
      applied.push({ gaps });
      return { status: 'done', checklistId: 'new-list' };
    },
  };
}
const text = (g: { trade: string; kind: string }) => `${g.trade}:${g.kind}`;

describe('phasePacks', () => {
  it('orders the packs and gives each its state and list in this phase', () => {
    const v = phasePacks(PACKS, [list({ checked: 2 }), list({ id: 'l2', phaseId: 'p4', templateId: 'tpl-flooring' })], 'p3');
    expect(v.map((x) => x.pack.trade)).toEqual(['plumbing', 'electrical', 'waterproofing', 'plaster', 'flooring']);
    expect(v[0]).toMatchObject({ state: { kind: 'in_progress', checked: 2, total: 7 }, checklistId: 'l1' });
    expect(v[4]).toMatchObject({ state: { kind: 'not_applied' }, checklistId: null });
  });

  it('ignores a list whose template belongs to no pack', () => {
    expect(phasePacks(PACKS, [list({ templateId: 'pre-pour' })], 'p3')[0].state).toEqual({ kind: 'not_applied' });
  });
});

describe('applyPack', () => {
  const base = { projectId: 'pr', phaseId: 'p4', confirmed: false, lists: [] as TradeListRecord[] };

  it('applies a pack with no rule at once, with no gaps', async () => {
    const applied: { gaps: string[] }[] = [];
    expect(await applyPack(store(applied), { ...base, trade: 'flooring' }, text)).toEqual({ kind: 'done', checklistId: 'new-list' });
    expect(applied).toEqual([{ gaps: [] }]);
  });

  it('asks first before plaster over missing checks, and saves nothing', async () => {
    const applied: { gaps: string[] }[] = [];
    const r = await applyPack(store(applied), { ...base, trade: 'plaster' }, text);
    expect(r).toEqual({ kind: 'needs_confirmation', gaps: [{ trade: 'plumbing', kind: 'not_created' }, { trade: 'electrical', kind: 'not_created' }] });
    expect(applied).toEqual([]);
  });

  it('once confirmed, sends the gaps as the screen words them, for the log', async () => {
    const applied: { gaps: string[] }[] = [];
    await applyPack(store(applied), { ...base, trade: 'plaster', confirmed: true, lists: [list({ checked: 3 })] }, text);
    expect(applied).toEqual([{ gaps: ['plumbing:incomplete', 'electrical:not_created'] }]);
  });

  it('applies plaster with no question when plumbing and electrical are complete', async () => {
    const lists = [list({ checked: 7, complete: true }), list({ id: 'l2', templateId: 'tpl-electrical', checked: 7, complete: true })];
    expect((await applyPack(store(), { ...base, trade: 'plaster', lists }, text)).kind).toBe('done');
  });
});
