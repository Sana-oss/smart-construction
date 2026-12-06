import { describe, expect, it } from 'vitest';
import { assistantReferences } from './references';

// Placeholders only: no engineering content (CLAUDE.md).
describe('assistantReferences', () => {
  it('turns each template and each pack\'s mistakes into one draft entry with its source', () => {
    const r = assistantReferences(
      [{ id: 't1', title: 'قائمة تجريبية', itemTexts: ['بند أ', ' ', 'بند ب'], source: 'مصدر أ' }],
      [{ trade: 'plumbing', title: 'حزمة تجريبية', mistakes: ['خطأ أ', 'خطأ ب'], source: 'مصدر ب' }],
    );
    expect(r).toEqual([
      expect.objectContaining({ id: 't1', title: 'قائمة «قائمة تجريبية»', content: 'بند أ؛ بند ب', source: 'مصدر أ', status: 'draft', reviewedBy: null }),
      expect.objectContaining({ id: 'pack:plumbing', kind: 'common_mistakes', content: 'خطأ أ؛ خطأ ب', source: 'مصدر ب', status: 'draft' }),
    ]);
  });

  it('leaves out what has no source or no text', () => {
    expect(
      assistantReferences(
        [
          { id: 't1', title: 'أ', itemTexts: ['بند'], source: null },
          { id: 't2', title: 'ب', itemTexts: [], source: 'مصدر' },
        ],
        [{ trade: 'x', title: 'ج', mistakes: ['خطأ'], source: '  ' }],
      ),
    ).toEqual([]);
  });
});
