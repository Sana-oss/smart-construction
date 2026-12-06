import { describe, expect, it } from 'vitest';
import { weeklyMail, type DueReport } from './weekly-mail';

const row = (over: Partial<DueReport> = {}): DueReport => ({
  projectId: 'p1',
  projectName: 'فيلا تجريبية',
  email: 'owner@example.com',
  weekFrom: '2026-11-29',
  weekTo: '2026-12-05',
  expensesCount: '3',
  expensesTotalLyd: '12500.000',
  phasesClosing: '0',
  phasesLate: '1',
  openIssues: '2',
  materialsOver: '0',
  quotesExpiring: '0',
  needsReminder: false,
  phasesClosedWithoutHandover: '0',
  materialsConsumedOver: '0',
  budgetTotalLyd: '450000.000',
  spentTotalLyd: '125000.000',
  budgetRemainingLyd: '325000.000',
  spentPct: '27',
  poursCount: '1',
  marketPricesNew: null,
  usdRateOn: null,
  usdRateLyd: null,
  usdRateChangeLyd: null,
  ...over,
});

describe('weeklyMail', () => {
  it('writes the n8n text with the numbers as the database gave them, money formatted', () => {
    const m = weeklyMail(row(), 'https://app.example/');
    expect(m.to).toBe('owner@example.com');
    expect(m.subject).toBe('تقرير ركيزة الأسبوعي: فيلا تجريبية');
    expect(m.text).toContain('هذا تقرير مشروع «فيلا تجريبية» للأسبوع من 2026-11-29 إلى 2026-12-05:');
    expect(m.text).toContain('- المصروفات المسجّلة: 3 بمجموع 12,500 د.ل');
    expect(m.text).toContain('- الميزانية: صُرف 125,000 د.ل من 450,000 د.ل (27%)، والمتبقي 325,000 د.ل');
    expect(m.text).toContain('لإيقاف هذا التقرير أو تغيير يومه: https://app.example/weekly-report');
    expect(m.text).not.toContain('الدولار');
    expect(m.text).not.toContain('لم تسجّل أي مصروف');
  });

  it('leaves out the budget line without money and adds the optional lines and the reminder', () => {
    const m = weeklyMail(
      row({ spentPct: null, needsReminder: true, marketPricesNew: '2', usdRateLyd: '7.850', usdRateOn: '2026-12-04', usdRateChangeLyd: '0.100' }),
      'https://app.example',
    );
    expect(m.text).not.toContain('الميزانية');
    expect(m.text).toContain('- مواد في جدول كمياتك وصلها سعر سوق معتمد جديد هذا الأسبوع: 2');
    expect(m.text).toContain('- الدولار في السوق الموازي: 7.850 د.ل (يوم 2026-12-04)، وتغيّره عن الأسبوع السابق: 0.100 د.ل');
    expect(m.text).toContain('لم تسجّل أي مصروف هذا الأسبوع.');
  });
});
