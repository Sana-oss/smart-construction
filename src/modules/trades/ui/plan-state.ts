import type { PlanField } from '../domain/plan';

export interface PlanFormState {
  formError?: string;
  fieldErrors?: Partial<Record<PlanField, string>>;
  values?: Partial<Record<PlanField, string>>;
}
