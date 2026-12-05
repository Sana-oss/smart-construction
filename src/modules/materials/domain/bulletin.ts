// Reading a price bulletin line by line (FR-MAT-13; slice 4 of docs/forecast_plan.md; owner's choice of 5 Dec 2026: a plain text
// reader, not a language model, so it never invents a number and every reading can be explained line by line). Pure: no network,
// no database.
//
// A bulletin post is lines such as «حديد 12 مصراتة = 560» or «🔴 قزة زليتن الغرفة 180 دينار». A line is read only when:
//   1. exactly ONE material of the market list matches it: every word and number of the material's name is in the line
//      (spelling differences of alef, taa marbuta and «ال» are ignored); two matches, or none, and the line is left;
//   2. after the material's own numbers are taken out, exactly ONE number is left: that is the price;
//   3. the line does not say «غير متوفر».
// Anything else is left out: a reviewer approves every reading before it becomes a price (FR-MAT-12, FR-MAT-14).
// The unit is the material's own (the market list was written from these bulletins, 0053); the reviewer sees the line as written.

export interface BulletinPost {
  /** The post's date, YYYY-MM-DD. */
  date: string;
  text: string;
}

export interface BulletinReading {
  material: string;
  /** The price as written, a decimal string above zero. */
  priceLyd: string;
  observedOn: string;
  /** The line as the bulletin wrote it, trimmed: shown to the reviewer. */
  line: string;
}

const NUMBER = /\d+(?:\.\d+)?/g;

/** Eastern Arabic digits and the Arabic decimal separator to plain ones. */
function plainDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/٫/g, '.');
}

/** One spelling for the letters bulletins write in several ways, and no «ال» at the start of a word. */
function normalWord(w: string): string {
  const s = w.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ـ/g, '');
  return s.length > 3 && s.startsWith('ال') ? s.slice(2) : s;
}

interface Tokens {
  words: Set<string>;
  numbers: string[];
}

function tokens(text: string): Tokens {
  const s = plainDigits(text);
  const numbers = (s.match(NUMBER) ?? []).map((n) => String(Number(n)));
  const words = new Set(
    s
      .replace(NUMBER, ' ')
      .split(/[^ء-يـa-zA-Z]+/)
      .filter((w) => w.length > 0)
      .map(normalWord),
  );
  return { words, numbers };
}

function matches(material: Tokens, line: Tokens): boolean {
  if (![...material.words].every((w) => line.words.has(w))) return false;
  const left = [...line.numbers];
  for (const n of material.numbers) {
    const i = left.indexOf(n);
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

/** The price left in a line once the material's own numbers are taken out, or null when not exactly one is left. */
function priceIn(material: Tokens, line: Tokens): string | null {
  const left = [...line.numbers];
  for (const n of material.numbers) left.splice(left.indexOf(n), 1);
  if (left.length !== 1) return null;
  return Number(left[0]) > 0 ? left[0]! : null;
}

const UNAVAILABLE = /غير\s*متوفر/;

/** Reads one line against the market list: the material and its price, or null (see the rules above). */
export function readBulletinLine(line: string, materials: readonly string[]): { material: string; priceLyd: string } | null {
  if (UNAVAILABLE.test(line)) return null;
  const lineTokens = tokens(line);
  const found = materials.filter((m) => matches(tokens(m), lineTokens));
  if (found.length !== 1) return null;
  const price = priceIn(tokens(found[0]!), lineTokens);
  return price === null ? null : { material: found[0]!, priceLyd: price };
}

/** Every reading of the posts dated from `since` to `today` (both included), in their order. Same material, price and day once. */
export function readBulletins(
  posts: readonly BulletinPost[],
  materials: readonly string[],
  window: { since: string; today: string },
): BulletinReading[] {
  const out: BulletinReading[] = [];
  const seen = new Set<string>();
  for (const post of posts) {
    if (post.date < window.since || post.date > window.today) continue;
    for (const raw of post.text.split('\n')) {
      const line = raw.replace(/\s+/g, ' ').trim();
      if (line === '') continue;
      const r = readBulletinLine(line, materials);
      if (r === null) continue;
      const key = `${r.material}|${r.priceLyd}|${post.date}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...r, observedOn: post.date, line });
    }
  }
  return out;
}

/** The latest reading of each material (the page posts almost daily; a reviewer approves one price a material a week, not seven).
 *  Of two readings on the same latest day, the first in the page's order is kept. */
export function latestPerMaterial(readings: readonly BulletinReading[]): BulletinReading[] {
  const best = new Map<string, BulletinReading>();
  for (const r of readings) {
    const kept = best.get(r.material);
    if (!kept || r.observedOn > kept.observedOn) best.set(r.material, r);
  }
  return [...best.values()];
}
