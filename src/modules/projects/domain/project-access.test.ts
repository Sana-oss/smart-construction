import { describe, expect, it } from 'vitest';
import { projectAccess } from './project-access';

describe('projectAccess', () => {
  it('the owner sees and writes everything', () => {
    expect(projectAccess('owner', true)).toEqual({ role: 'owner', isOwner: true, canSeeMoney: true, canWriteMoney: true });
    expect(projectAccess('owner', false).canSeeMoney).toBe(true);
  });
  it('an engineer or a contractor sees money only when the owner allowed it, and never writes it', () => {
    for (const role of ['engineer', 'contractor']) {
      expect(projectAccess(role, false)).toEqual({ role, isOwner: false, canSeeMoney: false, canWriteMoney: false });
      expect(projectAccess(role, true)).toEqual({ role, isOwner: false, canSeeMoney: true, canWriteMoney: false });
    }
  });
  it('the old roles keep what they had: the editor writes, the viewer reads money', () => {
    expect(projectAccess('editor', false)).toMatchObject({ canSeeMoney: true, canWriteMoney: true, isOwner: false });
    expect(projectAccess('viewer', false)).toMatchObject({ canSeeMoney: true, canWriteMoney: false });
  });
  it('an unknown role is the least: no money, no writing', () => {
    expect(projectAccess('admin', false)).toMatchObject({ role: 'viewer', canSeeMoney: false, canWriteMoney: false });
    expect(projectAccess(null, false)).toMatchObject({ canSeeMoney: false, canWriteMoney: false });
  });
  it('only an explicit true grants money', () => {
    expect(projectAccess('engineer', 'yes' as unknown as boolean).canSeeMoney).toBe(false);
  });
});
