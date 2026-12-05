import Decimal from 'decimal.js';
import { toAsciiDigits } from './digits';

// Reading a spoken Arabic sentence (Libyan dialect) for the voice fill-in of the entry forms (FR-FIN-13 for the quick expense,
// 27 Nov 2026; extended to the price, issue and pour forms on 6 Dec 2026). Pure rules, no network. Moved here from
// finance/domain/voice-local.ts so every module's local reader uses the same number words and the same normalisation.
// The word lists say what a word usually means; they are a reading aid, not engineering content.

/** Invisible marks a speech engine puts around text: direction marks (RLM, LRM, embeddings, isolates), zero-width spaces, BOM. */
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
/** The sentence without those marks («‏10,000» said by the browser carries a RLM that broke the number). */
export const stripInvisible = (s: string): string => s.replace(INVISIBLE, '');

/** Letters written differently for the same sound -> one form, diacritics and tatweel removed, digits to ASCII. */
export function normalizeArabic(s: string): string {
  return toAsciiDigits(stripInvisible(s))
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٬،,]/g, (m) => (m === '،' ? ' ' : ''))
    .replace(/٫/g, '.')
    .trim();
}

export interface SpokenToken {
  /** As said (for names and descriptions). */
  raw: string;
  /** Normalized (for matching). */
  norm: string;
}

/** The sentence as words, each as said and normalized (a final «.» «!» «؟» dropped from the normalized form). */
export function spokenTokens(said: string): SpokenToken[] {
  return stripInvisible(said)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => ({ raw, norm: normalizeArabic(raw).replace(/[.!؟?]+$/, '') }));
}

// Number words, normalized (ة -> ه, أ -> ا). Values below 1000 add up; «الف/الاف» multiply what came before.
const UNITS: Record<string, number> = {
  واحد: 1, واحده: 1, اثنين: 2, اثنان: 2, اتنين: 2, زوز: 2, ثلاث: 3, ثلاثه: 3, تلات: 3, تلاته: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5,
  ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثماني: 8, ثمانيه: 8, ثمنيه: 8, تمنيه: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10,
  حداش: 11, احدعشر: 11, اطناش: 12, اثناعشر: 12, تلطاش: 13, ثلطاش: 13, اربعطاش: 14, خمسطاش: 15, سطاش: 16, سبعطاش: 17,
  ثمنطاش: 18, تمنطاش: 18, تسعطاش: 19,
  عشرين: 20, ثلاثين: 30, تلاتين: 30, اربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, ثمانين: 80, تمانين: 80, تسعين: 90,
  ميه: 100, مايه: 100, مئه: 100, ميتين: 200, متين: 200, مئتين: 200, مايتين: 200, ثلاثميه: 300, تلتميه: 300, تلاتميه: 300,
  ربعميه: 400, اربعميه: 400, خمسميه: 500, ستميه: 600, سبعميه: 700, ثمنميه: 800, ثمانميه: 800, تمنميه: 800, تسعميه: 900,
  الفين: 2000,
};
const THOUSAND = new Set(['الف', 'الاف']);
const MILLION = new Set(['مليون', 'ملايين']);
/** Words that name the Libyan dinar after an amount. */
export const CURRENCY_WORDS: ReadonlySet<string> = new Set(['دينار', 'دنانير', 'ليبي', 'د.ل', 'دل']);

/** The value of a number word (with an optional «و» or «ب» in front), or null. `priced`: said with «بـ» («باربعه»). */
export function numberWord(norm: string): { value: Decimal | 'thousand' | 'million'; priced: boolean } | null {
  for (const [prefix, priced] of [['', false], ['و', false], ['ب', true], ['وب', true]] as const) {
    if (prefix && !norm.startsWith(prefix)) continue;
    const w = norm.slice(prefix.length);
    if (w === '') continue;
    if (/^\d+(\.\d+)?$/.test(w)) return { value: new Decimal(w), priced };
    if (UNITS[w] !== undefined) return { value: new Decimal(UNITS[w]), priced };
    if (THOUSAND.has(w)) return { value: 'thousand', priced };
    if (MILLION.has(w)) return { value: 'million', priced };
  }
  return null;
}

export interface NumberRun {
  /** Decimal text, never a JS number for money (the parts are small whole numbers or a typed decimal). */
  value: string;
  /** Index of its first word, and one past its last. */
  start: number;
  end: number;
  /** Said with «بـ» (a price): «باربع الاف», or «بـ» as its own word before it. */
  priced: boolean;
}

/** Runs of number words in the sentence, each with its value («اربع الاف وخمسميه» -> 4500). */
export function numberRuns(tokens: readonly SpokenToken[]): NumberRun[] {
  const runs: NumberRun[] = [];
  let i = 0;
  while (i < tokens.length) {
    const first = numberWord(tokens[i].norm);
    if (!first) {
      i += 1;
      continue;
    }
    let total = new Decimal(0);
    let current = new Decimal(0);
    const start = i;
    let priced = first.priced || (i > 0 && tokens[i - 1].norm === 'ب');
    while (i < tokens.length) {
      const n = numberWord(tokens[i].norm);
      if (!n) break;
      // A number said with «بـ» after another starts a new run: «حديد 12 بخمسميه» is a name with 12 and a price of 500.
      if (i > start && n.priced && !tokens[i].norm.startsWith('و')) break;
      if (n.value === 'thousand') {
        total = total.plus((current.isZero() ? new Decimal(1) : current).times(1000));
        current = new Decimal(0);
      } else if (n.value === 'million') {
        total = total.plus((current.isZero() ? new Decimal(1) : current).times(1_000_000));
        current = new Decimal(0);
      } else {
        current = current.plus(n.value);
      }
      priced ||= n.priced;
      i += 1;
    }
    runs.push({ value: total.plus(current).toString(), start, end: i, priced });
  }
  return runs;
}

/** «اليوم» -> today, «امس» -> yesterday (not «اول امس», which these readers do not know). Normalized text in. */
export function spokenDay(normText: string, today: string, yesterday: string): string | null {
  if (/(^| )امس( |$)/.test(normText) && !/اول امس/.test(normText)) return yesterday;
  if (/(^| )اليوم( |$)/.test(normText)) return today;
  return null;
}

/**
 * The phase named in the sentence: the longest phase name said in full; else a distinctive word (5+ letters) of one name
 * («المباني» for «المباني والتأسيسات») when it points to exactly one phase. null when none or several.
 */
export function spokenPhase(tokens: readonly SpokenToken[], phases: readonly { id: string; name: string }[]): string | null {
  const said = ` ${tokens.map((t) => t.norm).join(' ')} `;
  const named = phases.map((p) => ({ p, n: normalizeArabic(p.name) }));
  const whole = named.filter(({ n }) => n !== '' && said.includes(` ${n} `)).sort((a, b) => b.n.length - a.n.length)[0];
  if (whole) return whole.p.id;
  const saidWords = new Set(tokens.map((t) => t.norm.replace(/^و(?=ال)/, '')));
  const byWord = named.filter(({ n }) =>
    n
      .split(' ')
      .map((w) => w.replace(/^و(?=ال)/, ''))
      .some((w) => [...w].length >= 5 && saidWords.has(w)),
  );
  return byWord.length === 1 ? byWord[0].p.id : null;
}

/** What a form fills from a checked proposal: its values for the fields the user has not touched (typed in or changed). */
export function fillUntouched<F extends string>(
  values: Partial<Record<F, string>>,
  fields: readonly F[],
  touched: readonly string[],
): Partial<Record<F, string>> {
  const out: Partial<Record<F, string>> = {};
  for (const f of fields) {
    const v = values[f];
    if (v !== undefined && !touched.includes(f)) out[f] = v;
  }
  return out;
}
