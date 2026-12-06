import { describe, expect, it } from 'vitest';
import { alertsMail, type DueAlerts } from './daily-alerts';

const row = (over: Partial<DueAlerts> = {}): DueAlerts => ({
  projectId: 'p1',
  projectName: 'فيلا تجريبية',
  email: 'owner@example.com',
  today: '2026-12-06',
  tasks: [
    { title: 'صب القواعد', due: '2026-12-04', overdue: true },
    { title: 'شراء الحديد', due: '2026-12-06', overdue: false },
    { title: 'فحص العزل', due: '2026-12-09', overdue: false },
  ],
  tasksCount: 3,
  payments: [{ creditor: 'مورد الإسمنت', amount: '1500.250', due: '2026-12-05', overdue: true }],
  paymentsCount: 1,
  paymentsTotalLyd: '1500.250',
  ...over,
});

describe('alertsMail', () => {
  it('lists the tasks and payments as the database gave them, overdue ones marked', () => {
    const m = alertsMail(row(), 'https://app.example/');
    expect(m.to).toBe('owner@example.com');
    expect(m.subject).toBe('تنبيه ركيزة: فيلا تجريبية');
    expect(m.text).toContain('تنبيه مشروع «فيلا تجريبية» ليوم 2026-12-06: ما يستحق خلال 3 أيام أو فات موعده.');
    expect(m.text).toContain('مهام لم تُنجز (3):');
    expect(m.text).toContain('- صب القواعد: متأخرة، كانت 2026-12-04');
    expect(m.text).toContain('- شراء الحديد: اليوم');
    expect(m.text).toContain('- فحص العزل: 2026-12-09');
    expect(m.text).toContain('دفعات لم تُدفع (1، مجموعها 1,500.25 د.ل):');
    expect(m.text).toContain('- مورد الإسمنت: 1,500.25 د.ل، متأخرة، كانت 2026-12-05');
    expect(m.text).toContain('الالتزامات والدخل: https://app.example/cashflow');
    expect(m.text).toContain('لإيقاف هذه التنبيهات: https://app.example/weekly-report');
  });

  it('leaves out a section whose alert is off or empty', () => {
    const m = alertsMail(row({ payments: null, paymentsCount: 0, paymentsTotalLyd: null }), 'https://app.example');
    expect(m.text).not.toContain('دفعات');
    const n = alertsMail(row({ tasks: [], tasksCount: 0 }), 'https://app.example');
    expect(n.text).not.toContain('مهام لم تُنجز');
  });

  it('says how many more wait in the app when the list was cut at 20', () => {
    const m = alertsMail(row({ tasksCount: 25 }), 'https://app.example');
    expect(m.text).toContain('مهام لم تُنجز (25):');
    expect(m.text).toContain('- و22 أخرى في التطبيق');
  });
});
