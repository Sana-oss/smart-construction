import { isIsoDate, isUuid, spokenDay, spokenPhase, spokenTokens, type SpokenToken } from '@/shared-kernel';
import { ISSUE_DESCRIPTION_MAX, ISSUE_LOCATION_MAX, ISSUE_RESPONSIBLE_MAX, ISSUE_SEVERITIES, ISSUE_TITLE_MAX, ISSUE_TITLE_MIN } from './issue';

// Voice fill-in of «تسجيل عيب» (S28.2; FR-QLT-06; owner's request of 6 Dec 2026, after the quick expense's «قل المصروف»).
// The user says «تشقق في جدار الحمام في الدور الأرضي، خطير، على المقاول»; a model (or, when none answers, the local reader below)
// PROPOSES values for the form's fields. Pure. Every value passes the same rules as a typed one (validateIssue); the phase is one of
// the project's; only empty fields are filled (the form's job). The priority is the owner's label, never an engineering judgement.

export const ISSUE_VOICE_FIELDS = ['title', 'location', 'description', 'responsible', 'severity', 'phaseId', 'dueOn'] as const;
export type IssueVoiceField = (typeof ISSUE_VOICE_FIELDS)[number];

export interface IssueVoiceProposal {
  values: Partial<Record<IssueVoiceField, string>>;
  dropped: IssueVoiceField[];
}

export interface IssueVoiceContext {
  phaseIds: readonly string[];
}

const clean = (v: unknown): string | null => {
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s === '' ? null : s;
};
const length = (s: string) => [...s].length;

/** Checks a raw object (the model's JSON or the local reader's). The due date is planned, so it may be after today. */
export function checkIssueVoice(raw: unknown, ctx: IssueVoiceContext): IssueVoiceProposal {
  const values: Partial<Record<IssueVoiceField, string>> = {};
  const dropped: IssueVoiceField[] = [];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { values, dropped };
  const r = raw as Record<string, unknown>;
  const take = (field: IssueVoiceField, check: (s: string) => string | null) => {
    const s = clean(r[field]);
    if (s === null) return;
    const ok = check(s);
    if (ok === null) dropped.push(field);
    else values[field] = ok;
  };
  take('title', (s) => (length(s) >= ISSUE_TITLE_MIN && length(s) <= ISSUE_TITLE_MAX ? s : null));
  take('location', (s) => (length(s) <= ISSUE_LOCATION_MAX ? s : null));
  take('description', (s) => (length(s) <= ISSUE_DESCRIPTION_MAX ? s : null));
  take('responsible', (s) => (length(s) <= ISSUE_RESPONSIBLE_MAX ? s : null));
  take('severity', (s) => ((ISSUE_SEVERITIES as readonly string[]).includes(s) ? s : null));
  take('phaseId', (s) => {
    const id = s.toLowerCase();
    return isUuid(id) && ctx.phaseIds.includes(id) ? id : null;
  });
  take('dueOn', (s) => (isIsoDate(s) ? s : null));
  return { values, dropped };
}

// ---- The local reader: the last resort when no model answers. ----

/** Words for the owner's priority label (normalized). A reading aid. */
const SEVERITY_WORDS: Record<'critical' | 'minor', string[]> = {
  critical: ['خطير', 'خطيره', 'عاجل', 'عاجله', 'ضروري', 'كبير', 'كبيره', 'عالي', 'عاليه'],
  minor: ['بسيط', 'بسيطه', 'خفيف', 'خفيفه', 'صغير', 'صغيره', 'منخفض', 'منخفضه'],
};
const PLACE_WORD = 'في';
// Normalized: «على» is «علي» once ى becomes ي.
const RESPONSIBLE_WORDS = new Set(['علي', 'المسؤول', 'يصلحه', 'يصلحها']);
const DUE_WORDS = new Set(['قبل', 'لين', 'لغايه', 'حتى']);
const STOP = new Set(['في', 'علي', 'مرحله', 'المرحله', 'المسؤول', 'يصلحه', 'يصلحها', 'قبل', 'لين', 'حتى', 'و', 'اليوم', 'بكره', 'غدا', 'بكرا']);
const isSeverity = (t: SpokenToken) => Object.values(SEVERITY_WORDS).some((ws) => ws.includes(t.norm.replace(/^و/, '')));

export interface IssueLocalContext {
  phases: readonly { id: string; name: string }[];
  today: string;
  tomorrow: string;
}

/** The sentence -> the raw fields (same keys as the model's answer). Pass the result to checkIssueVoice. */
export function readIssueLocally(said: string, ctx: IssueLocalContext): Record<string, string> {
  const tokens = spokenTokens(said);
  const text = tokens.map((t) => t.norm).join(' ');
  const out: Record<string, string> = {};
  if (tokens.length === 0) return out;

  // The whole sentence is the description: nothing said is lost.
  const description = tokens.map((t) => t.raw).join(' ');
  if ([...description].length <= ISSUE_DESCRIPTION_MAX) out.description = description;

  const stopAt = (from: number, max: number) => {
    const words: string[] = [];
    for (const t of tokens.slice(from)) {
      if (STOP.has(t.norm) || isSeverity(t) || words.length === max) break;
      words.push(t.raw.replace(/[،,.]+$/, ''));
    }
    return words;
  };

  // The title: the words before «في» (the place), at most six.
  const title = stopAt(0, 6);
  if (title.length > 0) out.title = title.join(' ');

  // The place: what follows the first «في», until a stop word, at most six words.
  const placeAt = tokens.findIndex((t) => t.norm === PLACE_WORD);
  if (placeAt >= 0) {
    const place = [tokens[placeAt + 1], ...tokens.slice(placeAt + 2)].filter(Boolean) as SpokenToken[];
    const words: string[] = [];
    for (const t of place) {
      if ((STOP.has(t.norm) && t.norm !== PLACE_WORD) || isSeverity(t) || words.length === 6) break;
      words.push(t.raw.replace(/[،,.]+$/, ''));
    }
    if (words.length > 0) out.location = words.join(' ');
  }

  // Who fixes it: the words after «على» or «المسؤول», at most three.
  const whoAt = tokens.findIndex((t) => RESPONSIBLE_WORDS.has(t.norm));
  if (whoAt >= 0) {
    const who = stopAt(whoAt + 1, 3);
    if (who.length > 0) out.responsible = who.join(' ');
  }

  for (const [severity, words] of Object.entries(SEVERITY_WORDS)) {
    if (tokens.some((t) => words.includes(t.norm.replace(/^و/, '')))) {
      out.severity = severity;
      break;
    }
  }

  const phaseId = spokenPhase(tokens, ctx.phases);
  if (phaseId) out.phaseId = phaseId;

  // The due date: «بكره/غدا» -> tomorrow, «اليوم» -> today, when said with «قبل/حتى» or alone.
  if (/(^| )(بكره|بكرا|غدا)( |$)/.test(text)) out.dueOn = ctx.tomorrow;
  else if (tokens.some((t) => DUE_WORDS.has(t.norm)) && spokenDay(text, ctx.today, ctx.today) === ctx.today) out.dueOn = ctx.today;
  return out;
}
