import { describe, expect, it } from 'vitest';
import type { DueReport } from '../domain/weekly-mail';
import { failureReason, sendWeeklyReports, type WeeklyReportDeps } from './send-weekly-reports';

const row = (projectId: string, email: string): DueReport => ({
  projectId,
  projectName: 'مشروع',
  email,
  weekFrom: '2026-11-29',
  weekTo: '2026-12-05',
  expensesCount: '0',
  expensesTotalLyd: '0',
  phasesClosing: '0',
  phasesLate: '0',
  openIssues: '0',
  materialsOver: '0',
  quotesExpiring: '0',
  needsReminder: true,
  phasesClosedWithoutHandover: '0',
  materialsConsumedOver: '0',
  budgetTotalLyd: null,
  spentTotalLyd: null,
  budgetRemainingLyd: null,
  spentPct: null,
  poursCount: '0',
  marketPricesNew: null,
  usdRateOn: null,
  usdRateLyd: null,
  usdRateChangeLyd: null,
});

describe('sendWeeklyReports', () => {
  it('sends each due report, logs each result, and keeps going after a failure', async () => {
    const logs: [string, string, string | null][] = [];
    const sentTo: string[] = [];
    const deps: WeeklyReportDeps = {
      listDue: async () => [row('a', 'a@example.com'), row('b', 'b@example.com'), row('c', 'c@example.com')],
      send: async (m) => {
        if (m.to === 'b@example.com') throw Object.assign(new Error('550 b@example.com rejected'), { code: 'EENVELOPE' });
        sentTo.push(m.to);
      },
      log: async (p, s, r) => {
        logs.push([p, s, r]);
      },
    };
    expect(await sendWeeklyReports(deps, 'https://app.example')).toEqual({ due: 3, sent: 2, failed: 1 });
    expect(sentTo).toEqual(['a@example.com', 'c@example.com']);
    expect(logs).toEqual([
      ['a', 'sent', null],
      ['b', 'failed', 'send failed: EENVELOPE'],
      ['c', 'sent', null],
    ]);
  });

  it('never logs an error message (it may hold an address)', () => {
    expect(failureReason(new Error('550 someone@example.com'))).toBe('send failed');
    expect(failureReason({ code: 'has spaces and @' })).toBe('send failed');
  });

  it('does nothing when nothing is due', async () => {
    const deps: WeeklyReportDeps = { listDue: async () => [], send: async () => undefined, log: async () => undefined };
    expect(await sendWeeklyReports(deps, 'x')).toEqual({ due: 0, sent: 0, failed: 0 });
  });
});
