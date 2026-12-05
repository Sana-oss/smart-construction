import Decimal from 'decimal.js';
import { isIsoDate, isUuid, numberRuns, parseDecimalInput, spokenDay, spokenPhase, spokenTokens, type NumberRun, type SpokenToken } from '@/shared-kernel';
import { CUBE_SAMPLES_MAX, POUR_ELEMENT_MAX, POUR_ELEMENT_TYPES, POUR_SUPPLIER_MAX, POUR_TEXT_MIN } from './concrete';

// Voice fill-in of «تسجيل صبة» (S27.2; FR-QLT-04; owner's request of 6 Dec 2026, after the quick expense's «قل المصروف»).
// The user says «صبّينا سقف الدور الأرضي اليوم 12 متر من مصنع النور وأخذنا 6 مكعبات»; a model (or the local reader below) PROPOSES
// values. Pure. Only what the owner records about the pour itself: the element, its kind, the date, the supplier, the quantity, the
// samples and the phase. The engineer's values (the grade, the curing and formwork dates, the inspection, the test results) are never
// filled by voice: the owner copies them from the engineer (engineering content, decision of 20 Nov 2026).

export const POUR_VOICE_FIELDS = ['element', 'elementType', 'pouredOn', 'supplier', 'qtyM3', 'cubeSamples', 'phaseId'] as const;
export type PourVoiceField = (typeof POUR_VOICE_FIELDS)[number];

export interface PourVoiceProposal {
  values: Partial<Record<PourVoiceField, string>>;
  dropped: PourVoiceField[];
  /** A date said but after today: not filled (a pour already happened), said apart. */
  futureDate?: string;
}

export interface PourVoiceContext {
  phaseIds: readonly string[];
  today: string;
}

const clean = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s === '' ? null : s;
};
const length = (s: string) => [...s].length;
const text = (min: number, max: number) => (s: string) => (length(s) >= min && length(s) <= max ? s : null);

/** Checks a raw object (the model's JSON or the local reader's) with the same rules as validatePour. */
export function checkPourVoice(raw: unknown, ctx: PourVoiceContext): PourVoiceProposal {
  const values: Partial<Record<PourVoiceField, string>> = {};
  const dropped: PourVoiceField[] = [];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { values, dropped };
  const r = raw as Record<string, unknown>;
  const take = (field: PourVoiceField, check: (s: string) => string | null) => {
    const s = clean(r[field]);
    if (s === null) return;
    const ok = check(s);
    if (ok === null) dropped.push(field);
    else values[field] = ok;
  };
  take('element', text(POUR_TEXT_MIN, POUR_ELEMENT_MAX));
  take('elementType', (s) => ((POUR_ELEMENT_TYPES as readonly string[]).includes(s) ? s : null));
  take('supplier', text(POUR_TEXT_MIN, POUR_SUPPLIER_MAX));
  take('qtyM3', (s) => {
    const n = parseDecimalInput(s);
    if (n === null || (n.split('.')[1] ?? '').length > 3) return null;
    const d = new Decimal(n);
    return d.gt(0) && d.lte('9999999.999') ? n : null;
  });
  take('cubeSamples', (s) => {
    const n = parseDecimalInput(s);
    return n !== null && !n.includes('.') && Number(n) <= CUBE_SAMPLES_MAX ? n : null;
  });
  take('phaseId', (s) => {
    const id = s.toLowerCase();
    return isUuid(id) && ctx.phaseIds.includes(id) ? id : null;
  });
  let futureDate: string | undefined;
  const date = clean(r.pouredOn);
  if (date !== null && isIsoDate(date) && date > ctx.today) futureDate = date;
  else take('pouredOn', (s) => (isIsoDate(s) && s <= ctx.today ? s : null));
  return futureDate ? { values, dropped, futureDate } : { values, dropped };
}

// ---- The local reader: the last resort when no model answers. ----

/** What a word usually names (normalized). A reading aid, not engineering content. */
const TYPE_WORDS: Record<'footing' | 'column' | 'beam' | 'slab', string[]> = {
  footing: ['قواعد', 'القواعد', 'قاعده', 'القاعده', 'لبشه', 'اللبشه', 'ميده', 'الميده', 'ميدات', 'الميدات'],
  column: ['اعمده', 'الاعمده', 'عمود', 'العمود', 'كولونات', 'الكولونات'],
  beam: ['جسور', 'الجسور', 'جسر', 'الجسر', 'كمرات', 'الكمرات', 'كمره', 'الكمره'],
  slab: ['سقف', 'السقف', 'بلاطه', 'البلاطه', 'دكه', 'الدكه'],
};
const POUR_VERBS = new Set(['صبينا', 'صبيت', 'صبوا', 'صب', 'صبه', 'صبة', 'صبيناه']);
const QTY_WORDS = new Set(['متر', 'م3', 'كوب', 'امتار']);
const SAMPLE_WORDS = new Set(['مكعبات', 'عينات', 'عينه', 'عينتين', 'مكعب']);
const STOP = new Set(['من', 'اليوم', 'امس', 'ب', 'و', 'واخذنا', 'اخذنا', 'مع', 'في']);

export interface PourLocalContext {
  phases: readonly { id: string; name: string }[];
  today: string;
  yesterday: string;
}

/** The sentence -> the raw fields (same keys as the model's answer). Pass the result to checkPourVoice. */
export function readPourLocally(said: string, ctx: PourLocalContext): Record<string, string> {
  const tokens: SpokenToken[] = spokenTokens(said);
  const normText = tokens.map((t) => t.norm).join(' ');
  const out: Record<string, string> = {};
  const runs = numberRuns(tokens);
  const after = (r: NumberRun) => (r.end < tokens.length ? tokens[r.end].norm.replace(/^و/, '') : '');

  // The quantity: a number followed by «متر» or «م3»; the samples: one followed by «مكعبات» or «عينات».
  const qty = runs.find((r) => QTY_WORDS.has(after(r)));
  if (qty) out.qtyM3 = qty.value;
  const samples = runs.find((r) => r !== qty && SAMPLE_WORDS.has(after(r)));
  if (samples) out.cubeSamples = samples.value;

  const day = spokenDay(normText, ctx.today, ctx.yesterday);
  if (day) out.pouredOn = day;

  for (const [type, words] of Object.entries(TYPE_WORDS)) {
    if (tokens.some((t) => words.includes(t.norm))) {
      out.elementType = type;
      break;
    }
  }

  const phaseId = spokenPhase(tokens, ctx.phases);
  if (phaseId) out.phaseId = phaseId;

  const inRun = (i: number) => runs.some((r) => i >= r.start && i < r.end);
  const collect = (from: number, max: number) => {
    const words: string[] = [];
    for (const [i, t] of tokens.entries()) {
      if (i < from) continue;
      if (STOP.has(t.norm) || inRun(i) || QTY_WORDS.has(t.norm) || words.length === max) break;
      words.push(t.raw.replace(/[،,.]+$/, ''));
    }
    return words;
  };

  // The supplier: the words after «من», at most four.
  const fromAt = tokens.findIndex((t) => t.norm === 'من');
  if (fromAt >= 0) {
    const who = collect(fromAt + 1, 4);
    if (who.length > 0) out.supplier = who.join(' ');
  }

  // The element: the words after the pouring verb (or from the start), at most five («سقف الدور الارضي»).
  const verbAt = tokens.findIndex((t) => POUR_VERBS.has(t.norm));
  const element = collect(verbAt >= 0 ? verbAt + 1 : 0, 5);
  if (element.length > 0) out.element = element.join(' ');
  return out;
}
