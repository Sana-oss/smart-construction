import { todayInTripoli } from './dates';
import { CURRENCY_WORDS, normalizeArabic, numberRuns, spokenPhase, spokenTokens, type NumberRun, type SpokenToken } from './spoken-arabic';

// Voice fill-in for any simple form (owner's request of 6 Dec 2026: «أضف الصوت إلى باقي نماذج الإدخال»). Pure.
// Two pieces, so a form only DESCRIBES itself and never re-writes the reading:
// 1. checkWithValidator: keeps a proposed value only if the form's own validator accepts it (the same rules as a typed value).
// 2. readSpokenForm: the last-resort local reader (when no model answers), driven by a short description of the form's fields.
// Words in a description are normalized here (ى -> ي, ة -> ه, أ -> ا), so a list can never hold a form that never matches.

export interface SpokenProposal<F extends string> {
  values: Partial<Record<F, string>>;
  dropped: F[];
  /** A date said for a field that refuses the future: not filled, said apart. */
  futureDate?: string;
}

const clean = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s === '' ? null : s;
};

/**
 * Keeps the proposed values the form's validator accepts. `errorsOf` runs the form's own validator on the proposed values and
 * returns its errors; errors on fields that were not proposed (e.g. «required») are ignored. A phase must be one of the project's.
 * A `date_in_future` error on a date is reported as futureDate instead of a dropped field.
 */
export function checkWithValidator<F extends string>(
  raw: unknown,
  fields: readonly F[],
  errorsOf: (values: Partial<Record<F, string>>) => readonly { field: string; code: string }[],
  opts: { phaseField?: F; phaseIds?: readonly string[] } = {},
): SpokenProposal<F> {
  const values: Partial<Record<F, string>> = {};
  const dropped: F[] = [];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { values, dropped };
  const r = raw as Record<string, unknown>;
  for (const f of fields) {
    const s = clean(r[f]);
    if (s === null) continue;
    if (f === opts.phaseField) {
      const id = s.toLowerCase();
      if ((opts.phaseIds ?? []).includes(id)) values[f] = id;
      else dropped.push(f);
    } else values[f] = s;
  }
  let futureDate: string | undefined;
  for (const e of errorsOf(values)) {
    const f = e.field as F;
    if (values[f] === undefined) continue;
    if (e.code === 'date_in_future') futureDate = values[f];
    else dropped.push(f);
    delete values[f];
  }
  return futureDate ? { values, dropped, futureDate } : { values, dropped };
}

/** How a form's fields are said. Every key names a form field; every word list is matched after normalizing. */
export interface SpokenFormSpec {
  /** The money said with «دينار» or «بـ» (or the only number left). */
  amount?: string;
  /** A number said right after one of the cue words («محجوز 2000»): claimed before the amount. */
  cuedNumbers?: { field: string; cues: string[] }[];
  /** The first number left once the others are taken (a quantity: «20 كيس»). */
  count?: string;
  /** «اليوم» / «امس»; with future, also «بكره/غدا» (tomorrow). */
  day?: { field: string; future?: boolean };
  phase?: string;
  /** Words after a cue word («من محل النور»), until a stop word or a number, at most `max` (default 4). */
  after?: { field: string; cues: string[]; max?: number }[];
  /** A choice named by a word anywhere in the sentence; the first value whose word is said wins. */
  choices?: { field: string; words: Record<string, string[]> }[];
  /** The leading words (after `skip` words such as verbs), until a stop word, at most 5. If none, the words after the amount. */
  title?: { field: string; skip?: string[] };
  /** More words that end a title or a name. */
  stop?: string[];
}

export interface SpokenFormContext {
  phases: readonly { id: string; name: string }[];
  today: string;
  yesterday: string;
  tomorrow: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** The reader's days in Libya around `now`, and the project's phases. */
export function spokenFormContext(phases: readonly { id: string; name: string }[], now: Date = new Date()): SpokenFormContext {
  return {
    phases: phases.map((p) => ({ id: p.id, name: p.name })),
    today: todayInTripoli(now),
    yesterday: todayInTripoli(new Date(now.getTime() - DAY_MS)),
    tomorrow: todayInTripoli(new Date(now.getTime() + DAY_MS)),
  };
}

// Not «على»: once normalized it is «علي», a common name (a form that needs it as a stop word adds it to `stop`).
const BASE_STOP = ['من', 'عند', 'ب', 'في', 'اليوم', 'امس', 'بكره', 'بكرا', 'غدا', 'لل', 'و'];
const norms = (words: readonly string[]) => new Set(words.map((w) => normalizeArabic(w)));

/** The sentence -> raw fields (the same keys as the model's answer). Pass the result to the form's check. */
export function readSpokenForm(said: string, spec: SpokenFormSpec, ctx: SpokenFormContext): Record<string, string> {
  const tokens: SpokenToken[] = spokenTokens(said);
  const out: Record<string, string> = {};
  if (tokens.length === 0) return out;
  const text = ` ${tokens.map((t) => t.norm).join(' ')} `;
  const runs = numberRuns(tokens);
  const taken = new Set<NumberRun>();
  const bare = (t: SpokenToken) => t.norm.replace(/^و(?=.)/, '');

  // Numbers: the cued ones first, then the amount, then the count.
  for (const c of spec.cuedNumbers ?? []) {
    const cues = norms(c.cues);
    const run = runs.find((r) => !taken.has(r) && [1, 2].some((back) => r.start - back >= 0 && cues.has(bare(tokens[r.start - back]))));
    if (run) {
      taken.add(run);
      out[c.field] = run.value;
    }
  }
  let amountRun: NumberRun | undefined;
  if (spec.amount) {
    const free = runs.filter((r) => !taken.has(r));
    amountRun =
      free.find((r) => r.end < tokens.length && CURRENCY_WORDS.has(tokens[r.end].norm)) ??
      (free.filter((r) => r.priced).length === 1 ? free.find((r) => r.priced) : undefined) ??
      (free.length === 1 && !spec.count ? free[0] : undefined);
    if (amountRun) {
      taken.add(amountRun);
      out[spec.amount] = amountRun.value;
    }
  }
  if (spec.count) {
    const run = runs.find((r) => !taken.has(r));
    if (run) {
      taken.add(run);
      out[spec.count] = run.value;
    }
  }

  if (spec.day) {
    if (spec.day.future && / (بكره|بكرا|غدا) /.test(text)) out[spec.day.field] = ctx.tomorrow;
    else if (/ امس /.test(text) && !/ اول امس /.test(text)) out[spec.day.field] = ctx.yesterday;
    else if (/ اليوم /.test(text)) out[spec.day.field] = ctx.today;
  }

  if (spec.phase) {
    const id = spokenPhase(tokens, ctx.phases);
    if (id) out[spec.phase] = id;
  }

  const choiceWords = new Set<string>();
  for (const c of spec.choices ?? []) {
    let found: string | undefined;
    for (const [value, words] of Object.entries(c.words)) {
      const ws = norms(words);
      ws.forEach((w) => choiceWords.add(w));
      if (!found && [...ws].some((w) => text.includes(` ${w} `) || tokens.some((t) => bare(t) === w))) found = value;
    }
    if (found) out[c.field] = found;
  }

  const cueWords = new Set([...(spec.after ?? []).flatMap((a) => [...norms(a.cues)]), ...(spec.cuedNumbers ?? []).flatMap((c) => [...norms(c.cues)])]);
  const stops = new Set([...norms(BASE_STOP), ...norms(spec.stop ?? []), ...cueWords, ...CURRENCY_WORDS]);
  const inRun = (i: number) => runs.some((r) => i >= r.start && i < r.end);
  const words = (from: number, max: number, skip: ReadonlySet<string> = new Set()) => {
    const got: string[] = [];
    for (let i = from; i < tokens.length && got.length < max; i += 1) {
      const t = tokens[i];
      // A choice word («موافق», «وموافق») is skipped before the words and ends them after.
      const isChoice = choiceWords.has(t.norm) || choiceWords.has(bare(t));
      if (got.length === 0 && (skip.has(t.norm) || isChoice)) continue;
      if (stops.has(t.norm) || inRun(i) || isChoice) break;
      got.push(t.raw.replace(/[،,.]+$/, ''));
    }
    return got;
  };

  for (const a of spec.after ?? []) {
    const cues = norms(a.cues);
    // Each place a cue is said, the first that names something («مع المقاول محمد»: «مع» names nothing, «المقاول» names «محمد»).
    for (const [i, t] of tokens.entries()) {
      if (!cues.has(t.norm)) continue;
      const got = words(i + 1, a.max ?? 4);
      if (got.length > 0) {
        out[a.field] = got.join(' ');
        break;
      }
    }
  }

  if (spec.title) {
    const skip = norms(spec.title.skip ?? []);
    let got = words(0, 5, skip);
    if (got.length === 0 && amountRun) {
      let from = amountRun.end;
      while (from < tokens.length && CURRENCY_WORDS.has(tokens[from].norm)) from += 1;
      got = words(from, 5, skip);
    }
    if (got.length > 0) out[spec.title.field] = got.join(' ');
  }
  return out;
}
