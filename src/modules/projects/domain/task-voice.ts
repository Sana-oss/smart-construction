import { checkWithValidator, type SpokenFormSpec, type SpokenProposal } from '@/shared-kernel';
import { validateNewTask } from './tasks';

// Voice fill-in of «مهمة جديدة» in a phase's schedule (FR-PRJ-04; owner's request of 6 Dec 2026). Pure. The title and its due
// date; the check is the form's own validator.

export const TASK_VOICE_FIELDS = ['title', 'dueDate'] as const;
export type TaskVoiceField = (typeof TASK_VOICE_FIELDS)[number];

/** «لازم نجيب الحديد قبل بكره»: the task, and «بكره/اليوم» as the due date. */
export const TASK_SPOKEN: SpokenFormSpec = {
  day: { field: 'dueDate', future: true },
  title: { field: 'title', skip: ['لازم', 'لازمنا', 'نبي', 'نبو', 'نبوا', 'مهمه', 'سجل', 'ذكرني'] },
  stop: ['قبل', 'لين', 'حتى', 'لغايه', 'موعدها', 'يوم'],
};

export function checkTaskVoice(raw: unknown): SpokenProposal<TaskVoiceField> {
  return checkWithValidator(raw, TASK_VOICE_FIELDS, (v) => {
    const r = validateNewTask(v);
    return r.ok ? [] : r.errors;
  });
}
