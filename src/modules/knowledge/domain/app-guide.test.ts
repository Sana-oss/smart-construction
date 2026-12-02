import { describe, expect, it } from 'vitest';
import { isInternalPath, SCREENS_MAX, usableScreens, visibleScreens, type GuideScreen } from './app-guide';

const screen = (over: Partial<GuideScreen> = {}): GuideScreen => ({
  id: 'S14.1',
  title: 'مصروف سريع',
  does: 'تسجيل مصروف جديد',
  path: '/expenses/new',
  access: 'member',
  flag: null,
  ...over,
});

const owner = { canSeeMoney: true, canWriteMoney: true, isOwner: true };
const memberWithMoney = { canSeeMoney: true, canWriteMoney: false, isOwner: false };
const memberNoMoney = { canSeeMoney: false, canWriteMoney: false, isOwner: false };
const editor = { canSeeMoney: true, canWriteMoney: true, isOwner: false };

describe('isInternalPath', () => {
  it('accepts a path of this app only', () => {
    expect(isInternalPath('/expenses/new')).toBe(true);
    expect(isInternalPath('/guide?phase=1')).toBe(true);
  });
  it('refuses another site, a protocol-relative address and spaces', () => {
    expect(isInternalPath('https://example.com')).toBe(false);
    expect(isInternalPath('//example.com')).toBe(false);
    expect(isInternalPath('/a b')).toBe(false);
    expect(isInternalPath('')).toBe(false);
  });
});

describe('visibleScreens', () => {
  const all = [
    screen({ id: 'home', access: 'member' }),
    screen({ id: 'money', access: 'money' }),
    screen({ id: 'owner', access: 'owner' }),
    screen({ id: 'flagged', flag: 'trades' }),
    screen({ id: 'write', access: 'write' }),
  ];

  it('shows the owner everything whose flag is on', () => {
    expect(visibleScreens(all, owner, new Set(['trades'])).map((s) => s.id)).toEqual(['home', 'money', 'owner', 'flagged', 'write']);
  });

  it('hides money screens from a member without money (D11) and owner screens from every member', () => {
    expect(visibleScreens(all, memberNoMoney, new Set(['trades'])).map((s) => s.id)).toEqual(['home', 'flagged']);
    expect(visibleScreens(all, memberWithMoney, new Set()).map((s) => s.id)).toEqual(['home', 'money']);
  });

  it('shows the write screens (a form that records money) to those who write money only', () => {
    expect(visibleScreens(all, editor, new Set()).map((s) => s.id)).toEqual(['home', 'money', 'write']);
    expect(visibleScreens(all, memberWithMoney, new Set()).map((s) => s.id)).not.toContain('write');
  });

  it('hides a screen whose feature flag is off (R6)', () => {
    expect(visibleScreens(all, owner, new Set()).map((s) => s.id)).not.toContain('flagged');
  });

  it('drops a screen whose path is not a path of this app', () => {
    expect(visibleScreens([screen({ path: 'https://example.com' })], owner, new Set())).toEqual([]);
  });

  it(`keeps at most ${SCREENS_MAX} screens`, () => {
    const many = Array.from({ length: SCREENS_MAX + 5 }, (_, i) => screen({ id: `x${i}` }));
    expect(visibleScreens(many, owner, new Set())).toHaveLength(SCREENS_MAX);
  });
});

describe('usableScreens', () => {
  it('numbers the screens S1, S2 … in order', () => {
    const u = usableScreens([screen({ id: 'a' }), screen({ id: 'b' })]);
    expect(u.map((x) => [x.marker, x.screen.id])).toEqual([
      ['S1', 'a'],
      ['S2', 'b'],
    ]);
  });
});
