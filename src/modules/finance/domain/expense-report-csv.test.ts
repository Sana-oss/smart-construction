import { describe, expect, it } from 'vitest';
import { csvRaw, csvText, CSV_BOM, reportCsv, type ReportCsvLabels } from './expense-report-csv';
import { addMoney } from '@/shared-kernel';
import { expenseReport } from './expense-report';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const labels: ReportCsvLabels = {
  title: 'تقرير المصروفات',
  period: 'الفترة',
  phase: 'المرحلة',
  count: 'عدد المصروفات',
  total: 'المجموع',
  types: { materials: 'مواد', labor: 'عمالة', services: 'خدمات', unspecified: 'غير محدد' },
  allocated: 'المخصص',
  usedPct: 'المستخدم %',
  over: 'تجاوز',
  yes: 'نعم',
  totalRow: 'الإجمالي',
};
const names: Record<string, string> = { [A]: 'الأساسات', [B]: 'الهيكل' };
const phaseName = (id: string | null) => (id === null ? 'بلا مرحلة' : (names[id] ?? 'بلا مرحلة'));

const expenses = [
  { phaseId: A, expenseType: 'materials' as const, amountLyd: '1000.500' },
  { phaseId: A, expenseType: 'labor' as const, amountLyd: '250' },
  { phaseId: null, expenseType: null, amountLyd: '75.250' },
];
/** Every line of the file, the blank one included (0 title, 1 period, 2 blank, 3 headings, 4.. rows, last = total). */
const lines = (csv: string) => csv.replace(CSV_BOM, '').split('\r\n').slice(0, -1);

describe('csvText / csvRaw', () => {
  it('quotes a cell with a comma, a quote or a line break, and doubles the quotes', () => {
    expect(csvRaw('عادي')).toBe('عادي');
    expect(csvRaw('أ، ب')).toBe('أ، ب'); // the Arabic comma is not the separator
    expect(csvRaw('a,b')).toBe('"a,b"');
    expect(csvRaw('قال "تم"')).toBe('"قال ""تم"""');
    expect(csvRaw('سطر\nثانٍ')).toBe('"سطر\nثانٍ"');
  });

  it('makes a text that a spreadsheet would run as a formula plain text', () => {
    expect(csvText('=SUM(A1:A9)')).toBe("'=SUM(A1:A9)");
    expect(csvText('+1')).toBe("'+1");
    expect(csvText('-5')).toBe("'-5");
    expect(csvText('@cmd')).toBe("'@cmd");
    expect(csvText('=1,2')).toBe('"\'=1,2"');
    expect(csvText('الأساسات')).toBe('الأساسات');
  });
});

describe('reportCsv', () => {
  const withoutPlan = expenseReport({ phases: [{ id: A }, { id: B }], expenses, allocations: null });

  it('starts with the UTF-8 mark and writes the title, the period, a blank line, the headings', () => {
    const csv = reportCsv({ report: withoutPlan, phaseName, periodLabel: 'من 1 نوفمبر إلى 15 نوفمبر', labels });
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    const l = csv.replace(CSV_BOM, '').split('\r\n');
    expect(l.slice(0, 4)).toEqual(['تقرير المصروفات', 'الفترة,من 1 نوفمبر إلى 15 نوفمبر', '', 'المرحلة,عدد المصروفات,المجموع,مواد,عمالة,خدمات,غير محدد']);
  });

  it('writes one row per phase and «بلا مرحلة», then the total, with money to three decimals', () => {
    const l = lines(reportCsv({ report: withoutPlan, phaseName, periodLabel: 'كل الفترات', labels }));
    expect(l.slice(3)).toEqual([
      'المرحلة,عدد المصروفات,المجموع,مواد,عمالة,خدمات,غير محدد',
      'الأساسات,2,1250.500,1000.500,250.000,0.000,0.000',
      'الهيكل,0,0.000,0.000,0.000,0.000,0.000',
      'بلا مرحلة,1,75.250,0.000,0.000,0.000,75.250',
      'الإجمالي,3,1325.750,1000.500,250.000,0.000,75.250',
    ]);
  });

  it('has no plan columns when the report has no plan', () => {
    const csv = reportCsv({ report: withoutPlan, phaseName, periodLabel: 'هذا الشهر', labels });
    expect(csv).not.toContain('المخصص');
  });

  it('adds the allocation, the percent used and the 10% warning when the report has a plan', () => {
    const allocations = new Map([
      [A, addMoney('1000')],
      [B, null],
    ]);
    const report = expenseReport({ phases: [{ id: A }, { id: B }], expenses, allocations });
    const l = lines(reportCsv({ report, phaseName, periodLabel: 'كل الفترات', labels }));
    expect(l[3]).toBe('المرحلة,عدد المصروفات,المجموع,مواد,عمالة,خدمات,غير محدد,المخصص,المستخدم %,تجاوز');
    // 1,250.500 spent of 1,000: 125 percent, over the 10% margin
    expect(l[4]).toBe('الأساسات,2,1250.500,1000.500,250.000,0.000,0.000,1000.000,125,نعم');
    expect(l[5]).toBe('الهيكل,0,0.000,0.000,0.000,0.000,0.000,,,');
    expect(l[7]).toBe('الإجمالي,3,1325.750,1000.500,250.000,0.000,75.250,,,');
  });

  it('keeps the total equal to the rows, and neutralizes a phase name that looks like a formula', () => {
    const evil = (id: string | null) => (id === A ? '=HYPERLINK("http://x")' : phaseName(id));
    const l = lines(reportCsv({ report: withoutPlan, phaseName: evil, periodLabel: 'كل الفترات', labels }));
    expect(l[4].startsWith('"\'=HYPERLINK(""http://x"")",2,')).toBe(true);
    // the money column (the third) of the rows adds up to the total row's
    const money = (row: string) => row.replace(/^"(?:[^"]|"")*",/, 'x,').split(',')[2];
    const rowsTotal = addMoney('0', ...l.slice(4, -1).map(money));
    expect(rowsTotal.toFixed(3)).toBe(money(l.at(-1)!));
  });
});
