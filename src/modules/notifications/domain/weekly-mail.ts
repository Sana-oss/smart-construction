// The weekly report's mail (3.21, FR-NTF-01..05; owner's decision D17 of 6 Dec 2026, change register: the n8n Cloud trial ended and
// «ليس لدي مال لكي ادفع», so the app sends the mail itself). Pure: no network, no database.
//
// The same text the n8n workflow sent (n8n/weekly-report.workflow.json). Every number comes ready from the database view
// weekly_report_v (migration 0037, 0055): this file only writes them as text (R5). Money is formatted with formatAmount.

import { formatAmount } from '@/shared-kernel';

/** One row of weekly_report_v: a project whose report is due now. Numbers as the database gives them (canonical strings). */
export interface DueReport {
  projectId: string;
  projectName: string;
  email: string;
  /** "YYYY-MM-DD" */
  weekFrom: string;
  weekTo: string;
  expensesCount: string;
  expensesTotalLyd: string;
  phasesClosing: string;
  phasesLate: string;
  openIssues: string;
  materialsOver: string;
  quotesExpiring: string;
  needsReminder: boolean;
  phasesClosedWithoutHandover: string;
  materialsConsumedOver: string;
  budgetTotalLyd: string | null;
  spentTotalLyd: string | null;
  budgetRemainingLyd: string | null;
  /** Null when the owner may not see money or there is no budget: the budget line is left out. */
  spentPct: string | null;
  poursCount: string;
  /** Null = the line is left out (no quantity table or the 'forecast' flag is off). */
  marketPricesNew: string | null;
  usdRateOn: string | null;
  usdRateLyd: string | null;
  usdRateChangeLyd: string | null;
}

export interface WeeklyMail {
  to: string;
  subject: string;
  text: string;
}

/** The sender's display name. */
export const SENDER_NAME_AR = 'ركيزة';

const lyd = (v: string) => `${formatAmount(v)} د.ل`;

export function weeklyMail(r: DueReport, appUrl: string): WeeklyMail {
  const base = appUrl.replace(/\/+$/, '');
  const lines = [
    `- المصروفات المسجّلة: ${r.expensesCount} بمجموع ${lyd(r.expensesTotalLyd)}`,
    `- مراحل تنتظر الإغلاق: ${r.phasesClosing}`,
    `- مراحل تجاوزت تاريخ نهايتها: ${r.phasesLate}`,
    `- عيوب مفتوحة: ${r.openIssues}`,
    `- مواد تجاوزت الكمية المسموحة: ${r.materialsOver}`,
    `- مراحل أُنهيت هذا الأسبوع دون تسليم كامل: ${r.phasesClosedWithoutHandover}`,
    `- مواد استُهلك منها فوق المسموح حسب آخر جرد: ${r.materialsConsumedOver}`,
    `- عروض أسعار تنتهي خلال أسبوع: ${r.quotesExpiring}`,
    `- صبّات خرسانة سُجّلت هذا الأسبوع: ${r.poursCount}`,
  ];
  if (r.spentPct !== null && r.spentTotalLyd !== null && r.budgetTotalLyd !== null && r.budgetRemainingLyd !== null) {
    lines.push(`- الميزانية: صُرف ${lyd(r.spentTotalLyd)} من ${lyd(r.budgetTotalLyd)} (${r.spentPct}%)، والمتبقي ${lyd(r.budgetRemainingLyd)}`);
  }
  if (r.marketPricesNew !== null) lines.push(`- مواد في جدول كمياتك وصلها سعر سوق معتمد جديد هذا الأسبوع: ${r.marketPricesNew}`);
  if (r.usdRateLyd !== null) {
    const change = r.usdRateChangeLyd !== null ? `، وتغيّره عن الأسبوع السابق: ${r.usdRateChangeLyd} د.ل` : '';
    lines.push(`- الدولار في السوق الموازي: ${r.usdRateLyd} د.ل (يوم ${r.usdRateOn ?? ''})${change}`);
  }
  const text = [
    'مرحبًا،',
    '',
    `هذا تقرير مشروع «${r.projectName}» للأسبوع من ${r.weekFrom} إلى ${r.weekTo}:`,
    '',
    ...lines,
    ...(r.needsReminder ? ['', 'لم تسجّل أي مصروف هذا الأسبوع.'] : []),
    `سجّل مصروفًا بسرعة: ${base}/expenses/new`,
    `توقّع تكلفة إكمال المشروع بأسعار اليوم: ${base}/decision`,
    '',
    'الأرقام من قاعدة بيانات ركيزة كما في لوحة المشروع.',
    `لإيقاف هذا التقرير أو تغيير يومه: ${base}/weekly-report`,
    '',
    SENDER_NAME_AR,
  ].join('\n');
  return { to: r.email, subject: `تقرير ركيزة الأسبوعي: ${r.projectName}`, text };
}
