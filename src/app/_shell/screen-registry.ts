// The registry of the app's screens for the assistant's app guide (2 Dec 2026; FR-KNW-03; phase A of docs/ai_agent_audit.md, READ ONLY).
// In the app layer because it names screens of every module, and only the app may import them all (rule R2), like BottomNav and /more.
// Each path comes from its module's public routes; each access is the same need as the screen's RequireAccess layout (D11), and each flag
// the same as the page's isFeatureEnabled (R6). Only screens that open without a phase or an item in the address: the phase's own screens
// (checklists, trade packs, the phase guide) are reached from «مراحل المشروع».

import { DECISION_INPUTS_PATH, DECISION_PATH } from '@/modules/decisions';
import { DOCUMENTS_PATH, PHOTOS_PATH } from '@/modules/documents';
import {
  BUDGET_PATH,
  BUDGET_PHASES_PATH,
  CASHFLOW_PATH,
  CONTRACTS_PATH,
  EXPENSE_NEW_PATH,
  EXPENSES_PATH,
  EXPENSES_REPORT_PATH,
  EXTRAS_PATH,
  SYNC_PATH,
} from '@/modules/finance';
import { MEMBERS_PATH, SETTINGS_PATH, SHARE_PATH } from '@/modules/identity';
import { visibleScreens, type GuideScreen, type GuideViewer, type ScreenAccess } from '@/modules/knowledge';
import { CALCULATORS_PATH, MATERIALS_PATH, PRICES_PATH, REBAR_PATH, STOCK_PATH } from '@/modules/materials';
import { SUPPORT_PATH, WEEKLY_REPORT_PATH } from '@/modules/notifications';
import { DESIGN_REFS_PATH, PHASES_PATH, PROJECT_HOME_PATH, PROJECTS_PATH, SITE_PATH } from '@/modules/projects';
import { concretePath, issuesPath, READINESS_PATH } from '@/modules/quality';
import { isFeatureEnabled, type FeatureFlag } from '@/platform/feature-flags';
import { appGuideTextAr as t } from '../messages.ar';
import { TOUR_PATH } from './tour';

const screen = (
  id: string,
  text: { title: string; does: string },
  path: string,
  access: ScreenAccess,
  flag: FeatureFlag | null = null,
): GuideScreen => ({ id, title: text.title, does: text.does, path, access, flag });

/** Every screen the assistant may point to, the most asked first. */
export const APP_SCREENS: readonly GuideScreen[] = [
  screen('S07.1', t.home, PROJECT_HOME_PATH, 'member'),
  screen('S09.1', t.phases, PHASES_PATH, 'member'),
  screen('S14.1', t.expenseNew, EXPENSE_NEW_PATH, 'write'),
  screen('S13.1', t.expenses, EXPENSES_PATH, 'money'),
  screen('expenses-report', t.expensesReport, EXPENSES_REPORT_PATH, 'money'),
  screen('S15.1', t.budget, BUDGET_PATH, 'money'),
  screen('S15.2', t.budgetPhases, BUDGET_PHASES_PATH, 'money'),
  screen('extras', t.extras, EXTRAS_PATH, 'money'),
  screen('S16.1', t.cashflow, CASHFLOW_PATH, 'money'),
  screen('S17.1', t.contracts, CONTRACTS_PATH, 'money'),
  screen('S18.1', t.decision, DECISION_PATH, 'money'),
  // 6 Dec 2026 (D16): the decision inputs, the budget per phase and the extra works. The market review is left out: reviewers only.
  screen('decision-inputs', t.decisionInputs, DECISION_INPUTS_PATH, 'write'),
  screen('S20.1', t.materials, MATERIALS_PATH, 'member'),
  screen('S22.1', t.rebar, REBAR_PATH, 'member'),
  screen('S23.1', t.calculators, CALCULATORS_PATH, 'member'),
  screen('S24.1', t.prices, PRICES_PATH, 'money'),
  screen('S25.1', t.stock, STOCK_PATH, 'member', 'handover'),
  screen('S28.1', t.issues, issuesPath(), 'member'),
  screen('S27.1', t.concrete, concretePath(), 'member'),
  screen('readiness', t.readiness, READINESS_PATH, 'money'),
  screen('S30.1', t.documents, DOCUMENTS_PATH, 'member'),
  screen('S31.1', t.photos, PHOTOS_PATH, 'member'),
  screen('design-refs', t.designRefs, DESIGN_REFS_PATH, 'member'),
  screen('project-site', t.site, SITE_PATH, 'member'),
  screen('S08.1', t.projects, PROJECTS_PATH, 'member'),
  screen('S03.1', t.members, MEMBERS_PATH, 'owner'),
  screen('S05.1', t.share, SHARE_PATH, 'owner'),
  screen('weekly-report', t.weeklyReport, WEEKLY_REPORT_PATH, 'owner'),
  screen('S04.1', t.settings, SETTINGS_PATH, 'member'),
  screen('support', t.support, SUPPORT_PATH, 'member'),
  screen('S33.1', t.sync, SYNC_PATH, 'write', 'offline'),
  // Phase B (2 Dec 2026): the guided tour, so «كيف أستعمل التطبيق؟» can open it.
  screen('tour', t.tour, TOUR_PATH, 'member', 'tour'),
];

/** The screens this user may open now: their access (D11) and the feature flags that are on (R6). Server only (reads the flags). */
export async function getVisibleScreens(viewer: GuideViewer): Promise<GuideScreen[]> {
  const flags = [...new Set(APP_SCREENS.flatMap((s) => (s.flag === null ? [] : [s.flag as FeatureFlag])))];
  const on = await Promise.all(flags.map(async (f) => ((await isFeatureEnabled(f)) ? [f] : [])));
  return visibleScreens(APP_SCREENS, viewer, new Set(on.flat()));
}
