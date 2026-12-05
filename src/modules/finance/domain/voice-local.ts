import {
  CURRENCY_WORDS,
  normalizeArabic,
  numberRuns,
  numberWord,
  spokenDay,
  spokenPhase,
  spokenTokens,
  stripInvisible,
  type NumberRun,
  type SpokenToken,
} from '@/shared-kernel';

// The LOCAL reader of the voice fill-in: the last resort when every AI provider fails (owner's decision of 27 Nov 2026: «the
// experience must never stop»). Pure rules, no network: it reads a sentence like «اشتريت حديد بأربع آلاف وخمسمية من مورد الأمل
// اليوم» into the same raw shape the model returns, and checkVoiceProposal checks it like any proposal. It fills less than a model
// (it only knows the words below) but it never fails; what it cannot read stays empty for the owner to type.
// The keyword lists say what a word usually means on a Libyan site; they are a reading aid, not engineering content.

// The number words, the normalisation and the phase and day rules live in shared-kernel/spoken-arabic.ts (6 Dec 2026), shared
// with the other forms' local readers. Re-exported here for this module's existing users.
export { normalizeArabic, stripInvisible };

const BUY_VERBS = new Set(['اشتريت', 'اشترينا', 'شريت', 'شرينا', 'دفعت', 'دفعنا', 'خلصت', 'خلصنا', 'جبت', 'جبنا', 'صرفت', 'صرفنا']);
// Normalized forms: «على» is «علي» once ى becomes ي (normalizeArabic), so it is listed that way (fix of 6 Dec 2026).
const STOP_AFTER_TITLE = new Set(['من', 'ب', 'في', 'علي', 'اليوم', 'امس', 'دينار', 'لل', 'حق']);
/** Words that only introduce the thing paid for («قيمة المشتريات» -> المشتريات, «ثمن حديد» -> حديد). */
const TITLE_FILLER = new Set(['قيمه', 'ثمن', 'مبلغ', 'سعر', 'تكلفه', 'كلفه', 'دفعه']);

/** What a word usually means (decided by the owner's examples; easy to extend). */
const TYPE_WORDS: Record<'materials' | 'labor' | 'services', string[]> = {
  materials: ['مشتريات', 'حديد', 'اسمنت', 'سمنت', 'بلوك', 'طوب', 'رمل', 'حصي', 'حصمه', 'خشب', 'سيراميك', 'بلاط', 'دهان', 'مواسير', 'اسلاك', 'جبس', 'مواد'],
  labor: ['عمال', 'عامل', 'يوميه', 'يوميات', 'بناي', 'بناء', 'سباك', 'كهربائي', 'نجار', 'حداد', 'مقاول', 'اجره عامل', 'عماله'],
  services: ['نقل', 'شحن', 'ايجار', 'كري', 'كراء', 'رسوم', 'تصميم', 'خدمه', 'خدمات'],
};

type Token = SpokenToken;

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
  const tokens: Token[] = spokenTokens(said);
  const text = tokens.map((t) => t.norm).join(' ');
  const out: Record<string, string> = {};

  const runs = numberRuns(tokens);
  const amount = amountRun(tokens, runs);
  if (amount) out.amount = amount.value;

  // The date: «اليوم» or «امس» (not «اول امس», which this reader does not know).
  const day = spokenDay(text, ctx.today, ctx.yesterday);
  if (day) out.paidOn = day;

  // The type: the first kind whose word appears.
  for (const [type, words] of Object.entries(TYPE_WORDS)) {
    if (words.some((w) => text.includes(w))) {
      out.expenseType = type;
      break;
    }
  }

  // The phase: the longest phase name said in full; else a distinctive word of one name («المباني» for «المباني والتأسيسات»), when
  // it points to exactly one phase (owner's report of 28 Nov 2026: the phase never changed).
  const phaseId = spokenPhase(tokens, ctx.phases);
  if (phaseId) out.phaseId = phaseId;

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
