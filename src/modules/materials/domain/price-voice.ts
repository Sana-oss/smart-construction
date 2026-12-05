import {
  CURRENCY_WORDS,
  isIsoDate,
  normalizeArabic,
  numberRuns,
  readMoneyInput,
  spokenDay,
  spokenTokens,
  toDb,
  type NumberRun,
  type SpokenToken,
} from '@/shared-kernel';
import { MATERIAL_MAX, MATERIAL_MIN, PRICE_KINDS, SUPPLIER_MAX, UNIT_MAX } from './price';

// Voice fill-in of «إضافة سعر» (S24.3; FR-MAT-08; owner's request of 6 Dec 2026, after the quick expense's «قل المصروف»).
// The owner says «الحديد 12 بخمسمية وثلاثين القنطار عند مورد الأمل»; a model (or, when none answers, the local reader below)
// PROPOSES values for the form's fields. Pure: no React, no network. This file decides what of a proposal may reach the form:
// every value passes the same rules as a typed one (validatePrice), only empty fields are filled (the form's job), the model never
// computes (R5: a price is copied as said, never a total divided by a quantity). Nothing is saved until the owner presses «حفظ».

/** The fields voice may fill. The quote's validity and the note are left to the owner (rarely said, easy to type). */
export const PRICE_VOICE_FIELDS = ['material', 'unit', 'price', 'kind', 'supplier', 'recordedOn', 'transport'] as const;
export type PriceVoiceField = (typeof PRICE_VOICE_FIELDS)[number];

export interface PriceVoiceProposal {
  values: Partial<Record<PriceVoiceField, string>>;
  /** Fields the model gave but that failed the rules (dropped, never shown as filled). */
  dropped: PriceVoiceField[];
  /** A date said and understood but after today: not filled (a price is something that already happened), said apart. */
  futureDate?: string;
}

const clean = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s === '' ? null : s;
};
const length = (s: string) => [...s].length;

/** A non-negative amount as the form takes it (decimal text), or null. Same rule as the form's price (FR-MAT-08). */
function amountOf(s: string): string | null {
  const r = readMoneyInput(s, { allowZero: true });
  return r.ok ? toDb(r.value).replace(/\.?0+$/, '') || '0' : null;
}

/** Checks a raw object (the model's JSON or the local reader's). Unknown keys are ignored; empty values are «not said». */
export function checkPriceVoice(raw: unknown, today: string): PriceVoiceProposal {
  const values: Partial<Record<PriceVoiceField, string>> = {};
  const dropped: PriceVoiceField[] = [];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { values, dropped };
  const r = raw as Record<string, unknown>;
  const take = (field: PriceVoiceField, check: (s: string) => string | null) => {
    const s = clean(r[field]);
    if (s === null) return;
    const ok = check(s);
    if (ok === null) dropped.push(field);
    else values[field] = ok;
  };

  take('material', (s) => (length(s) >= MATERIAL_MIN && length(s) <= MATERIAL_MAX ? s : null));
  take('unit', (s) => (length(s) <= UNIT_MAX ? s : null));
  take('price', amountOf);
  take('kind', (s) => ((PRICE_KINDS as readonly string[]).includes(s) ? s : null));
  take('supplier', (s) => (length(s) <= SUPPLIER_MAX ? s : null));
  take('transport', amountOf);

  let futureDate: string | undefined;
  const date = clean(r.recordedOn);
  if (date !== null && isIsoDate(date) && date > today) futureDate = date;
  else take('recordedOn', (s) => (isIsoDate(s) && s <= today ? s : null));
  return futureDate ? { values, dropped, futureDate } : { values, dropped };
}

// ---- The local reader: the last resort when no model answers. It fills less than a model, but never fails. ----

/** Units a price is usually given per on a Libyan site (normalized). A reading aid, not engineering content. */
const COMMON_UNITS = ['قنطار', 'طن', 'كيس', 'متر', 'م3', 'م2', 'لتر', 'قطعه', 'علبه', 'لفه', 'كرتونه', 'جالون', 'برميل', 'شيكاره', 'حبه', 'لوح'];
const QUOTE_WORDS = ['عرض', 'عرض سعر', 'عرضو', 'عرضوا'];
const TRANSPORT_WORDS = new Set(['نقل', 'النقل', 'توصيل', 'التوصيل', 'شحن', 'الشحن']);
const SUPPLIER_WORDS = new Set(['عند', 'من']);
/** Words that only introduce the material («سعر الحديد», «اشتريت اسمنت»). */
const MATERIAL_FILLER = new Set(['سعر', 'اسعار', 'ثمن', 'اشتريت', 'اشترينا', 'شريت', 'شرينا', 'جبت', 'جبنا', 'عرض']);
const STOP = new Set(['عند', 'من', 'ب', 'في', 'اليوم', 'امس', 'لل', 'كل', 'الواحد', 'والنقل', 'النقل', 'نقل']);

/** A unit word with its usual prefixes removed («للقنطار», «القنطار», «بالطن» -> قنطار, طن). */
const bareUnit = (norm: string) => norm.replace(/^(لل|بال|ال|ل)(?=..)/, '');

export interface PriceLocalContext {
  today: string;
  yesterday: string;
  /** Units already used in this project's log (as typed): preferred, so the same unit is spelled the same way. */
  knownUnits: readonly string[];
}

/** The sentence -> the raw fields (same keys as the model's answer). Pass the result to checkPriceVoice. */
export function readPriceLocally(said: string, ctx: PriceLocalContext): Record<string, string> {
  const tokens: SpokenToken[] = spokenTokens(said);
  const text = tokens.map((t) => t.norm).join(' ');
  const out: Record<string, string> = {};

  // Transport: a number said right after a transport word («والنقل بمية», «توصيل 50»).
  const runs = numberRuns(tokens);
  const isTransport = (r: NumberRun) =>
    tokens.slice(Math.max(0, r.start - 2), r.start).some((t) => TRANSPORT_WORDS.has(t.norm.replace(/^و/, '')));
  const transport = runs.find(isTransport);
  if (transport) out.transport = transport.value;

  // The price: a run followed by «دينار», else one said with «بـ», else the last run (not the transport's).
  const candidates = runs.filter((r) => r !== transport);
  const price =
    candidates.find((r) => r.end < tokens.length && CURRENCY_WORDS.has(tokens[r.end].norm)) ??
    candidates.filter((r) => r.priced).at(-1) ??
    (candidates.length > 0 ? candidates[candidates.length - 1] : undefined);
  if (price) out.price = price.value;

  // The unit: the first word that is a known unit of this project, else a common one; written as the project wrote it.
  const known = ctx.knownUnits.map((u) => ({ u, n: normalizeArabic(u) }));
  for (const t of tokens) {
    const bare = bareUnit(t.norm);
    const k = known.find(({ n }) => n === bare || n === t.norm);
    if (k) {
      out.unit = k.u;
      break;
    }
    if (COMMON_UNITS.includes(bare)) {
      out.unit = bare;
      break;
    }
  }

  // The kind: «عرض» (a supplier's offer) makes it a quote; otherwise the form's default (a price paid) stays.
  if (QUOTE_WORDS.some((w) => ` ${text} `.includes(` ${w} `))) out.kind = 'quote';

  const day = spokenDay(text, ctx.today, ctx.yesterday);
  if (day) out.recordedOn = day;

  const isUnitWord = (t: SpokenToken) => COMMON_UNITS.includes(bareUnit(t.norm)) || known.some(({ n }) => n === bareUnit(t.norm));
  const isStop = (t: SpokenToken) => STOP.has(t.norm) || CURRENCY_WORDS.has(t.norm) || isUnitWord(t) || TRANSPORT_WORDS.has(t.norm.replace(/^و/, ''));

  // The supplier: the words after «عند» or «من», until a stop word or a number, at most four.
  const at = tokens.findIndex((t) => SUPPLIER_WORDS.has(t.norm));
  if (at >= 0) {
    const words: string[] = [];
    for (const [i, t] of tokens.entries()) {
      if (i <= at) continue;
      if (isStop(t) || runs.some((r) => i >= r.start && i < r.end) || words.length === 4) break;
      words.push(t.raw);
    }
    if (words.length > 0) out.supplier = words.join(' ');
  }

  // The material: the words before the price (a number in the name stays: «حديد 12»), after any filler, at most five.
  const end = price ? price.start : tokens.length;
  const words: string[] = [];
  for (const t of tokens.slice(0, end)) {
    if (words.length === 0 && MATERIAL_FILLER.has(t.norm)) continue;
    if (isStop(t) || words.length === 5) break;
    words.push(t.raw);
  }
  if (words.length > 0) out.material = words.join(' ');
  return out;
}
