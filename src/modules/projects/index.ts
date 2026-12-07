// Public API of the projects module. Other code imports ONLY from "@/modules/projects".
// Owns tables: projects, phases, phase_closing_checks, tasks, phase_templates (architecture §4.3; 0006).

// Domain (pure)
export { MAX_ACTIVE_PROJECTS, canAddProject } from './domain/project-choice';
export { projectAccess, type ProjectAccess, type ProjectRole } from './domain/project-access';
export { validateProjectDetails, validateBudget, DEFAULT_CONTINGENCY_PCT, type ProjectType } from './domain/project-setup';
export { planInitialPhases, currentPhaseOf, type PhaseStatus, type PlannedPhase } from './domain/phase-plan';
export { isPhaseClose, isPhaseStart, phaseDelay, phasesOverview, type PhaseDelay, type PhaseSchedule } from './domain/phase-schedule';
export { phaseProgress, progressByPhase, overallProgress, isTaskOverdue, type PhaseProgress, type TaskStatus } from './domain/tasks';
export type { PhaseTask } from './application/tasks';
export { LIBYA_DISTRICTS } from './domain/libya-districts';

// Types for other modules and pages
export type { MyProject, ProjectPhase, TemplatePhase } from './application/project-gateway';

// Server-side reads for pages
export { getMyProject, getMyAccess, getMyProjects, getSavedProjectId, getPhaseTemplate, getProjectTasks } from './ui/queries';

// First-project wizard (FR-PRJ-01): one component per step + the Server Action of the last step
export { DetailsStep } from './ui/DetailsStep';
export { PhasesStep } from './ui/PhasesStep';
export { BudgetStep } from './ui/BudgetStep';
export { ReviewStep } from './ui/ReviewStep';
export { createFirstProjectAction } from './ui/actions';

// «مشاريعي» (S08.1, decision D11): open, archive and restore projects
export { ProjectsList } from './ui/ProjectsList';
export { openProjectAction, archiveProjectAction, restoreProjectAction } from './ui/project-actions';
export { projectsTextAr } from './ui/messages.ar';
// The phase status words of S09.1, for other modules that describe phases (the assistant's facts sheet, 3.6).
export { phaseStatusAr } from './ui/messages.ar';
export type { MyProjectsView } from './application/my-projects';

// Phases screen (FR-PRJ-03, design S09.1) and one phase's status and dates
export { PhasesList } from './ui/PhasesList';
export { PhaseScheduleForm } from './ui/PhaseScheduleForm';
export { PhaseDetail } from './ui/PhaseDetail';
// The structural-change warning (engineering review §5.3), for other modules' screens (extra works and changes).
export { StructuralWarning } from './ui/StructuralWarning';
// The project's design references (engineering review §5.4; migration 0048).
export { DesignRefsScreen } from './ui/DesignRefsScreen';
export { DesignRefsForm } from './ui/DesignRefsForm';
export { getDesignRefsView } from './ui/queries';
export { designRefsTextAr } from './ui/messages.ar';
export { DESIGN_REFS_PATH, DESIGN_REFS_EDIT_PATH } from './ui/routes';
export { SiteScreen } from './ui/SiteScreen';
export { SiteForm } from './ui/SiteForm';
export { getSiteLocationView } from './ui/queries';
export { siteTextAr } from './ui/messages.ar';
export { SITE_PATH, SITE_EDIT_PATH } from './ui/routes';
export { phasesTextAr } from './ui/messages.ar';
export {
  SETUP_DETAILS_PATH,
  SETUP_PHASES_PATH,
  SETUP_BUDGET_PATH,
  SETUP_REVIEW_PATH,
  PROJECT_HOME_PATH,
  PROJECT_WELCOME_PATH,
  WELCOME_PARAM,
  PROJECTS_PATH,
  PHASES_PATH,
  phasePath,
  phaseSchedulePath,
} from './ui/routes';

// The readiness gate (3.15) is composed by the app: it saves the phase through these, with the confirmed gaps.
export { readPhaseForm, savePhaseSchedule } from './ui/phase-service';
export type { PhaseFormState } from './ui/phase-actions';
