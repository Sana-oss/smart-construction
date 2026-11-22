import { describe, expect, it } from 'vitest';
import { canWriteArea, isMemberRole, MAX_MEMBERS, MEMBER_ROLES, validateInvite, WRITE_AREAS } from './member-role';

describe('canWriteArea', () => {
  it('engineer: checklists, issues, concrete, photos, documents, tasks and the stock count', () => {
    for (const a of WRITE_AREAS) expect(canWriteArea('engineer', a)).toBe(true);
  });
  it('contractor: tasks, issues and photos only', () => {
    expect(WRITE_AREAS.filter((a) => canWriteArea('contractor', a))).toEqual(['issues', 'photos', 'tasks']);
    for (const a of ['checklists', 'concrete', 'documents', 'stock'] as const) expect(canWriteArea('contractor', a)).toBe(false);
  });
});

describe('roles and limits', () => {
  it('only engineer and contractor are offered; the limit is ten', () => {
    expect([...MEMBER_ROLES]).toEqual(['engineer', 'contractor']);
    expect(MAX_MEMBERS).toBe(10);
    for (const bad of ['editor', 'viewer', 'owner', '', 'Engineer', null, 3]) expect(isMemberRole(bad)).toBe(false);
  });
});

describe('validateInvite', () => {
  it('normalizes the phone and keeps the role; money is off unless asked', () => {
    expect(validateInvite({ phone: '0912345678', role: 'engineer' })).toEqual({
      ok: true,
      value: { phoneE164: '+218912345678', role: 'engineer', canSeeMoney: false },
    });
    expect(validateInvite({ phone: '٠٩١٢٣٤٥٦٧٨', role: 'contractor', canSeeMoney: true })).toEqual({
      ok: true,
      value: { phoneE164: '+218912345678', role: 'contractor', canSeeMoney: true },
    });
  });
  it('only an explicit true grants money', () => {
    const r = validateInvite({ phone: '0912345678', role: 'engineer', canSeeMoney: 'yes' as unknown as boolean });
    expect(r.ok && r.value.canSeeMoney).toBe(false);
  });
  it('says what is wrong: empty or wrong phone, missing or unknown role', () => {
    expect(validateInvite({ phone: '', role: 'engineer' })).toEqual({ ok: false, errors: ['phone_required'] });
    expect(validateInvite({ phone: '0961234567', role: 'engineer' })).toEqual({ ok: false, errors: ['phone_invalid'] });
    expect(validateInvite({ phone: '0912345678', role: 'editor' })).toEqual({ ok: false, errors: ['role_required'] });
    expect(validateInvite({ phone: '12', role: '' })).toEqual({ ok: false, errors: ['phone_invalid', 'role_required'] });
  });
});
