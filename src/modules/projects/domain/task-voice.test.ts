import { describe, expect, it } from 'vitest';
import { readSpokenForm } from '@/shared-kernel';
import { checkTaskVoice, TASK_SPOKEN } from './task-voice';

const ctx = { phases: [], today: '2026-12-06', yesterday: '2026-12-05', tomorrow: '2026-12-07' };

describe('task by voice', () => {
  it('the task and «بكره» as its due date', () => {
    const raw = readSpokenForm('لازم نجيب الحديد قبل بكره', TASK_SPOKEN, ctx);
    expect(raw).toEqual({ dueDate: '2026-12-07', title: 'نجيب الحديد' });
    expect(checkTaskVoice(raw)).toEqual({ values: raw, dropped: [] });
  });

  it('a one-letter title is refused, as when typed', () => {
    expect(checkTaskVoice({ title: 'ح' }).dropped).toEqual(['title']);
  });
});
