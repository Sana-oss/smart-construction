// Wizard routes (one page per step, design S02.1, S02.2, S02.3, S02.5).
export const SETUP_DETAILS_PATH = '/setup/project';
export const SETUP_PHASES_PATH = '/setup/phases';
export const SETUP_BUDGET_PATH = '/setup/budget';
export const SETUP_REVIEW_PATH = '/setup/review';
/** «مشاريعي» (design S08.1): the owner's projects, to open one, archive or restore it, or add a new one. */
export const PROJECTS_PATH = '/projects';
/** Where an owner with a project lands (the dashboard later, FR-DSH-01). */
export const PROJECT_HOME_PATH = '/';
/** Added by the wizard when the owner's very first project was just created (the home screen opens the guided tour once). */
export const WELCOME_PARAM = 'welcome';
export const PROJECT_WELCOME_PATH = `${PROJECT_HOME_PATH}?${WELCOME_PARAM}=1`;
/** Phases screen (design S09.1) and one phase's status and dates. */
export const PHASES_PATH = '/phases';
/** The project's design references (engineering review §5.4): read by every member, edited by the owner. */
export const DESIGN_REFS_PATH = '/project-design';
export const DESIGN_REFS_EDIT_PATH = '/project-design/edit';
/** Where the plot is, on a map (FR-PRJ-07): read by every member, set by the owner. */
export const SITE_PATH = '/project-site';
export const SITE_EDIT_PATH = '/project-site/edit';
export const phasePath = (phaseId: string) => `/phases/${phaseId}`;
/** One phase's status and dates form (FR-PRJ-03); the phase page itself shows its tasks (FR-PRJ-04). */
export const phaseSchedulePath = (phaseId: string) => `/phases/${phaseId}/schedule`;
