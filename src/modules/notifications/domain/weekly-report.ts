// The weekly report's settings (3.21 «التقرير الأسبوعي», FR-NTF-01/03; owner's decisions of 22 Nov 2026). Pure rules.
// The report itself is computed by the database (weekly_report_v, migration 0037) and carried by n8n; n8n computes nothing (R5, R7).

/** Days of the week, from Saturday (the Libyan week). Stored as these codes; the database maps them to the day in Africa/Tripoli. */
export const WEEKDAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'] as const;
export type Weekday = (typeof WEEKDAYS)[number];
export const DEFAULT_WEEKDAY: Weekday = 'fri';
export const EMAIL_MAX = 254;

export type ReportSettingsField = 'email' | 'weekday';
export type ReportSettingsError =
  | { field: 'email'; code: 'required' | 'invalid' | 'too_long' }
  | { field: 'weekday'; code: 'invalid' };

export interface ReportSettingsInput {
  enabled: boolean;
  email: string;
  weekday: string;
  /** The daily alerts (D18, 0059); absent = off. */
  taskAlerts?: boolean;
  paymentAlerts?: boolean;
}

export interface ReportSettings {
  enabled: boolean;
  /** Lower-case, trimmed; null when none was given (allowed only while the report is off). */
  email: string | null;
  weekday: Weekday;
  /** Daily mail: unfinished tasks due within 3 days or overdue (FR-NTF-06). */
  taskAlerts: boolean;
  /** Daily mail: unpaid obligations due within 3 days or overdue (FR-NTF-07). */
  paymentAlerts: boolean;
}

export function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'string' && (WEEKDAYS as readonly string[]).includes(value);
}

// One @, something before it, a dot in the part after it, no spaces. Deliberately plain: the real check is the mail reaching the owner.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks the owner's answers. An email is required only when the report or an alert is switched on (they share it). */
export function validateReportSettings(input: ReportSettingsInput): { ok: true; value: ReportSettings } | { ok: false; errors: ReportSettingsError[] } {
  const errors: ReportSettingsError[] = [];
  const email = input.email.trim().toLowerCase();
  if (email === '') {
    if (input.enabled === true || input.taskAlerts === true || input.paymentAlerts === true) errors.push({ field: 'email', code: 'required' });
  } else if (email.length > EMAIL_MAX) {
    errors.push({ field: 'email', code: 'too_long' });
  } else if (!EMAIL.test(email)) {
    errors.push({ field: 'email', code: 'invalid' });
  }
  if (!isWeekday(input.weekday)) errors.push({ field: 'weekday', code: 'invalid' });
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      enabled: input.enabled === true,
      email: email === '' ? null : email,
      weekday: input.weekday as Weekday,
      taskAlerts: input.taskAlerts === true,
      paymentAlerts: input.paymentAlerts === true,
    },
  };
}
