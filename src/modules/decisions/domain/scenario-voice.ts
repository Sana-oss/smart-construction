import { checkWithValidator, normalizeArabic, readSpokenForm, spokenTokens, type SpokenFormContext, type SpokenFormSpec, type SpokenProposal } from '@/shared-kernel';
import { validateComparison } from './scenarios';

// Voice fill-in of «تكاليف السيناريوهات» (owner's request of 6 Dec 2026: «قسم تكاليف السيناريوهات من المفترض أن ندعمه بالميزة
// الصوت»). Pure. The owner says the figures they already have, each after its name («المتبقي مئتين ألف، الحماية خمسة آلاف، الأسعار
// ترتفع عشرة بالمية»); voice copies them into the form, which the owner reviews and saves. The system still never SUGGESTS a cost:
// a field not said stays as it was (FR-DEC-03, decision of 20 Nov 2026).

export const SCENARIO_VOICE_FIELDS = [
  'remainingWorks',
  'materialsOnHand',
  'phaseId',
  'phaseCost',
  'protection',
  'storage',
  'restart',
  'priceChangePct',
] as const;
export type ScenarioVoiceField = (typeof SCENARIO_VOICE_FIELDS)[number];

/** Reading aid for the local reader: each figure is the number said right after its name (one or two words before it). */
export const SCENARIO_SPOKEN: SpokenFormSpec = {
  cuedNumbers: [
    { field: 'priceChangePct', cues: ['الاسعار', 'ترتفع', 'تزيد', 'زياده', 'ارتفاع', 'تنزل', 'تنقص', 'تقل', 'نزول', 'انخفاض', 'تنخفض'] },
    { field: 'remainingWorks', cues: ['المتبقيه', 'المتبقي', 'الباقيه', 'الباقي', 'للاكمال', 'الاكمال'] },
    { field: 'materialsOnHand', cues: ['الموقع', 'الموجوده', 'موجوده', 'المخزنه'] },
    { field: 'phaseCost', cues: ['المرحله', 'مرحله', 'اكمالها'] },
    { field: 'protection', cues: ['الحمايه', 'حمايه', 'التغطيه', 'العزل', 'التدعيم'] },
    { field: 'storage', cues: ['التخزين', 'تخزين', 'الحراسه', 'حراسه'] },
    { field: 'restart', cues: ['التشغيل', 'تشغيل'] },
  ],
  phase: 'phaseId',
};

/** Words that make the price change a fall («الأسعار تنزل خمسة» = -5). */
const FALL_WORDS = new Set(['تنزل', 'تنقص', 'تقل', 'نزول', 'انخفاض', 'تنخفض', 'تهبط', 'ينزل', 'ينقص'].map((w) => normalizeArabic(w)));

/** The local reader: the spec above, then the sign of the price change. */
export function readScenarioSpoken(said: string, ctx: SpokenFormContext): Record<string, string> {
  const out = readSpokenForm(said, SCENARIO_SPOKEN, ctx);
  const falls = spokenTokens(said).some((t) => FALL_WORDS.has(t.norm) || FALL_WORDS.has(t.norm.replace(/^و(?=.)/, '')));
  if (out.priceChangePct && falls && !out.priceChangePct.startsWith('-')) out.priceChangePct = `-${out.priceChangePct}`;
  return out;
}

/**
 * Keeps the figures the form's own validator accepts. «A phase cost without a phase» is left to the save: the phase may already be
 * chosen in the form though not said.
 */
export function checkScenarioVoice(raw: unknown, ctx: { phaseIds: readonly string[] }): SpokenProposal<ScenarioVoiceField> {
  return checkWithValidator(
    raw,
    SCENARIO_VOICE_FIELDS,
    (v) => {
      const r = validateComparison(v, ctx.phaseIds);
      return r.ok ? [] : r.errors.filter((e) => e.code !== 'phase_cost_without_phase');
    },
    { phaseField: 'phaseId', phaseIds: ctx.phaseIds },
  );
}
