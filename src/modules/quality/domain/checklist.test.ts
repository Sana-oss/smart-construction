import { describe, expect, it } from 'vitest';
import {
  checklistBar,
  checklistProgress,
  checkPhotoStoragePath,
  isCheckPhotoPathOf,
  photoRequirement,
  planProtectionCost,
  readinessGaps,
  validateCheck,
  validateNewChecklist, handoverGap } from './checklist';

const PHASE = '7f1c0d2e-5b8a-4c3d-9e6f-1a2b3c4d5e6f';
const TEMPLATE = '3c2b1a09-8f7e-4d6c-9b5a-0f1e2d3c4b5a';
const known = { phase: (id: string) => id === PHASE, template: (id: string) => id === TEMPLATE };

describe('validateNewChecklist (FR-QLT-02)', () => {
  it('accepts a named checklist for a phase of the project, from a known template', () => {
    const r = validateNewChecklist({ title: ' صب  سقف الدور الأرضي ', phaseId: PHASE.toUpperCase(), templateId: TEMPLATE }, known);
    expect(r).toEqual({ ok: true, value: { title: 'صب سقف الدور الأرضي', phaseId: PHASE, templateId: TEMPLATE } });
  });

  it('reports every wrong field', () => {
    const r = validateNewChecklist({ title: 'x', phaseId: 'abc', templateId: '' }, known);
    expect(r.ok ? [] : r.errors).toEqual([
      { field: 'title', code: 'too_short' },
      { field: 'phaseId', code: 'invalid_reference' },
      { field: 'templateId', code: 'required' },
    ]);
  });
});

describe('validateCheck (FR-QLT-01, design S26.2)', () => {
  it('accepts a problem with its note, who fixes it and when it is checked again', () => {
    const r = validateCheck({ result: 'issue', note: ' تباعد  الكانات ', responsible: 'مقاول الهيكل', recheckOn: '2026-11-25' });
    expect(r).toEqual({ ok: true, value: { result: 'issue', note: 'تباعد الكانات', responsible: 'مقاول الهيكل', recheckOn: '2026-11-25', costLyd: null } });
  });

  it('a sound or not-applicable item needs nothing more', () => {
    expect(validateCheck({ result: 'ok' })).toEqual({ ok: true, value: { result: 'ok', note: null, responsible: null, recheckOn: null, costLyd: null } });
    expect(validateCheck({ result: 'na' }).ok).toBe(true);
  });

  it('refuses a missing or unknown result and bad fields', () => {
    const empty = validateCheck({});
    expect(empty.ok ? [] : empty.errors).toEqual([{ field: 'result', code: 'required' }]);
    const r = validateCheck({ result: 'approved', note: 'ن'.repeat(201), responsible: 'م'.repeat(81), recheckOn: '25/11/2026' });
    expect(r.ok ? [] : r.errors).toEqual([
      { field: 'result', code: 'unknown_choice' },
      { field: 'note', code: 'too_long' },
      { field: 'responsible', code: 'too_long' },
      { field: 'recheckOn', code: 'invalid_date' },
    ]);
  });
});

describe('checklistProgress (design S26.1: «8 من 12 بندًا»)', () => {
  it('counts checked, problems and unchecked', () => {
    const p = checklistProgress([{ result: 'ok' }, { result: 'issue' }, { result: null }, { result: 'na' }]);
    expect(p).toEqual({ total: 4, checked: 3, issues: 1, unchecked: 1, complete: false });
  });

  it('is complete when every item has a result, problems included (D2: warn, never block)', () => {
    expect(checklistProgress([{ result: 'ok' }, { result: 'issue' }]).complete).toBe(true);
  });

  it('an empty list is not complete', () => {
    expect(checklistProgress([]).complete).toBe(false);
  });
});

describe('the item photo (FR-QLT-01, slice 2)', () => {
  const PROJECT = '0b9d3c1a-2e4f-4a6b-8c7d-9e0f1a2b3c4d';
  const PHOTO = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

  it("stores the photo in the project's checklists folder, and recognises only that", () => {
    const path = checkPhotoStoragePath(PROJECT, PHOTO);
    expect(path).toBe(`${PROJECT}/checklists/${PHOTO}.jpg`);
    expect(isCheckPhotoPathOf(PROJECT, path)).toBe(true);
    expect(isCheckPhotoPathOf(PHOTO, path)).toBe(false); // another project's folder
    expect(isCheckPhotoPathOf(PROJECT, `${PROJECT}/receipts/${PHOTO}.jpg`)).toBe(false);
    expect(isCheckPhotoPathOf(PROJECT, `${PROJECT}/checklists/../x.jpg`)).toBe(false);
    expect(() => checkPhotoStoragePath('x', PHOTO)).toThrow();
  });

  it('an item that requires a photo is not «سليم» without one; a problem or «لا ينطبق» is recorded as it is', () => {
    expect(photoRequirement('ok', true, false)).toBe('photo_required');
    expect(photoRequirement('ok', true, true)).toBeNull();
    expect(photoRequirement('ok', false, false)).toBeNull();
    expect(photoRequirement('issue', true, false)).toBeNull();
    expect(photoRequirement('na', true, false)).toBeNull();
  });
});

describe('readinessGaps (FR-PRJ-05)', () => {
  it('lists missing and unreviewed items in order; «متوفر» and «لا ينطبق» are not gaps', () => {
    expect(
      readinessGaps([
        { text: 'ترخيص البناء', result: 'issue', position: 3 },
        { text: 'فحص التربة', result: null, position: 1 },
        { text: 'مخططات معتمدة', result: 'ok', position: 2 },
        { text: 'عقد مقاول', result: 'na', position: 5 },
      ]),
    ).toEqual([
      { text: 'فحص التربة', state: 'unchecked' },
      { text: 'ترخيص البناء', state: 'missing' },
    ]);
  });
});

describe('the stop plan (3.14, FR-DEC-04)', () => {
  it('takes the owner cost estimate: 0 is fine, a negative or a word is not', () => {
    const ok = validateCheck({ result: 'ok', cost: '١٬٢٠٠' });
    expect(ok.ok && ok.value.costLyd!.toFixed(3)).toBe('1200.000');
    expect(validateCheck({ result: 'ok', cost: '0' }).ok).toBe(true);
    const bad = validateCheck({ result: 'ok', cost: '-5' });
    expect(bad.ok ? [] : bad.errors).toEqual([{ field: 'cost', code: 'invalid_number' }]);
  });

  it('sums the costed protection measures, without those marked «لا ينطبق»; nothing typed = no figure', () => {
    expect(
      planProtectionCost([
        { takesCost: true, costLyd: '1200.000', result: 'ok' },
        { takesCost: true, costLyd: '800.500', result: null },
        { takesCost: true, costLyd: '5000.000', result: 'na' },
        { takesCost: false, costLyd: null, result: 'ok' },
        { takesCost: true, costLyd: null, result: 'issue' },
      ])!.toFixed(3),
    ).toBe('2000.500');
    expect(planProtectionCost([{ takesCost: true, costLyd: null, result: null }])).toBeNull();
  });
});

describe('handoverGap (3.23, FR-PRJ-06)', () => {
  it('not created, incomplete with «x من y», or nothing missing', () => {
    expect(handoverGap(null)).toEqual({ kind: 'not_created' });
    expect(handoverGap({ checked: 2, total: 5, complete: false })).toEqual({ kind: 'incomplete', checked: 2, total: 5 });
    expect(handoverGap({ checked: 5, total: 5, complete: true })).toBeNull();
  });
});

describe('checklistBar (the bar under each checklist; decision of 8 Dec 2026)', () => {
  it('splits checked without a problem, with a problem, and not checked', () => {
    // 6 ok, 2 issues, 4 unchecked of 12
    expect(checklistBar({ total: 12, checked: 8, issues: 2 })).toEqual({ okPct: 50, issuePct: 16.7 });
  });

  it('all checked with problems: full, part striped; all sound: full solid', () => {
    expect(checklistBar({ total: 10, checked: 10, issues: 3 })).toEqual({ okPct: 70, issuePct: 30 });
    expect(checklistBar({ total: 12, checked: 12, issues: 0 })).toEqual({ okPct: 100, issuePct: 0 });
  });

  it('nothing checked, or an empty list: an empty bar', () => {
    expect(checklistBar({ total: 10, checked: 0, issues: 0 })).toEqual({ okPct: 0, issuePct: 0 });
    expect(checklistBar({ total: 0, checked: 0, issues: 0 })).toEqual({ okPct: 0, issuePct: 0 });
  });

  it('agrees with checklistProgress («لا تنطبق» counts as checked without a problem)', () => {
    const p = checklistProgress([{ result: 'ok' }, { result: 'issue' }, { result: null }, { result: 'na' }]);
    expect(checklistBar(p)).toEqual({ okPct: 50, issuePct: 25 });
  });
});
