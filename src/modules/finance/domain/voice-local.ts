import Decimal from 'decimal.js';
import { toAsciiDigits } from '@/shared-kernel';

// The LOCAL reader of the voice fill-in: the last resort when every AI provider fails (owner's decision of 27 Nov 2026: «the
// experience must never stop»). Pure rules, no network: it reads a sentence like «اشتريت حديد بأربع آلاف وخمسمية من مورد الأمل
// اليوم» into the same raw shape the model returns, and checkVoiceProposal checks it like any proposal. It fills less than a model
// (it only knows the words below) but it never fails; what it cannot read stays empty for the owner to type.
// The keyword lists say what a word usually means on a Libyan site; they are a reading aid, not engineering content.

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
const CURRENCY_WORDS = new Set(['دينار', 'دنانير', 'ليبي', 'د.ل', 'دل']);
const BUY_VERBS = new Set(['اشتريت', 'اشترينا', 'شريت', 'شرينا', 'دفعت', 'دفعنا', 'خلصت', 'خلصنا', 'جبت', 'جبنا', 'صرفت', 'صرفنا']);
const STOP_AFTER_TITLE = new Set(['من', 'ب', 'في', 'على', 'اليوم', 'امس', 'دينار', 'لل', 'حق']);
/** Words that only introduce the thing paid for («قيمة المشتريات» -> المشتريات, «ثمن حديد» -> حديد). */
const TITLE_FILLER = new Set(['قيمه', 'ثمن', 'مبلغ', 'سعر', 'تكلفه', 'كلفه', 'دفعه']);

/** What a word usually means (decided by the owner's examples; easy to extend). */
const TYPE_WORDS: Record<'materials' | 'labor' | 'services', string[]> = {
  materials: ['مشتريات', 'حديد', 'اسمنت', 'سمنت', 'بلوك', 'طوب', 'رمل', 'حصى', 'حصمه', 'خشب', 'سيراميك', 'بلاط', 'دهان', 'مواسير', 'اسلاك', 'جبس', 'مواد'],
  labor: ['عمال', 'عامل', 'يوميه', 'يوميات', 'بناي', 'بناء', 'سباك', 'كهربائي', 'نجار', 'حداد', 'مقاول', 'اجره عامل', 'عماله'],
  services: ['نقل', 'شحن', 'ايجار', 'كري', 'كراء', 'رسوم', 'تصميم', 'خدمه', 'خدمات'],
};

interface Token {
  /** As said (for titles and names). */
  raw: string;
  /** Normalized (for matching). */
  norm: string;
}

/** The value of a number word (with an optional «و» or «ب» in front), or null. */
function numberWord(norm: string): { value: Decimal | 'thousand' | 'million'; priced: boolean } | null {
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

interface NumberRun {
  /** Decimal text, never a JS number for money (the parts are small whole numbers or a typed decimal). */
  value: string;
  start: number;
  end: number;
  priced: boolean;
}

/** Runs of number words in the sentence, each with its value («اربع الاف وخمسميه» -> 4500). */
function numberRuns(tokens: Token[]): NumberRun[] {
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
    // «بـ» said as its own word before the number («بـ 4000») marks a price, like «باربعه».
    let priced = first.priced || (i > 0 && tokens[i - 1].norm === 'ب');
    while (i < tokens.length) {
      const n = numberWord(tokens[i].norm);
      if (!n) break;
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

/** Which run is the amount paid: one followed by «دينار», else one said with «بـ», else the only one. Otherwise none. */
function amountRun(tokens: Token[], runs: NumberRun[]): NumberRun | null {
  const withCurrency = runs.find((r) => r.end < tokens.length && CURRENCY_WORDS.has(tokens[r.end].norm));
  if (withCurrency) return withCurrency;
  const priced = runs.filter((r) => r.priced);
  if (priced.length === 1) return priced[0];
  return runs.length === 1 ? runs[0] : null;
}

export interface LocalReadContext {
  phases: { id: string; name: string }[];
  today: string;
  yesterday: string;
}

/** The sentence -> the raw fields (same keys as the model's answer). Pass the result to checkVoiceProposal. */
export function readExpenseLocally(said: string, ctx: LocalReadContext): Record<string, string> {
  const rawWords = stripInvisible(said).trim().split(/\s+/).filter(Boolean);
  const tokens: Token[] = rawWords.map((raw) => ({ raw, norm: normalizeArabic(raw).replace(/[.!؟?]+$/, '') }));
  const text = tokens.map((t) => t.norm).join(' ');
  const out: Record<string, string> = {};

  const runs = numberRuns(tokens);
  const amount = amountRun(tokens, runs);
  if (amount) out.amount = amount.value;

  // The date: «اليوم» or «امس» (not «اول امس», which this reader does not know).
  if (/(^| )امس( |$)/.test(text) && !/اول امس/.test(text)) out.paidOn = ctx.yesterday;
  else if (/(^| )اليوم( |$)/.test(text)) out.paidOn = ctx.today;

  // The type: the first kind whose word appears.
  for (const [type, words] of Object.entries(TYPE_WORDS)) {
    if (words.some((w) => text.includes(w))) {
      out.expenseType = type;
      break;
    }
  }

  // The phase: the longest phase name said in full; else a distinctive word of one name («المباني» for «المباني والتأسيسات»), when
  // it points to exactly one phase (owner's report of 28 Nov 2026: the phase never changed).
  const said_ = ` ${text} `;
  const named = ctx.phases.map((p) => ({ p, n: normalizeArabic(p.name) }));
  const phase = named.filter(({ n }) => n !== '' && said_.includes(` ${n} `)).sort((a, b) => b.n.length - a.n.length)[0];
  if (phase) out.phaseId = phase.p.id;
  else {
    const saidWords = new Set(tokens.map((t) => t.norm.replace(/^و(?=ال)/, '')));
    const byWord = named.filter(({ n }) =>
      n
        .split(' ')
        .map((w) => w.replace(/^و(?=ال)/, ''))
        .some((w) => [...w].length >= 5 && saidWords.has(w)),
    );
    if (byWord.length === 1) out.phaseId = byWord[0].p.id;
  }

  const isStop = (t: Token) => STOP_AFTER_TITLE.has(t.norm) || numberWord(t.norm) !== null || CURRENCY_WORDS.has(t.norm);

  // The supplier: the words after «من», until a stop word, at most four.
  const fromAt = tokens.findIndex((t) => t.norm === 'من');
  if (fromAt >= 0) {
    const words: string[] = [];
    for (const t of tokens.slice(fromAt + 1)) {
      if (isStop(t) || words.length === 4) break;
      words.push(t.raw);
    }
    if (words.length > 0) out.payee = words.join(' ');
  }

  // What was paid for: the words after a buying verb (or from the start), until a stop word, at most four. When the sentence starts
  // with the amount («10,000 دينار قيمة المشتريات»), the words after the amount are taken instead.
  const verbAt = tokens.findIndex((t) => BUY_VERBS.has(t.norm));
  const collect = (from: Token[]) => {
    const words: string[] = [];
    for (const t of from) {
      if (words.length === 0 && TITLE_FILLER.has(t.norm)) continue;
      if (isStop(t) || BUY_VERBS.has(t.norm) || words.length === 4) break;
      words.push(t.raw);
    }
    return words;
  };
  let titleWords = collect(tokens.slice(verbAt >= 0 ? verbAt + 1 : 0));
  if (titleWords.length === 0 && amount) {
    const after = tokens.slice(amount.end);
    const skipCurrency = after.findIndex((t) => !CURRENCY_WORDS.has(t.norm));
    titleWords = collect(skipCurrency >= 0 ? after.slice(skipCurrency) : []);
  }
  if (titleWords.length > 0) out.title = titleWords.join(' ');
  return out;
}
