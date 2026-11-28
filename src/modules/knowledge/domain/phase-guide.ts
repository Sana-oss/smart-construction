// The phase guide «دليل المرحلة» (3.6 slice 1; FR-KNW-01, FR-KNW-02; docs/ai_scope.md §2, §6; owner's decision of 28 Nov 2026).
// Inside each phase's page: what to check, common mistakes, questions to ask the contractor. Pure: no database, no React.
//
// Rules:
//  - Only APPROVED entries are shown, and only when they carry who reviewed them, when, and their source (ai_scope §6.2:
//    every technical piece of information is attributed). The database already lets users read approved entries only
//    (migration 0042); this check is the second lock, so a draft can never reach the screen by a mistake in a query.
//  - An entry belongs to a phase through the phase's position in the phase template (phases are created from
//    phase_templates by position: 0006/0034). An entry with no position is not shown on any phase page.
//  - Nothing here writes engineering content: the entries are data, typed and approved by a named engineer (CLAUDE.md).

export type KbKind = 'what_to_check' | 'common_mistakes' | 'ask_contractor';

/** The order of the three parts on the screen (FR-KNW-02). */
export const KB_KINDS: readonly KbKind[] = ['what_to_check', 'common_mistakes', 'ask_contractor'];

export interface KbEntry {
  id: string;
  /** The phase template position it explains; null = not tied to a phase. */
  phasePosition: number | null;
  kind: KbKind;
  title: string;
  content: string;
  /** Where the information comes from (a code, a book, the engineer's own practice). */
  source: string | null;
  status: 'draft' | 'approved';
  reviewedBy: string | null;
  /** yyyy-mm-dd */
  reviewedOn: string | null;
  /** Order inside its part. */
  position: number;
}

export interface Citation {
  reviewedBy: string;
  reviewedOn: string;
  source: string;
}

export interface GuideItem {
  id: string;
  title: string;
  content: string;
  citation: Citation;
}

export interface GuideSection {
  kind: KbKind;
  items: GuideItem[];
}

export interface PhaseGuide {
  /** Only the parts that have at least one entry, in KB_KINDS order. */
  sections: GuideSection[];
  count: number;
}

const filled = (v: string | null): v is string => v !== null && v.trim() !== '';

/** The citation of an entry that may be shown, or null when it may not (a draft, or an approval with a missing part). */
export function citationOf(e: KbEntry): Citation | null {
  if (e.status !== 'approved' || !filled(e.reviewedBy) || !filled(e.reviewedOn) || !filled(e.source)) return null;
  return { reviewedBy: e.reviewedBy.trim(), reviewedOn: e.reviewedOn, source: e.source.trim() };
}

/** The guide of the phase at `phasePosition`: its approved, cited entries grouped by part, each part by position then title. */
export function phaseGuide(entries: readonly KbEntry[], phasePosition: number): PhaseGuide {
  const sections: GuideSection[] = [];
  let count = 0;
  for (const kind of KB_KINDS) {
    const items: GuideItem[] = [];
    const ofKind = entries
      .filter((e) => e.kind === kind && e.phasePosition === phasePosition)
      .sort((a, b) => a.position - b.position || a.title.localeCompare(b.title, 'ar'));
    for (const e of ofKind) {
      const citation = citationOf(e);
      if (citation) items.push({ id: e.id, title: e.title, content: e.content, citation });
    }
    if (items.length > 0) {
      sections.push({ kind, items });
      count += items.length;
    }
  }
  return { sections, count };
}
