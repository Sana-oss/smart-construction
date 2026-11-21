import { expensePeriodAr } from './messages.ar';
import type { ExpensePeriod } from '../domain/expense-filter';

// The period in words (display only). «فترة محددة» says its two dates: «من 1 نوفمبر 2026 إلى 15 نوفمبر 2026».

const dayMonthYearAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

export function periodLabelAr(f: { period: ExpensePeriod; from: string | null; to: string | null }): string {
  return f.period === 'custom' && f.from && f.to ? `من ${dayMonthYearAr(f.from)} إلى ${dayMonthYearAr(f.to)}` : expensePeriodAr[f.period];
}

export const longDateAr = dayMonthYearAr;
