import { describe, expect, it } from 'vitest';
import { memberNextStep } from './member-next-step';

const today = '2026-11-22';
const phase = (over: Record<string, unknown>) => ({
  id: 'p1', name: 'الهيكل', position: 1, status: 'in_progress', plannedStart: null, plannedEnd: null, actualStart: null, actualEnd: null, ...over,
}) as never;

describe('memberNextStep', () => {
  it('nothing urgent: none (never an expense, never «set the dates»)', () => {
    expect(memberNextStep({ phases: [phase({})], tasks: [], today })).toEqual({ kind: 'none' });
    expect(memberNextStep({ phases: [], tasks: [], today })).toEqual({ kind: 'none' });
  });
  it('a phase running late comes first', () => {
    const late = phase({ plannedStart: '2026-10-01', plannedEnd: '2026-11-10' });
    expect(memberNextStep({ phases: [late], tasks: [], today })).toEqual({ kind: 'late_phase', phaseId: 'p1', phaseName: 'الهيكل' });
  });
  it('then a task past its due date', () => {
    const task = { phaseId: 'p1', title: 'صب الأعمدة', status: 'todo', dueDate: '2026-11-01' } as never;
    expect(memberNextStep({ phases: [phase({})], tasks: [task], today })).toEqual({ kind: 'overdue_task', phaseId: 'p1', taskTitle: 'صب الأعمدة' });
  });
});
