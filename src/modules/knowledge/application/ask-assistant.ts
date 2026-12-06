// Use case: one question to the assistant (3.6 slice 2; FR-KNW-03, FR-KNW-05). The facts sheet comes from the caller (the app composes
// it from the dashboard: rule R2, knowledge may not read finance or materials). The model only proposes text; checkAnswer decides
// whether it may be shown. Every question is logged in assistant_logs (owner's decision of 28 Nov 2026), whatever the outcome.

import {
  buildAssistantPrompt,
  checkAnswer,
  checkQuestion,
  NO_DATA_AR,
  OUT_OF_SCOPE_AR,
  type FactLine,
  type ScreenLink,
  type SourceNote,
} from '../domain/assistant';
import type { GuideScreen } from '../domain/app-guide';
import type { KbEntry } from '../domain/phase-guide';

export type ModelResult = { ok: true; text: string; provider?: number; model?: string } | { ok: false; reason: 'quota' | 'unavailable' | 'not_configured' };

export type LogOutcome = 'answered' | 'no_approved_info' | 'refused' | 'unavailable' | 'limited';

export interface AssistantLogRow {
  projectId: string;
  question: string;
  answer: string | null;
  kbEntryIds: string[];
  provider: number | null;
  model: string | null;
  outcome: LogOutcome;
}

export interface AssistantDeps {
  /** The entries the user may read (RLS): approved ones and, since 0058 (D16), drafts that name their source. */
  listEntries(): Promise<KbEntry[]>;
  /** One answer from the model chain; `accept` refuses an unusable answer so the next model is tried. */
  ask(prompt: { system: string; user: string }, accept: (text: string) => boolean): Promise<ModelResult>;
  /** Writes the review log (best effort: a failed log never hides the answer). */
  log(row: AssistantLogRow): Promise<void>;
}

export type AssistantReply =
  | { kind: 'invalid'; error: 'too_short' | 'too_long' }
  | {
      kind: 'answered';
      question: string;
      answer: string;
      cited: { entryId: string; title: string; citation: SourceNote }[];
      /** «افتح» links to app screens (the app guide, 2 Dec 2026): built from the screens the app gave, never from the model's text. */
      screens: ScreenLink[];
    }
  /** No model gave a usable answer: the screen says so and shows the facts sheet plainly (owner's decision). */
  | { kind: 'unavailable'; question: string; reason: 'limited' | 'unavailable'; facts: FactLine[] };

export async function askAssistant(
  deps: AssistantDeps,
  /** `screens`: the app screens this user may open (already filtered by access and flags); none = no app guide. */
  /** `references`: more unreviewed content the app composed (the trade packs, D16), shaped as draft entries with a source. */
  input: { projectId: string; question: string; facts: FactLine[]; screens?: GuideScreen[]; references?: KbEntry[] },
): Promise<AssistantReply> {
  const q = checkQuestion(input.question);
  if (!q.ok) return { kind: 'invalid', error: q.error };
  const question = q.question;

  let kb: KbEntry[] = [];
  try {
    kb = await deps.listEntries();
  } catch {
    kb = []; // the facts alone can still answer a money or phase question
  }
  const kbIds = new Set(kb.map((e) => e.id));
  const entries = [...kb, ...(input.references ?? [])];

  const screens = input.screens ?? [];
  const prompt = buildAssistantPrompt(input.facts, entries, question, screens);
  const r = await deps.ask(prompt, (text) => checkAnswer(text, input.facts, entries, question, screens).ok);
  const checked = r.ok ? checkAnswer(r.text, input.facts, entries, question, screens) : null;

  let reply: AssistantReply;
  let row: AssistantLogRow;
  if (r.ok && checked?.ok) {
    const outcome: LogOutcome = checked.answer.includes(OUT_OF_SCOPE_AR) ? 'refused' : checked.answer.includes(NO_DATA_AR) ? 'no_approved_info' : 'answered';
    reply = { kind: 'answered', question, answer: checked.answer, cited: checked.cited, screens: checked.screens };
    row = {
      projectId: input.projectId,
      question,
      answer: checked.answer,
      // kb_entry_ids is uuid[] of kb_entries (0042): a cited trade pack (an app reference) is not logged there.
      kbEntryIds: checked.cited.map((c) => c.entryId).filter((id) => kbIds.has(id)),
      provider: r.provider ?? null,
      model: r.model ?? null,
      outcome,
    };
  } else {
    const reason = !r.ok && r.reason === 'quota' ? 'limited' : 'unavailable';
    reply = { kind: 'unavailable', question, reason, facts: input.facts };
    row = { projectId: input.projectId, question, answer: null, kbEntryIds: [], provider: null, model: null, outcome: reason };
  }

  try {
    await deps.log(row);
  } catch {
    // FR-KNW-05 is a review record; the owner still gets the answer. The infra logs the failure (without the text).
  }
  return reply;
}
