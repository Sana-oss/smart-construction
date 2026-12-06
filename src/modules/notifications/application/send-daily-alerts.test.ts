import { describe, expect, it } from 'vitest';
import type { DueAlerts } from '../domain/daily-alerts';
import { sendDailyAlerts, type DailyAlertsDeps } from './send-daily-alerts';

const row = (projectId: string, email: string): DueAlerts => ({
  projectId,
  projectName: 'مشروع',
  email,
  today: '2026-12-06',
  tasks: [{ title: 'مهمة', due: '2026-12-06', overdue: false }],
  tasksCount: 1,
  payments: null,
  paymentsCount: 0,
  paymentsTotalLyd: null,
});

describe('sendDailyAlerts', () => {
  it('sends each due alert, logs each result, and keeps going after a failure', async () => {
    const logs: [string, string, string | null][] = [];
    const sentTo: string[] = [];
    const deps: DailyAlertsDeps = {
      listDue: async () => [row('a', 'a@example.com'), row('b', 'b@example.com')],
      send: async (m) => {
        if (m.to === 'a@example.com') throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
        sentTo.push(m.to);
      },
      log: async (p, s, r) => {
        logs.push([p, s, r]);
      },
    };
    expect(await sendDailyAlerts(deps, 'https://app.example')).toEqual({ due: 2, sent: 1, failed: 1 });
    expect(sentTo).toEqual(['b@example.com']);
    expect(logs).toEqual([
      ['a', 'failed', 'send failed: ETIMEDOUT'],
      ['b', 'sent', null],
    ]);
  });

  it('sends nothing when nothing is due', async () => {
    const deps: DailyAlertsDeps = { listDue: async () => [], send: async () => undefined, log: async () => undefined };
    expect(await sendDailyAlerts(deps, 'https://app.example')).toEqual({ due: 0, sent: 0, failed: 0 });
  });
});
