import { describe, expect, it, vi } from 'vitest';
import type { FileStore } from '@/platform/supabase/storage';
import type { CreateExpenseOutcome, ExpenseGateway } from './expense-gateway';
import { sendQueuedExpense, type QueuedExpensePayload } from './offline-expense';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PROJECT = '11111111-1111-4111-8111-111111111111';
const OP = '33333333-3333-4333-8333-333333333333';
const NOW = new Date('2026-11-23T10:00:00Z');

const payload: QueuedExpensePayload = {
  clientOpId: OP,
  userId: USER,
  projectId: PROJECT,
  values: { title: 'حديد تسليح', amount: '1200', expenseType: 'materials', phaseId: '', payee: '', paidOn: '2026-11-22', currency: '', originalAmount: '', rate: '' },
};
const gateway = (outcome: CreateExpenseOutcome) => ({ createExpense: vi.fn(async () => outcome) }) satisfies ExpenseGateway;

describe('sendQueuedExpense (3.20)', () => {
  it('stores it with the project, client_op_id and date it was typed with; a second send (duplicate) counts as stored', async () => {
    const gw = gateway({ status: 'created', expenseId: 'e1' });
    expect(await sendQueuedExpense(gw, USER.toUpperCase(), payload, NOW)).toEqual({ kind: 'stored' });
    expect(gw.createExpense).toHaveBeenCalledWith(expect.objectContaining({ projectId: PROJECT, clientOpId: OP, paidOn: '2026-11-22', receiptPath: null }));
    expect(await sendQueuedExpense(gateway({ status: 'duplicate', expenseId: 'e1' }), USER, payload, NOW)).toEqual({ kind: 'stored' });
  });
  it('another user\'s expense, or nobody signed in: not sent, it waits for its own user', async () => {
    const gw = gateway({ status: 'created', expenseId: 'e1' });
    expect(await sendQueuedExpense(gw, null, payload, NOW)).toEqual({ kind: 'unreachable' });
    expect(await sendQueuedExpense(gw, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', payload, NOW)).toEqual({ kind: 'unreachable' });
    expect(gw.createExpense).not.toHaveBeenCalled();
  });
  it('refused by the rules or the database: refused with the reason; the server out of reach: try later', async () => {
    expect(await sendQueuedExpense(gateway({ status: 'created', expenseId: 'e1' }), USER, { ...payload, values: { ...payload.values, amount: '' } }, NOW)).toEqual({
      kind: 'refused',
      reason: 'invalid',
    });
    expect(await sendQueuedExpense(gateway({ status: 'failed', reason: 'unknown_reference' }), USER, payload, NOW)).toEqual({ kind: 'refused', reason: 'unknown_reference' });
    expect(await sendQueuedExpense(gateway({ status: 'failed', reason: 'not_allowed' }), USER, payload, NOW)).toEqual({ kind: 'refused', reason: 'not_allowed' });
    expect(await sendQueuedExpense(gateway({ status: 'failed', reason: 'not_found' }), USER, payload, NOW)).toEqual({ kind: 'refused', reason: 'rejected' });
    expect(await sendQueuedExpense(gateway({ status: 'failed', reason: 'unavailable' }), USER, payload, NOW)).toEqual({ kind: 'unreachable' });
  });

  it('slice 2: sends the uploaded photo with it; a photo that did not arrive whole means try again later (not refused)', async () => {
    const path = `${PROJECT}/receipts/44444444-4444-4444-8444-444444444444.jpg`;
    const store = { info: vi.fn(async () => ({ contentType: 'image/jpeg', sizeBytes: 1000 })), remove: vi.fn(async () => undefined) } as unknown as FileStore;
    const gw = gateway({ status: 'created', expenseId: 'e1' });
    expect(await sendQueuedExpense(gw, USER, { ...payload, receiptPath: path }, NOW, store)).toEqual({ kind: 'stored' });
    expect(gw.createExpense).toHaveBeenCalledWith(expect.objectContaining({ receiptPath: path }));
    const missing = { info: vi.fn(async () => null), remove: vi.fn(async () => undefined) } as unknown as FileStore;
    expect(await sendQueuedExpense(gateway({ status: 'created', expenseId: 'e1' }), USER, { ...payload, receiptPath: path }, NOW, missing)).toEqual({ kind: 'unreachable' });
  });
});
