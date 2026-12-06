// The daily alert mail for tasks and payments (3.21; FR-NTF-06, FR-NTF-07; owner's decision D18 of 6 Dec 2026, change register).
// Pure: no network, no database. The database decides what is due (daily_alerts_v, migration 0059): unfinished tasks due within
// ALERT_DAYS or overdue, unpaid obligations due within ALERT_DAYS or overdue. This file only writes them as text (R5).

import { formatAmount } from '@/shared-kernel';
import { SENDER_NAME_AR, type WeeklyMail } from './weekly-mail';

/** The owner's window (D18): mirrors the 3 written in daily_alerts_v (0059); used here for the mail text only. */
export const ALERT_DAYS = 3;

export interface AlertTask {
  title: string;
  /** "YYYY-MM-DD" */
  due: string;
  overdue: boolean;
}

export interface AlertPayment {
  creditor: string;
  /** LYD, canonical decimal string. */
  amount: string;
  due: string;
  overdue: boolean;
}

/** One row of daily_alerts_v. A list is null when its alert is off. At most 20 items each; the counts are the full totals. */
export interface DueAlerts {
  projectId: string;
  projectName: string;
  email: string;
  today: string;
  tasks: AlertTask[] | null;
  tasksCount: number;
  payments: AlertPayment[] | null;
  paymentsCount: number;
  paymentsTotalLyd: string | null;
}

const lyd = (v: string) => `${formatAmount(v)} د.ل`;
const when = (due: string, overdue: boolean, today: string) => (overdue ? `متأخرة، كانت ${due}` : due === today ? 'اليوم' : due);
const more = (shown: number, total: number) => (total > shown ? [`- و${total - shown} أخرى في التطبيق`] : []);

export function alertsMail(a: DueAlerts, appUrl: string): WeeklyMail {
  const base = appUrl.replace(/\/+$/, '');
  const sections: string[] = [];
  if (a.tasks && a.tasks.length > 0) {
    sections.push(
      '',
      `مهام لم تُنجز (${a.tasksCount}):`,
      ...a.tasks.map((t) => `- ${t.title}: ${when(t.due, t.overdue, a.today)}`),
      ...more(a.tasks.length, a.tasksCount),
      `المراحل ومهامها: ${base}/phases`,
    );
  }
  if (a.payments && a.payments.length > 0) {
    sections.push(
      '',
      `دفعات لم تُدفع (${a.paymentsCount}${a.paymentsTotalLyd !== null ? `، مجموعها ${lyd(a.paymentsTotalLyd)}` : ''}):`,
      ...a.payments.map((p) => `- ${p.creditor}: ${lyd(p.amount)}، ${when(p.due, p.overdue, a.today)}`),
      ...more(a.payments.length, a.paymentsCount),
      `الالتزامات والدخل: ${base}/cashflow`,
    );
  }
  const text = [
    'مرحبًا،',
    '',
    `تنبيه مشروع «${a.projectName}» ليوم ${a.today}: ما يستحق خلال ${ALERT_DAYS} أيام أو فات موعده.`,
    ...sections,
    '',
    'من بيانات ركيزة كما سجّلتها في التطبيق.',
    `لإيقاف هذه التنبيهات: ${base}/weekly-report`,
    '',
    SENDER_NAME_AR,
  ].join('\n');
  return { to: a.email, subject: `تنبيه ركيزة: ${a.projectName}`, text };
}
