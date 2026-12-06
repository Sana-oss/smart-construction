// The facts sheet the assistant answers from (3.6 slice 2; FR-KNW-03; owner's decisions of 28 Nov 2026: a fixed sheet, totals only).
// The dashboard is L3, so it may read projects, finance, materials and quality; the knowledge module (L2) may not, so the app hands it
// this sheet. Every number comes from a domain (budgetSummary, totalSpent, spentShareOfBudget, overallProgress, itemProgress): this
// file only writes them as text (R5). What never goes in: names of people, phones, suppliers, expense notes, receipts, documents.
// A member without money (decision D11) gets no money line and no material line (purchases are money, 0035).
// D16 (6 Dec 2026, «مساعد شخصي خاص بالمشروع»): also the tasks and pre-pour lists of each phase, overdue tasks, the concrete pours and
// their reminders; with money, each contract (its title, never the contractor's name) and the next 30 days of the cash flow.
// 6 Dec 2026 (owner: «Yes, add it»): with money and the flag 'forecast', the latest stored market dollar and its weekly change.

import { formatAmount } from '@/shared-kernel';
import { budgetSummary, spentShareOfBudget, totalSpent, type LatestDollar } from '@/modules/finance';
import type { ItemProgress } from '@/modules/materials';
import type { FactLine } from '@/modules/knowledge';
import { currentPhaseOf, isTaskOverdue, overallProgress, phaseStatusAr, progressByPhase, type MyProject, type PhaseTask } from '@/modules/projects';
import { summaryTextAr } from './messages.ar';

const t = summaryTextAr.facts;
const qty = (d: { toString(): string }) => formatAmount(d.toString());

export interface FactsInput {
  project: MyProject;
  tasks: PhaseTask[];
  /** "YYYY-MM-DD" in Libya. */
  today: string;
  openIssues: number;
  /** Recorded expenses in LYD (canonical decimal string); ignored without money access. */
  recordedExpensesLyd: string;
  /** The quantity lines with their progress; ignored without money access. */
  materials: { material: string; unit: string; progress: ItemProgress }[];
  /** Pre-pour lists per phase id (quality); absent = not read. */
  checklists?: Record<string, { count: number; open: number }>;
  /** The concrete log's totals (quality); absent = not read. */
  pours?: { count: number; totalM3: string; reminders: number };
  /** Each contract's figures (finance); ignored without money access. No contractor names. */
  contracts?: { title: string; value: string; paid: string; remaining: string; retained: string }[];
  contractsTotal?: string;
  /** The next 30 days of the cash flow (finance); ignored without money access. */
  cashflow?: { until: string; income: string; obligations: string; overdue: number };
  /** The latest stored market dollar (finance, 0051); ignored without money access; absent = not read or flag 'forecast' off. */
  dollar?: LatestDollar | null;
}

export function assistantFacts(i: FactsInput): FactLine[] {
  const { project } = i;
  const progress = overallProgress(project.phases, i.tasks);
  const current = currentPhaseOf(project.phases);
  const date = (d: string | null) => d ?? t.noDate;
  const byPhase = progressByPhase(i.tasks);
  const overdue = i.tasks.filter((task) => isTaskOverdue(task, i.today)).length;

  const lines: FactLine[] = [
    { label: t.project, value: project.name },
    { label: t.today, value: i.today },
    { label: t.progress, value: progress === null ? t.noProgress : `${progress}%` },
    { label: t.current, value: current ? current.name : t.noCurrent },
    ...project.phases.map((p) => ({
      label: t.phase(p.position, p.name),
      value:
        t.phaseValue(phaseStatusAr[p.status], date(p.plannedStart), date(p.plannedEnd), date(p.actualStart), date(p.actualEnd)) +
        (byPhase.has(p.id) ? t.phaseTasks(byPhase.get(p.id)!.done, byPhase.get(p.id)!.total) : '') +
        (i.checklists?.[p.id] ? t.phaseLists(i.checklists[p.id].open, i.checklists[p.id].count) : ''),
    })),
    { label: t.openIssues, value: String(i.openIssues) },
    { label: t.overdueTasks, value: String(overdue) },
    ...(i.pours
      ? [
          { label: t.pours, value: t.poursValue(i.pours.count, qty(i.pours.totalM3)) },
          { label: t.pourReminders, value: String(i.pours.reminders) },
        ]
      : []),
  ];

  if (!project.access.canSeeMoney) return lines;

  const spent = totalSpent(project.spentBeforeLyd, i.recordedExpensesLyd);
  const summary = budgetSummary(project.totalBudgetLyd, spent, project.contingencyPct);
  const share = spentShareOfBudget(project.totalBudgetLyd, spent);
  lines.push(
    { label: t.budget, value: t.lyd(formatAmount(summary.total)) },
    { label: t.spent, value: t.spentValue(formatAmount(summary.spent), formatAmount(project.spentBeforeLyd), formatAmount(i.recordedExpensesLyd)) },
    { label: t.remaining, value: t.lyd(formatAmount(summary.remaining)) },
    ...(share === null ? [] : [{ label: t.share, value: `${share}%` }]),
    { label: t.contingency, value: t.contingencyValue(formatAmount(summary.contingency), formatAmount(project.contingencyPct)) },
    ...(summary.overBudget ? [{ label: t.overBudget, value: summaryTextAr.overBudget }] : []),
    ...i.materials.map((m) => ({
      label: t.material(m.material),
      value:
        t.materialValue(m.unit, qty(m.progress.plannedQty), qty(m.progress.allowedQty), qty(m.progress.purchasedQty), qty(m.progress.remainingQty)) +
        (m.progress.isOver ? t.materialOver(qty(m.progress.overBy), m.unit) : ''),
    })),
    ...(i.contracts && i.contractsTotal !== undefined
      ? [
          { label: t.contracts, value: t.contractsValue(i.contracts.length, formatAmount(i.contractsTotal)) },
          ...i.contracts.map((c) => ({
            label: t.contract(c.title),
            value: t.contractValue(formatAmount(c.value), formatAmount(c.paid), formatAmount(c.remaining), formatAmount(c.retained)),
          })),
        ]
      : []),
    ...(i.cashflow
      ? [
          { label: t.window(i.cashflow.until), value: t.windowValue(formatAmount(i.cashflow.obligations), formatAmount(i.cashflow.income)) },
          { label: t.overdueMovements, value: String(i.cashflow.overdue) },
        ]
      : []),
    ...(i.dollar
      ? [{ label: t.dollar, value: t.dollarValue(i.dollar.rate, i.dollar.date) + (i.dollar.weekChange ? t.dollarChange(i.dollar.weekChange) : '') }]
      : []),
  );
  return lines;
}
