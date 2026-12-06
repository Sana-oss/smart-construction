// The assistant's references from other modules (owner's decision D16 of 6 Dec 2026, change register: «أريده أن يكون على دراية بكل
// شيء»). Pure. Composed here, in the app, because the knowledge module (L2) may not read quality (L2) or trades (L3) (rule R2).
//
// Every checklist template (pre-pour, readiness, stop plan, handover, trade lists) and every trade pack's common mistakes become one
// knowledge entry each, ALWAYS as a draft: the assistant marks them «غير مراجَعة من مهندس» and shows their source. A template or pack
// without a source, or with no text, is left out (it cannot be shown with its source). Text only: no project data, no names.

import type { KbEntry } from '@/modules/knowledge';

export interface TemplateRef {
  id: string;
  title: string;
  itemTexts: string[];
  source: string | null;
}

export interface PackRef {
  trade: string;
  title: string;
  mistakes: string[];
  source: string | null;
}

const hasText = (s: string | null): s is string => s !== null && s.trim() !== '';

const draft = (id: string, title: string, lines: string[], source: string, position: number): KbEntry => ({
  id,
  phasePosition: null,
  kind: 'what_to_check',
  title,
  content: lines.join('؛ '),
  source: source.trim(),
  status: 'draft',
  reviewedBy: null,
  reviewedOn: null,
  position,
});

export function assistantReferences(templates: readonly TemplateRef[], packs: readonly PackRef[]): KbEntry[] {
  const out: KbEntry[] = [];
  for (const t of templates) {
    const lines = t.itemTexts.filter(hasText);
    if (lines.length > 0 && hasText(t.source)) out.push(draft(t.id, `قائمة «${t.title}»`, lines, t.source, out.length));
  }
  for (const p of packs) {
    const lines = p.mistakes.filter(hasText);
    if (lines.length > 0 && hasText(p.source)) {
      out.push({ ...draft(`pack:${p.trade}`, `أخطاء شائعة في «${p.title}»`, lines, p.source, out.length), kind: 'common_mistakes' });
    }
  }
  return out;
}
