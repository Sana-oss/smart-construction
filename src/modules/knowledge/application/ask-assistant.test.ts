import { describe, expect, it } from 'vitest';
import type { FactLine } from '../domain/assistant';
import { ENGINEER_LINE_AR, NO_DATA_AR, OUT_OF_SCOPE_AR, UNREVIEWED_LINE_AR } from '../domain/assistant';
import type { GuideScreen } from '../domain/app-guide';
import type { KbEntry } from '../domain/phase-guide';
import { askAssistant, type AssistantDeps, type AssistantLogRow, type ModelResult } from './ask-assistant';

const facts: FactLine[] = [{ label: 'المصروف الكلي', value: '125,000.000 د.ل' }];
const entry: KbEntry = {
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
};

/** A fake chain: tries the given answers in order, keeping the first one `accept` takes (like runChain). */
function deps(answers: ModelResult[], over: Partial<AssistantDeps> = {}) {
  const logs: AssistantLogRow[] = [];
  const d: AssistantDeps = {
    listEntries: async () => [entry],
    ask: async (_prompt, accept) => {
      let last: ModelResult = { ok: false, reason: 'not_configured' };
      for (const a of answers) {
        if (a.ok && accept(a.text)) return a;
        last = a.ok ? { ok: false, reason: 'unavailable' } : a;
      }
      return last;
    },
    log: async (row) => {
      logs.push(row);
    },
    ...over,
  };
  return { d, logs };
}
const input = { projectId: 'p1', question: ' كم صرفنا؟ ', facts };

describe('askAssistant', () => {
  it('refuses a too short question without asking a model or logging', async () => {
    const { d, logs } = deps([]);
    expect(await askAssistant(d, { ...input, question: '؟' })).toEqual({ kind: 'invalid', error: 'too_short' });
    expect(logs).toEqual([]);
  });

  it('answers, and logs the question, the answer, the cited entries and who answered', async () => {
    const { d, logs } = deps([{ ok: true, text: 'المصروف 125,000 د.ل [K1].', provider: 2, model: 'm' }]);
    const r = await askAssistant(d, input);
    // It cites an approved entry, so the domain ends it with the engineer line.
    expect(r).toMatchObject({ kind: 'answered', question: 'كم صرفنا؟', answer: `المصروف 125,000 د.ل. ${ENGINEER_LINE_AR}` });
    expect(logs).toEqual([
      { projectId: 'p1', question: 'كم صرفنا؟', answer: `المصروف 125,000 د.ل. ${ENGINEER_LINE_AR}`, kbEntryIds: ['e1'], provider: 2, model: 'm', outcome: 'answered' },
    ]);
  });

  it('skips a model that invents a number and takes the next one', async () => {
    const { d, logs } = deps([
      { ok: true, text: 'المتبقي 325,000 د.ل.', provider: 1, model: 'a' },
      { ok: true, text: 'المصروف 125,000 د.ل.', provider: 2, model: 'b' },
    ]);
    expect(await askAssistant(d, input)).toMatchObject({ kind: 'answered', answer: 'المصروف 125,000 د.ل.' });
    expect(logs[0]).toMatchObject({ provider: 2, model: 'b' });
  });

  it('shows the facts plainly when no model gives a usable answer, and logs it as unavailable', async () => {
    const { d, logs } = deps([{ ok: true, text: 'رقم مخترع 99.', provider: 1, model: 'a' }]);
    expect(await askAssistant(d, input)).toEqual({ kind: 'unavailable', question: 'كم صرفنا؟', reason: 'unavailable', facts });
    expect(logs[0]).toMatchObject({ answer: null, provider: null, outcome: 'unavailable' });
  });

  it('says «limited» when the user reached the hourly limit', async () => {
    const { d, logs } = deps([{ ok: false, reason: 'quota' }]);
    expect(await askAssistant(d, input)).toMatchObject({ kind: 'unavailable', reason: 'limited' });
    expect(logs[0].outcome).toBe('limited');
  });

  it('logs the fixed «no data» and «out of scope» answers by their own outcome', async () => {
    const a = deps([{ ok: true, text: NO_DATA_AR }]);
    await askAssistant(a.d, input);
    expect(a.logs[0].outcome).toBe('no_approved_info');
    const b = deps([{ ok: true, text: OUT_OF_SCOPE_AR }]);
    await askAssistant(b.d, input);
    expect(b.logs[0].outcome).toBe('refused');
  });

  it('still answers from the facts when the entries cannot be read, and when the log fails', async () => {
    const { d } = deps([{ ok: true, text: 'المصروف 125,000 د.ل.' }], {
      listEntries: async () => {
        throw new Error('down');
      },
      log: async () => {
        throw new Error('down');
      },
    });
    expect(await askAssistant(d, input)).toMatchObject({ kind: 'answered' });
  });
  it('uses a reference the app gave (a trade pack, D16), marks it unreviewed, and logs only kb_entries ids', async () => {
    const pack: KbEntry = { ...entry, id: 'pack-1', title: 'حزمة تجريبية', status: 'draft', reviewedBy: null, reviewedOn: null };
    const { d, logs } = deps([{ ok: true, text: 'افحص هذا [K1] وهذا [K2].', provider: 1, model: 'm' }]);
    const r = await askAssistant(d, { ...input, references: [pack] });
    expect(r).toMatchObject({ kind: 'answered', answer: `افحص هذا وهذا. ${UNREVIEWED_LINE_AR} ${ENGINEER_LINE_AR}` });
    expect(r.kind === 'answered' && r.cited.map((c) => [c.entryId, c.citation.reviewed])).toEqual([
      ['e1', true],
      ['pack-1', false],
    ]);
    expect(logs[0].kbEntryIds).toEqual(['e1']);
  });

  it('points to an app screen the app gave, and tries the next model when a marker was not given', async () => {
    const screens: GuideScreen[] = [{ id: 'S14.1', title: 'مصروف سريع', does: 'تسجيل مصروف جديد', path: '/expenses/new', access: 'money', flag: null }];
    const { d, logs } = deps([
      { ok: true, text: 'افتح [S2].' },
      { ok: true, text: 'سجّله من المصروف السريع [S1].', provider: 1, model: 'm' },
    ]);
    const r = await askAssistant(d, { ...input, question: 'أين أسجل مصروفًا؟', screens });
    expect(r).toEqual({
      kind: 'answered',
      question: 'أين أسجل مصروفًا؟',
      answer: 'سجّله من المصروف السريع.',
      cited: [],
      screens: [{ id: 'S14.1', title: 'مصروف سريع', path: '/expenses/new' }],
    });
    expect(logs[0]).toMatchObject({ outcome: 'answered', answer: 'سجّله من المصروف السريع.' });
  });
});
