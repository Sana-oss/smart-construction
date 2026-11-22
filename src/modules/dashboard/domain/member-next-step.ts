import { nextStep, type NextStepPhase, type NextStepTask } from './next-step';

// «الخطوة التالية» for a MEMBER (an engineer or a contractor without money; decision D11, slice 3). The owner's steps are about expenses
// and dates (record an expense, set the phase dates): not a member's. A member is shown only what concerns the work: a phase running late,
// or a task past its due date. Otherwise nothing is urgent. Pure; reuses the owner's order so the two cannot disagree.

export type MemberNextStep =
  | { kind: 'late_phase'; phaseId: string; phaseName: string }
  | { kind: 'overdue_task'; phaseId: string | null; taskTitle: string }
  | { kind: 'none' };

export function memberNextStep(input: { phases: readonly NextStepPhase[]; tasks: readonly NextStepTask[]; today: string }): MemberNextStep {
  // expensesRecorded: true skips the owner's «first expense» step, which is not a member's.
  const step = nextStep({ ...input, expensesRecorded: true });
  if (step.kind === 'late_phase' || step.kind === 'overdue_task') return step;
  return { kind: 'none' };
}
