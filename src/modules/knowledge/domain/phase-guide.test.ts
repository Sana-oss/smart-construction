import { describe, expect, it } from 'vitest';
import { citationOf, phaseGuide, type KbEntry } from './phase-guide';

// Test entries are placeholders, not engineering content (CLAUDE.md: never invent engineering claims).
const entry = (over: Partial<KbEntry> = {}): KbEntry => ({
  id: 'e1',
  phasePosition: 2,
  kind: 'what_to_check',
  title: 'عنوان تجريبي',
  content: 'نص تجريبي',
  source: 'مصدر تجريبي',
  status: 'approved',
  reviewedBy: 'م. مراجع',
  reviewedOn: '2026-11-28',
  position: 1,
  ...over,
});

describe('citationOf', () => {
  it('gives who reviewed, when and the source of an approved entry', () => {
    expect(citationOf(entry())).toEqual({ reviewedBy: 'م. مراجع', reviewedOn: '2026-11-28', source: 'مصدر تجريبي' });
  });

  it('refuses a draft, even one that carries a reviewer', () => {
    expect(citationOf(entry({ status: 'draft' }))).toBeNull();
  });

  it.each([
    ['reviewer', { reviewedBy: null }],
    ['blank reviewer', { reviewedBy: '  ' }],
    ['date', { reviewedOn: null }],
    ['source', { source: null }],
    ['blank source', { source: ' ' }],
  ])('refuses an approved entry without its %s', (_, over) => {
    expect(citationOf(entry(over as Partial<KbEntry>))).toBeNull();
  });
});

describe('phaseGuide', () => {
  it('is empty when the phase has no approved entry', () => {
    expect(phaseGuide([entry({ status: 'draft' }), entry({ id: 'e2', phasePosition: 3 })], 2)).toEqual({ sections: [], count: 0 });
  });

  it('shows only the entries of this phase position, never one tied to no phase', () => {
    const g = phaseGuide([entry({ id: 'a' }), entry({ id: 'b', phasePosition: 1 }), entry({ id: 'c', phasePosition: null })], 2);
    expect(g.sections.flatMap((s) => s.items.map((i) => i.id))).toEqual(['a']);
    expect(g.count).toBe(1);
  });

  it('groups by part in the fixed order and leaves out empty parts', () => {
    const g = phaseGuide(
      [entry({ id: 'q', kind: 'ask_contractor' }), entry({ id: 'c', kind: 'what_to_check' })],
      2,
    );
    expect(g.sections.map((s) => s.kind)).toEqual(['what_to_check', 'ask_contractor']);
  });

  it('orders a part by position, then by title', () => {
    const g = phaseGuide(
      [entry({ id: 'x', position: 2, title: 'أ' }), entry({ id: 'y', position: 1, title: 'ب' }), entry({ id: 'z', position: 1, title: 'أ' })],
      2,
    );
    expect(g.sections[0].items.map((i) => i.id)).toEqual(['z', 'y', 'x']);
  });

  it('drops a draft beside approved entries and counts only what is shown', () => {
    const g = phaseGuide([entry({ id: 'ok' }), entry({ id: 'draft', status: 'draft', position: 0 })], 2);
    expect(g.sections[0].items.map((i) => i.id)).toEqual(['ok']);
    expect(g.count).toBe(1);
  });
});
