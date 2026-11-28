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
});
