import { describe, expect, it } from 'vitest';
import { afterSend, queueExpense, syncSummary, toSend, type QueuedExpense } from './offline-expense';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER_USER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PROJECT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const OP = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
// 23 Nov 2026, 23:30 in Tripoli (21:30 UTC): still the 23rd in Libya.
const NOW = new Date('2026-11-23T21:30:00Z');

const values = { title: 'حديد تسليح', amount: '1,250.5', expenseType: 'materials', phaseId: '', payee: '', paidOn: '' };

const entry = (p: Partial<QueuedExpense>): QueuedExpense => ({
  clientOpId: OP,
  userId: USER,
  projectId: PROJECT,
  savedAt: '2026-11-23T08:00:00.000Z',
  values: { title: 'x', amount: '1', expenseType: 'materials', phaseId: '', payee: '', paidOn: '2026-11-23', currency: '', originalAmount: '', rate: '' },
  status: 'waiting',
  reason: null,
  attempts: 0,
  hasReceipt: false,
  ...p,
});

describe('queueExpense (3.20)', () => {
  it('keeps the answers as typed, fills the date with the day it was typed in Libya, lowercases the ids', () => {
    const r = queueExpense({ values, clientOpId: OP.toUpperCase(), userId: USER.toUpperCase(), projectId: PROJECT }, NOW);
    expect(r).toEqual({
      ok: true,
      entry: {
        clientOpId: OP,
        userId: USER,
        projectId: PROJECT,
        savedAt: '2026-11-23T21:30:00.000Z',
        values: { ...values, paidOn: '2026-11-23', currency: '', originalAmount: '', rate: '' },
        status: 'waiting',
        reason: null,
        attempts: 0,
        hasReceipt: false,
      },
    });
    // slice 2: the receipt is kept with it
    const withPhoto = queueExpense({ values, clientOpId: OP, userId: USER, projectId: PROJECT, hasReceipt: true }, NOW);
    expect(withPhoto.ok && withPhoto.entry.hasReceipt).toBe(true);
  });

  it('refuses with the same rules as the server, so nothing wrong waits on the phone', () => {
    const r = queueExpense({ values: { ...values, amount: '', expenseType: 'x' }, clientOpId: OP, userId: USER, projectId: PROJECT }, NOW);
    expect(r.ok ? [] : r.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['amount', 'expenseType']));
    expect(queueExpense({ values, clientOpId: 'not-an-id', userId: USER, projectId: PROJECT }, NOW).ok).toBe(false);
    expect(queueExpense({ values, clientOpId: OP, userId: 'x', projectId: PROJECT }, NOW).ok).toBe(false);
    expect(queueExpense({ values: { ...values, paidOn: '2026-11-24' }, clientOpId: OP, userId: USER, projectId: PROJECT }, NOW).ok).toBe(false);
  });
});

describe('afterSend', () => {
  it('stored: removed from the phone; refused: kept with the reason; unreachable: kept waiting, one more attempt', () => {
    const e = entry({});
    expect(afterSend(e, { kind: 'stored' })).toBeNull();
    expect(afterSend(e, { kind: 'refused', reason: 'unknown_reference' })).toEqual({ ...e, status: 'refused', reason: 'unknown_reference' });
    expect(afterSend(e, { kind: 'unreachable' })).toEqual({ ...e, attempts: 1 });
  });
});

describe('toSend and syncSummary (S33.1)', () => {
  const list = [
    entry({ clientOpId: '2', savedAt: '2026-11-23T09:00:00Z' }),
    entry({ clientOpId: '1', savedAt: '2026-11-23T08:00:00Z' }),
    entry({ clientOpId: '3', status: 'refused', reason: 'not_allowed' }),
    entry({ clientOpId: '4', userId: OTHER_USER }),
  ];
  it('sends only this user\'s waiting expenses, oldest first; a refused one is never sent again by itself', () => {
    expect(toSend(list, USER.toUpperCase()).map((e) => e.clientOpId)).toEqual(['1', '2']);
    expect(toSend(list, OTHER_USER).map((e) => e.clientOpId)).toEqual(['4']);
  });
  it('counts and lists only this user\'s, newest first', () => {
    const s = syncSummary(list, USER);
    expect([s.waiting, s.refused, s.entries.map((e) => e.clientOpId)]).toEqual([2, 1, ['2', '3', '1']]);
    expect(syncSummary(list, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee')).toEqual({ waiting: 0, refused: 0, entries: [] });
  });
});
