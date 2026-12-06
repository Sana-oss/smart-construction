import { describe, expect, it } from 'vitest';
import { itemProgress } from '@/modules/materials';
import { projectAccess, type MyProject } from '@/modules/projects';
import { assistantFacts, type FactsInput } from './assistant-facts';

const project = (canSeeMoney: boolean): MyProject => ({
  access: projectAccess(canSeeMoney ? 'owner' : 'engineer', canSeeMoney),
  id: 'p1',
  name: 'فيلا تجريبية',
  city: 'طرابلس',
  projectType: 'new',
  buildingAreaM2: null,
  totalBudgetLyd: '450000.000',
  spentBeforeLyd: '20000.000',
  contingencyPct: '10',
  availableNowLyd: null,
  availableAsOf: null,
  phases: [
    { id: 'a', position: 1, name: 'الأساسات', status: 'done', plannedStart: '2026-01-01', plannedEnd: '2026-02-01', actualStart: null, actualEnd: null },
    { id: 'b', position: 2, name: 'الهيكل', status: 'in_progress', plannedStart: null, plannedEnd: null, actualStart: '2026-03-01', actualEnd: null },
  ],
});
const input = (canSeeMoney: boolean): FactsInput => ({
  project: project(canSeeMoney),
  tasks: [],
  today: '2026-11-28',
  openIssues: 2,
  recordedExpensesLyd: '105000.000',
  materials: [{ material: 'إسمنت', unit: 'كيس', progress: itemProgress('100', '10', ['120']) }],
});
const byLabel = (lines: { label: string; value: string }[]) => Object.fromEntries(lines.map((l) => [l.label, l.value]));

describe('assistantFacts', () => {
  it('describes the project, its phases and open defects for everyone', () => {
    const f = byLabel(assistantFacts(input(false)));
    expect(f['اسم المشروع']).toBe('فيلا تجريبية');
    expect(f['المرحلة الحالية']).toBe('الهيكل');
    expect(f['المرحلة 1: الأساسات']).toContain('مكتملة · البداية المخططة 2026-01-01');
    expect(f['المرحلة 2: الهيكل']).toContain('البداية المخططة غير محددة');
    expect(f['العيوب المفتوحة']).toBe('2');
  });

  it('gives a member without money no amount and no material line', () => {
    const lines = assistantFacts(input(false));
    expect(lines.some((l) => /د\.ل/.test(l.value) || l.label.startsWith('المادة'))).toBe(false);
  });

  it('gives the money totals as the finance domain computes them (spent = before + recorded)', () => {
    const f = byLabel(assistantFacts(input(true)));
    expect(f['الميزانية الكلية']).toBe('450,000 د.ل');
    expect(f['المصروف الكلي']).toBe('125,000 د.ل (منه قبل استعمال التطبيق 20,000 د.ل، ومسجل في التطبيق 105,000 د.ل)');
    expect(f['المتبقي من الميزانية']).toBe('325,000 د.ل');
    expect(f['نسبة المصروف من الميزانية']).toBe('27%');
    expect(f['الاحتياطي']).toBe('45,000 د.ل (10% من الميزانية)');
  });

  it('writes each material line from itemProgress, with the excess when over the allowed quantity', () => {
    const f = byLabel(assistantFacts(input(true)));
    expect(f['المادة: إسمنت']).toBe('المخطط 100 كيس · المسموح مع الهدر 110 كيس · المشترى 120 كيس · المتبقي للشراء 0 كيس · فوق المسموح بـ 10 كيس');
  });

  // D16 (6 Dec 2026): more of the project, totals only.
  const more = (canSeeMoney: boolean): FactsInput => ({
    ...input(canSeeMoney),
    tasks: [
      { id: 't1', phaseId: 'b', title: 'مهمة أ', status: 'done', dueDate: null },
      { id: 't2', phaseId: 'b', title: 'مهمة ب', status: 'todo', dueDate: '2026-11-01' },
    ],
    checklists: { b: { count: 3, open: 1 } },
    pours: { count: 2, totalM3: '14.500', reminders: 1 },
    contracts: [{ title: 'عقد الهيكل', value: '90000.000', paid: '30000.000', remaining: '60000.000', retained: '0.000' }],
    contractsTotal: '90000.000',
    cashflow: { until: '2026-12-28', income: '0.000', obligations: '15000.000', overdue: 1 },
  });

  it('adds the tasks and pre-pour lists of each phase, overdue tasks and the pours for everyone', () => {
    const f = byLabel(assistantFacts(more(false)));
    expect(f['المرحلة 2: الهيكل']).toContain(' · المهام: 1 منجزة من 2 · قوائم فحص ما قبل الصب: 1 مفتوحة من 3');
    expect(f['المرحلة 1: الأساسات']).not.toContain('المهام');
    expect(f['المهام المتأخرة عن موعدها']).toBe('1');
    expect(f['صبات الخرسانة المسجلة']).toBe('2 صبة، مجموعها 14.5 م³');
    expect(f['تذكيرات الخرسانة المستحقة أو المتأخرة (المعالجة وفك الشدات)']).toBe('1');
  });

  it('adds each contract (no contractor name) and the next 30 days with money only', () => {
    const f = byLabel(assistantFacts(more(true)));
    expect(f['عدد العقود وقيمتها الكلية']).toBe('1 عقد، قيمتها 90,000 د.ل');
    expect(f['العقد: عقد الهيكل']).toBe('القيمة 90,000 د.ل · المدفوع 30,000 د.ل · المتبقي 60,000 د.ل · المحجوز حتى التسليم 0 د.ل');
    expect(f['الالتزامات والدخل حتى 2026-12-28']).toBe('التزامات 15,000 د.ل · دخل منتظر 0 د.ل');
    expect(f['التزامات فات موعدها ولم تُسجَّل']).toBe('1');
    const none = assistantFacts(more(false));
    expect(none.some((l) => l.label.startsWith('العقد') || l.label.startsWith('الالتزامات'))).toBe(false);
  });
});

describe('assistantFacts: the market dollar (6 Dec 2026)', () => {
  const label = 'سعر الدولار في السوق الموازي (آخر سعر مخزن في التطبيق)';
  const dollar = { date: '2026-12-06', rate: '9.620', weekChange: '+0.120' };

  it('gives the latest stored rate, its date and its weekly change to whoever sees money', () => {
    const f = byLabel(assistantFacts({ ...input(true), dollar }));
    expect(f[label]).toBe('9.620 د.ل للدولار، بتاريخ 2026-12-06 · تغيّره عن الأسبوع السابق +0.120 د.ل');
    expect(byLabel(assistantFacts({ ...input(true), dollar: { ...dollar, weekChange: null } }))[label]).toBe('9.620 د.ل للدولار، بتاريخ 2026-12-06');
  });

  it('gives no dollar line without money access, or when none is stored or read', () => {
    expect(byLabel(assistantFacts({ ...input(false), dollar }))[label]).toBeUndefined();
    expect(byLabel(assistantFacts({ ...input(true), dollar: null }))[label]).toBeUndefined();
    expect(byLabel(assistantFacts(input(true)))[label]).toBeUndefined();
  });
});
