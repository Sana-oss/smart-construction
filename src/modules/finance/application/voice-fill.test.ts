import { describe, expect, it, vi } from 'vitest';
import { buildVoicePrompt, extractJsonObject, proposeExpenseFromAudio, proposeExpenseFromText, VOICE_TEXT_MAX, type SpeechToText, type TextModel } from './voice-fill';

const PHASE = '7f1c0d2e-5b8a-4c3d-9e6f-1a2b3c4d5e6f';
const ctx = { phases: [{ id: PHASE, name: 'الهيكل الخرساني' }], today: '2026-11-27', yesterday: '2026-11-26' };
const model = (text: string): TextModel => ({ complete: vi.fn(async () => ({ ok: true as const, text })) });

describe('buildVoicePrompt', () => {
  it('gives the model the exact choices and the dates written out, and forbids computing', () => {
    const p = buildVoicePrompt(ctx);
    expect(p).toContain(`${PHASE}: الهيكل الخرساني`);
    expect(p).toContain('«اليوم» = 2026-11-27');
    expect(p).toContain('«أمس» = 2026-11-26');
    expect(p).toContain('materials، labor، services');
    expect(p).toContain('لا تحسب أبدًا');
  });
});

describe('extractJsonObject', () => {
  it('finds the object inside fences or words; null when there is none or it is broken', () => {
    expect(extractJsonObject('```json\n{"title": "حديد"}\n```')).toEqual({ title: 'حديد' });
    expect(extractJsonObject('هذا هو: {"amount": "4000"} تم')).toEqual({ amount: '4000' });
    expect(extractJsonObject('لا أعرف')).toBeNull();
    expect(extractJsonObject('{"title": ')).toBeNull();
  });
});

describe('proposeExpenseFromText', () => {
  it('sends the words with the instructions and returns the checked proposal', async () => {
    const m = model(`{"title":"حديد تسليح","amount":"4000","expenseType":"materials","phaseId":"${PHASE}","payee":"مورد الأمل","paidOn":"2026-11-27"}`);
    const r = await proposeExpenseFromText(m, '  اشتريت حديد   بأربعة آلاف من مورد الأمل اليوم ', ctx);
    expect(r).toEqual({
      ok: true,
      heard: 'اشتريت حديد بأربعة آلاف من مورد الأمل اليوم',
      proposal: { values: { title: 'حديد تسليح', amount: '4000', expenseType: 'materials', phaseId: PHASE, payee: 'مورد الأمل', paidOn: '2026-11-27' }, dropped: [] },
    });
    expect(m.complete).toHaveBeenCalledWith(buildVoicePrompt(ctx), 'اشتريت حديد بأربعة آلاف من مورد الأمل اليوم');
  });

  it('a phase the model invents is dropped (only the project\'s phases)', async () => {
    const r = await proposeExpenseFromText(model('{"phaseId":"8a2d1e3f-6c9b-4d4e-8f70-2b3c4d5e6f70","amount":"10"}'), 'شي', ctx);
    expect(r).toMatchObject({ ok: true, proposal: { values: { amount: '10' }, dropped: ['phaseId'] } });
  });

  it('nothing said or too much: no request at all', async () => {
    const m = model('{}');
    expect(await proposeExpenseFromText(m, '   ', ctx)).toEqual({ ok: false, reason: 'nothing_said' });
    expect(await proposeExpenseFromText(m, 'ك'.repeat(VOICE_TEXT_MAX + 1), ctx)).toEqual({ ok: false, reason: 'nothing_said' });
    expect(m.complete).not.toHaveBeenCalled();
  });

  it('the provider\'s refusal or an answer without JSON is reported, never guessed', async () => {
    const quota: TextModel = { complete: async () => ({ ok: false, reason: 'quota' }) };
    expect(await proposeExpenseFromText(quota, 'حديد', ctx)).toEqual({ ok: false, reason: 'quota' });
    expect(await proposeExpenseFromText(model('آسف'), 'حديد', ctx)).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('proposeExpenseFromAudio (the backup)', () => {
  it('transcribes in Arabic, then proposes; a failed transcription stops there', async () => {
    const stt: SpeechToText = { transcribe: vi.fn(async () => ({ ok: true as const, text: 'أجرة نقل ميتين دينار' })) };
    const r = await proposeExpenseFromAudio(stt, model('{"title":"أجرة نقل","amount":"200","expenseType":"services"}'), new Blob(['x']), ctx);
    expect(r).toMatchObject({ ok: true, heard: 'أجرة نقل ميتين دينار', proposal: { values: { title: 'أجرة نقل', amount: '200', expenseType: 'services' } } });
    expect(stt.transcribe).toHaveBeenCalledWith(expect.any(Blob), 'ar');
    const down: SpeechToText = { transcribe: async () => ({ ok: false, reason: 'unavailable' }) };
    expect(await proposeExpenseFromAudio(down, model('{}'), new Blob(['x']), ctx)).toEqual({ ok: false, reason: 'unavailable' });
  });
});
