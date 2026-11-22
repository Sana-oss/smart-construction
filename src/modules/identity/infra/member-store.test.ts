import { describe, expect, it } from 'vitest';
import { memberFailure, toMemberRow } from './supabase-member-store';

describe('memberFailure', () => {
  it('names what the database said', () => {
    expect(memberFailure({ code: 'P0002' })).toBe('no_account');
    expect(memberFailure({ code: '23505' })).toBe('already_member');
    expect(memberFailure({ code: '23514' })).toBe('is_owner');
    expect(memberFailure({ code: '54000' })).toBe('too_many');
    expect(memberFailure({ code: '42501' })).toBe('not_allowed');
    expect(memberFailure({ code: '08006' })).toBe('unavailable');
    expect(memberFailure({})).toBe('unavailable');
  });
});

describe('toMemberRow', () => {
  it('keeps the name, the role and the flag; an unknown role is the least one', () => {
    const base = { user_id: 'u', full_name: 'م. أحمد', can_see_money: true, created_at: '2026-11-22T00:00:00Z' };
    expect(toMemberRow({ ...base, role: 'engineer' })).toEqual({ userId: 'u', fullName: 'م. أحمد', role: 'engineer', canSeeMoney: true, createdAt: '2026-11-22T00:00:00Z' });
    expect(toMemberRow({ ...base, role: 'owner?' }).role).toBe('viewer');
    expect(toMemberRow({ ...base, role: 'contractor', can_see_money: false }).canSeeMoney).toBe(false);
  });
});
