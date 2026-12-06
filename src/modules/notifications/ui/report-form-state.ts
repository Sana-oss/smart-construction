/** The state of the weekly report form after a submit. The Server Action is in src/app/weekly-report/actions.ts (it needs the project). */
export interface ReportFormState {
  fieldErrors?: Partial<Record<'email' | 'weekday', string>>;
  formError?: string;
  saved?: boolean;
  /** What the owner typed, sent back after an error (React resets a form after its action). */
  values?: { enabled: boolean; email: string; weekday: string; taskAlerts: boolean; paymentAlerts: boolean };
}
