import { isIsoDate, isUuid, readMoneyInput, toDb } from '@/shared-kernel';
import { isCurrency } from './currency';
import { EXPENSE_PAYEE_MAX, EXPENSE_TITLE_MAX, EXPENSE_TITLE_MIN, EXPENSE_TYPES } from './expense';

// Voice fill-in for the quick expense (owner's decisions of 27 Nov 2026, change register: «the most important feature»).
// The owner speaks («اشتريت حديد بأربعة آلاف دينار من مورد الأمل اليوم»); a language model PROPOSES values for the form's fields.
// Pure: no React, no network. This file decides what of a proposal may reach the form:
//   * every value is checked with the same rules as a typed one (an amount the domain would refuse never reaches the form);
//   * the phase must be one of the project's phases (by id, from the list the model was given), the type one of the three;
//   * only fields the owner has not touched are filled: what the owner typed or chose is never changed;
//   * the model never computes: it only copies what was said (rule R5). A foreign currency proposes the ORIGINAL amount; the LYD
//     amount is then the form's own original × rate, never the model's.
// Nothing is saved from here: the owner reviews the marked fields and presses «حفظ المصروف».

/** The fields a proposal may fill. The rate is never proposed: it is the owner's own reference rate (3.18). */
export const VOICE_FIELDS = ['title', 'amount', 'expenseType', 'phaseId', 'payee', 'paidOn', 'currency', 'originalAmount'] as const;
export type VoiceField = (typeof VOICE_FIELDS)[number];

export interface VoiceContext {
  /** The project's phases the form offers (the model gets the same list). */
  phaseIds: readonly string[];
  /** Today in Libya, "YYYY-MM-DD": a date after it is refused, as on the form. */
  today: string;
}

export interface VoiceProposal {
  /** Values that passed the form's rules, as the form takes them (text). */
  values: Partial<Record<VoiceField, string>>;
  /** Fields the model gave but that failed the rules (dropped, never shown as filled). */
  dropped: VoiceField[];
  /**
   * A date that was said and understood but is after today («1/1/2027»): not filled (an expense is recorded on the day it was paid,
   * as on the form), and said apart from «not understood» so the owner knows why (owner's report of 28 Nov 2026).
   */
  futureDate?: string;
}

const clean = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s === '' ? null : s;
};
const length = (s: string) => [...s].length;

/** A positive amount as the form takes it (canonical decimal text), or null. */
function amountOf(v: unknown): string | null {
  const s = clean(v);
  if (s === null) return null;
  const r = readMoneyInput(s);
  return r.ok ? toDb(r.value).replace(/\.?0+$/, '') : null;
}

/**
 * Checks what the model returned. `raw` is the parsed JSON object (anything else gives an empty proposal). Unknown keys are
 * ignored; empty or null values are «not said» (neither filled nor dropped).
 */
export function checkVoiceProposal(raw: unknown, ctx: VoiceContext): VoiceProposal {
  const values: Partial<Record<VoiceField, string>> = {};
  const dropped: VoiceField[] = [];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { values, dropped };
  const r = { ...(raw as Record<string, unknown>) };
  const take = (field: VoiceField, check: (s: string) => string | null) => {
    const s = clean(r[field]);
    if (s === null) return;
    const ok = check(s);
    if (ok === null) dropped.push(field);
    else values[field] = ok;
  };

  take('title', (s) => (length(s) >= EXPENSE_TITLE_MIN && length(s) <= EXPENSE_TITLE_MAX ? s : null));
  take('expenseType', (s) => ((EXPENSE_TYPES as readonly string[]).includes(s) ? s : null));
  take('phaseId', (s) => {
    const id = s.toLowerCase();
    return isUuid(id) && ctx.phaseIds.includes(id) ? id : null;
  });
  take('payee', (s) => (length(s) <= EXPENSE_PAYEE_MAX ? s : null));
  let futureDate: string | undefined;
  const said = clean(r.paidOn);
  if (said !== null && isIsoDate(said) && said > ctx.today) {
    futureDate = said;
    delete r.paidOn;
  }
  take('paidOn', (s) => (isIsoDate(s) && s <= ctx.today ? s : null));
  take('currency', (s) => (isCurrency(s.toUpperCase()) ? s.toUpperCase() : null));
  take('originalAmount', (s) => amountOf(s));
  take('amount', (s) => amountOf(s));

  // A foreign currency: the LYD amount is the form's original × rate, never a number the model gave.
  if (values.currency) {
    delete values.amount;
    if (!values.originalAmount) delete values.currency; // a currency with no amount in it says nothing usable
  } else {
    delete values.originalAmount;
  }
  return futureDate ? { values, dropped, futureDate } : { values, dropped };
}

/**
 * What the form fills: the proposal's values for the fields the owner has not touched. `touched` = fields the owner typed in or
 * changed (a field still at the form's default, like today's date or the current phase, is not touched).
 */
export function fillUntouched(proposal: VoiceProposal, touched: readonly VoiceField[]): Partial<Record<VoiceField, string>> {
  const out: Partial<Record<VoiceField, string>> = {};
  for (const f of VOICE_FIELDS) {
    const v = proposal.values[f];
    if (v !== undefined && !touched.includes(f)) out[f] = v;
  }
  return out;
}
