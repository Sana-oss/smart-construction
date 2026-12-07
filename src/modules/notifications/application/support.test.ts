import { describe, expect, it, vi } from 'vitest';
import { listMySupportMessages, sendSupportMessage, type SupportNotice, type SupportRow, type SupportStore } from './support';

const P = '11111111-1111-4111-8111-111111111111';
const sender = { fullName: 'سارة', phone: '0912345678', projectName: 'بيت', roleAr: 'المالك', appVersion: '0.1.0' };

function memoryStore(opts: { refuse?: boolean; fail?: boolean; limited?: boolean } = {}) {
  const rows: SupportRow[] = [];
  const store: SupportStore = {
    async add(_p, kind, message) {
      if (opts.fail) throw new Error('down');
      if (opts.refuse) return 'refused';
      if (opts.limited) return 'rate_limited';
      rows.unshift({ kind, message, createdAt: '2026-12-07T12:00:00Z' });
      return 'saved';
    },
    async listMine(limit) {
      if (opts.fail) throw new Error('down');
      return rows.slice(0, limit);
    },
  };
  return { store, rows };
}

const notice = (over: Partial<SupportNotice> = {}): SupportNotice => ({
  to: 'team@example.com',
  send: vi.fn(async () => {}),
  sender: async () => sender,
  sentAt: 'الآن',
  ...over,
});

describe('sendSupportMessage (FR-NTF-08)', () => {
  it('saves the message and mails the team', async () => {
    const { store, rows } = memoryStore();
    const n = notice();
    expect(await sendSupportMessage(store, P, { kind: 'problem', message: 'الصفحة لا تفتح عندي' }, n)).toEqual({ ok: true, mailed: true });
    expect(rows).toHaveLength(1);
    expect(n.send).toHaveBeenCalledTimes(1);
  });

  it('saves without mailing when no support address is set', async () => {
    const { store, rows } = memoryStore();
    const n = notice({ to: null });
    expect(await sendSupportMessage(store, P, { kind: 'question', message: 'كيف أضيف مرحلة؟' }, n)).toEqual({ ok: true, mailed: false });
    expect(rows).toHaveLength(1);
    expect(n.send).not.toHaveBeenCalled();
  });

  it('keeps the message when the mail fails', async () => {
    const { store, rows } = memoryStore();
    const n = notice({ send: async () => { throw new Error('smtp down'); } });
    expect(await sendSupportMessage(store, P, { kind: 'question', message: 'كيف أضيف مرحلة؟' }, n)).toEqual({ ok: true, mailed: false });
    expect(rows).toHaveLength(1);
  });

  it('neither saves nor mails an invalid message', async () => {
    const { store, rows } = memoryStore();
    const n = notice();
    const r = await sendSupportMessage(store, P, { kind: 'problem', message: 'قصير' }, n);
    expect(r.ok).toBe(false);
    expect(rows).toHaveLength(0);
    expect(n.send).not.toHaveBeenCalled();
  });

  it('reports a refusal or a failure of the database, and mails nothing', async () => {
    for (const opts of [{ refuse: true }, { fail: true }]) {
      const n = notice();
      expect(await sendSupportMessage(memoryStore(opts).store, P, { kind: 'problem', message: 'الصفحة لا تفتح عندي' }, n)).toEqual({ ok: false, kind: 'failed' });
      expect(n.send).not.toHaveBeenCalled();
    }
  });
});

describe('the hourly limit (0062)', () => {
  it('reports it apart, and mails nothing', async () => {
    const n = notice();
    expect(await sendSupportMessage(memoryStore({ limited: true }).store, P, { kind: 'problem', message: 'الصفحة لا تفتح عندي' }, n)).toEqual({
      ok: false,
      kind: 'rate_limited',
    });
    expect(n.send).not.toHaveBeenCalled();
  });
});

describe('listMySupportMessages', () => {
  it('lists nothing when the store fails', async () => {
    expect(await listMySupportMessages(memoryStore({ fail: true }).store)).toEqual([]);
  });
});
