import { describe, expect, it } from 'vitest';
import { canAddProject, chooseProject, isProjectId, MAX_ACTIVE_PROJECTS } from './project-choice';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

describe('chooseProject', () => {
  it('no active project: the wizard', () => {
    expect(chooseProject([], null)).toEqual({ kind: 'none' });
    expect(chooseProject([], A)).toEqual({ kind: 'none' });
  });
  it('one project: it, with or without a saved choice', () => {
    expect(chooseProject([A], null)).toEqual({ kind: 'use', id: A });
    expect(chooseProject([A], B)).toEqual({ kind: 'use', id: A });
  });
  it('several projects: the saved one if it is among them', () => {
    expect(chooseProject([A, B], B)).toEqual({ kind: 'use', id: B });
  });
  it('several projects and no valid saved choice: the owner picks', () => {
    expect(chooseProject([A, B], null)).toEqual({ kind: 'pick' });
    expect(chooseProject([A, B], '33333333-3333-4333-8333-333333333333')).toEqual({ kind: 'pick' });
  });
});

describe('canAddProject', () => {
  it('allows up to the limit and no more', () => {
    expect(MAX_ACTIVE_PROJECTS).toBe(5);
    expect(canAddProject(0)).toBe(true);
    expect(canAddProject(4)).toBe(true);
    expect(canAddProject(5)).toBe(false);
    expect(canAddProject(6)).toBe(false);
  });
});

describe('isProjectId', () => {
  it('accepts a uuid and refuses anything else', () => {
    expect(isProjectId(A)).toBe(true);
    for (const v of ['', 'abc', A + 'x', `${A};drop`, null, undefined, 5]) expect(isProjectId(v)).toBe(false);
  });
});
