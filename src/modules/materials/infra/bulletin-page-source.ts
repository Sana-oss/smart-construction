import type { BulletinPost } from '../domain/bulletin';
import type { BulletinSource } from '../application/suggest-market-prices';

// Reads an allowed bulletin page (FR-MAT-13). SERVER ONLY. One plain GET a week per page, with a name that says what it is, after
// checking the site's robots.txt: a page robots.txt disallows is not read (plan q18). No sign-in, no cookies, nothing about users.
// Two page formats: hardware1000.com's posts (one <article> per post, its date in <h5> DD/MM/YYYY, its text in the next <p>), and a
// trader's «أسعار اليوم» table (alqmati.com: <table class="… price-table">, a row per product: name, unit, price).
const USER_AGENT = 'RakeezaPriceAgent/1.0 (weekly, read-only; graduation project)';
const TIMEOUT_MS = 20_000;

/** Whether robots.txt lets any robot («User-agent: *») read the path. Only the «*» group counts; «*» and «$» in rules are honoured. */
export function robotsAllows(robotsTxt: string, path: string): boolean {
  let inStar = false;
  let lastWasAgent = false;
  const disallow: string[] = [];
  const allow: string[] = [];
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1]!.toLowerCase();
    const value = m[2]!.trim();
    if (key === 'user-agent') {
      inStar = lastWasAgent ? inStar || value === '*' : value === '*';
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!inStar || value === '') continue;
    if (key === 'disallow') disallow.push(value);
    if (key === 'allow') allow.push(value);
  }
  const toRegex = (rule: string) => {
    const end = rule.endsWith('$');
    const body = (end ? rule.slice(0, -1) : rule).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${body}${end ? '$' : ''}`);
  };
  const longest = (rules: string[]) => Math.max(-1, ...rules.filter((r) => toRegex(r).test(path)).map((r) => r.length));
  return longest(allow) >= longest(disallow);
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[e.toLowerCase()] ?? whole;
  });
}

/** The posts of a hardware1000.com page: each article's date and text (lines kept). A post with no readable date is left out. */
export function parseBulletinPage(html: string): BulletinPost[] {
  const posts: BulletinPost[] = [];
  for (const article of html.split(/<article\b/i).slice(1)) {
    const date = /<h5[^>]*>\s*(\d{2})\/(\d{2})\/(\d{4})\s*<\/h5>/i.exec(article);
    if (!date) continue;
    const after = article.slice(date.index + date[0].length);
    const body = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(after);
    if (!body) continue;
    const text = decodeEntities(body[1]!.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''));
    posts.push({ date: `${date[3]}-${date[2]}-${date[1]}`, text });
  }
  return posts;
}

const cellText = (cell: string) => decodeEntities(cell.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** A trader's undated price table as one list of `today` (the day the agent reads it): a line «name | unit | price» per product
 *  row; group heading rows (<th>) and any other table are left out. No table, no list. */
export function parsePriceListPage(html: string, today: string): BulletinPost[] {
  const table = /<table\b[^>]*\bclass="[^"]*\bprice-table\b[^"]*"[^>]*>([\s\S]*?)<\/table>/i.exec(html);
  if (!table) return [];
  const lines: string[] = [];
  for (const row of table[1]!.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? []) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => cellText(m[1]!));
    if (cells.length >= 3) lines.push(cells.slice(0, 3).join(' | '));
  }
  return lines.length === 0 ? [] : [{ date: today, text: lines.join('\n') }];
}

async function getText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,text/plain' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
      redirect: 'follow',
    });
    if (!res.ok) {
      // Only the address and the status go to the server log: no page content, no secret.
      console.warn(`[price-agent] ${url} answered ${res.status}`);
      return null;
    }
    return await res.text();
  } catch (e) {
    console.warn(`[price-agent] ${url} could not be fetched: ${e instanceof Error ? e.name : 'error'}`);
    return null;
  }
}

export const bulletinPageSource = (): BulletinSource => ({
  async fetchPosts(bulletinPage, today) {
    const url = bulletinPage.url;
    const page = new URL(url);
    const robots = await getText(`${page.origin}/robots.txt`);
    // To stay on the safe side, a page is read only when robots.txt answered and allows it.
    if (robots === null) return null;
    if (!robotsAllows(robots, page.pathname)) {
      console.warn(`[price-agent] robots.txt disallows ${page.pathname}`);
      return null;
    }
    const html = await getText(url);
    if (html === null) return null;
    const posts = bulletinPage.kind === 'price-list' ? parsePriceListPage(html, today) : parseBulletinPage(html);
    // A page that answers but holds no dated post (a challenge page, or a changed layout) is said in the log.
    if (posts.length === 0) console.warn(`[price-agent] ${url} answered but no dated post was found`);
    return posts;
  },
});
