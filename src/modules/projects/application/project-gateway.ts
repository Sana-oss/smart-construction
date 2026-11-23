import type { PhaseTemplateRow, PlannedPhase } from '../domain/phase-plan';
import type { PhaseSchedule } from '../domain/phase-schedule';
import type { ProjectStatus } from '../domain/project-choice';
import type { ProjectAccess, ProjectRole } from '../domain/project-access';
import type { ProjectType } from '../domain/project-setup';

// Port: what the projects use cases need from storage. The Supabase adapter implements it; tests use a fake.

export interface TemplatePhase extends PhaseTemplateRow {
  description: string | null;
  /** 'unreviewed' until an engineer approves the template (CLAUDE.md: engineering content is reviewed data). */
  status: 'unreviewed' | 'approved';
}

export interface NewProject {
  name: string;
  city: string;
  projectType: ProjectType;
  buildingAreaM2: string;
  /** Money as canonical decimal strings (never JS numbers). */
  totalBudgetLyd: string;
  availableNowLyd: string;
  spentBeforeLyd: string;
  contingencyPct: string;
  phases: PlannedPhase[];
  overBudgetConfirmed: boolean;
}

export interface MyProject {
  /** What the caller is in this project. For a member WITHOUT money the money fields below are placeholders ('0.000', null): the screens that
   *  show them are closed to such a member (app/_shell/RequireAccess), and the database would not give them anyway (0035). */
  access: ProjectAccess;
  id: string;
  name: string;
  city: string | null;
  projectType: ProjectType;
  buildingAreaM2: string | null;
  totalBudgetLyd: string;
  spentBeforeLyd: string;
  contingencyPct: string;
  availableNowLyd: string | null;
  availableAsOf: string | null;
  /**
   * Sorted by position. id: needed by other modules to link a row to a phase (for example an expense).
   * Status and the four dates: FR-PRJ-03 (the phases screen, S09.1).
   */
  phases: ProjectPhase[];
}

export interface ProjectPhase extends PhaseSchedule {
  id: string;
  position: number;
  name: string;
}

export type PhaseUpdateFailure =
  | 'not_allowed' // not signed in, or no write access to this phase (RLS)
  | 'rejected' // the database refused the values (its own check of the same rules)
  | 'unavailable';

export type CreateProjectOutcome =
  | { status: 'created'; projectId: string }
  | { status: 'failed'; reason: 'too_many_projects' | 'not_signed_in' | 'unavailable' };

/** One row of «مشاريعي» (S08.1). */
export interface ProjectSummary {
  id: string;
  name: string;
  city: string | null;
  status: ProjectStatus;
  /** The phase in progress now, or null. */
  currentPhaseName: string | null;
  createdAt: string;
  /** The caller's part in it: 'owner', or the role of a member (an owner sees every project they own; a member those they were invited to). */
  myRole: ProjectRole;
}

export type SetStatusOutcome =
  | { status: 'updated' }
  | { status: 'failed'; reason: 'too_many_projects' | 'not_allowed' | 'unavailable' };

export interface ProjectGateway {
  phaseTemplate(): Promise<TemplatePhase[]>;
  /** Ids of the ACTIVE projects the signed-in user can read, oldest first. */
  activeProjectIds(): Promise<string[]>;
  /** One project with its phases (RLS decides whether the caller may read it), or null. */
  projectById(id: string): Promise<MyProject | null>;
  /** Every project the user can read, active ones first (S08.1). */
  listProjects(): Promise<ProjectSummary[]>;
  /** Archive or restore a project (its owner only; the database keeps the limit of five active, 0034). */
  setProjectStatus(id: string, status: ProjectStatus): Promise<SetStatusOutcome>;
  createFirstProject(project: NewProject): Promise<CreateProjectOutcome>;
  /**
   * Changes only the status and the four dates of one phase, with an audit row, in one transaction (0010).
   * startGaps (0027): the readiness gaps the owner confirmed when starting the phase; closeOpenIssues (0029): the open
   * defects the owner confirmed when finishing it. Both logged in the same transaction.
   * handoverGaps (0039, 3.23): null = the handover was not checked (feature flag off); [] = complete; otherwise the gaps the
   * owner confirmed. Recorded in phase_closing_checks when the phase becomes «مكتملة».
   */
  updatePhaseSchedule(
    phaseId: string,
    schedule: PhaseSchedule,
    startGaps?: string[] | null,
    closeOpenIssues?: string[] | null,
    handoverGaps?: string[] | null,
  ): Promise<{ status: 'updated' } | { status: 'failed'; reason: PhaseUpdateFailure }>;
}
