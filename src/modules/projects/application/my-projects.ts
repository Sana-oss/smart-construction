import { chooseProject, canAddProject, isProjectId, type ProjectStatus } from '../domain/project-choice';
import type { MyProject, ProjectGateway, ProjectSummary, SetStatusOutcome } from './project-gateway';

// Use cases for several projects (3.2 «مشاريعي», S08.1; owner's decision D11, 21 Nov 2026).

export type ResolvedProject =
  | { kind: 'none' } // no active project: the wizard
  | { kind: 'pick' } // several, none chosen: «مشاريعي»
  | { kind: 'project'; project: MyProject };

/** The project the pages work on: the saved choice if it is still readable and active, the only one, or "pick". */
export async function resolveMyProject(gateway: ProjectGateway, savedId: string | null): Promise<ResolvedProject> {
  const ids = await gateway.activeProjectIds();
  const choice = chooseProject(ids, isProjectId(savedId) ? savedId : null);
  if (choice.kind !== 'use') return choice;
  const project = await gateway.projectById(choice.id);
  // It was listed a moment ago and cannot be read now (deleted or access taken away): start again from the list.
  return project ? { kind: 'project', project } : { kind: 'pick' };
}

export interface MyProjectsView {
  active: ProjectSummary[];
  archived: ProjectSummary[];
  /** May the owner add one more (the limit of five active)? */
  canAdd: boolean;
}

export async function listMyProjects(gateway: ProjectGateway): Promise<MyProjectsView> {
  const all = await gateway.listProjects();
  const active = all.filter((p) => p.status === 'active');
  // The limit of five counts the projects the caller OWNS (a project they were invited to is not theirs to count).
  return { active, archived: all.filter((p) => p.status === 'archived'), canAdd: canAddProject(active.filter((p) => p.myRole === 'owner').length) };
}

export async function changeProjectStatus(
  gateway: ProjectGateway,
  id: string,
  status: ProjectStatus,
): Promise<SetStatusOutcome> {
  if (!isProjectId(id)) return { status: 'failed', reason: 'not_allowed' };
  return gateway.setProjectStatus(id, status);
}
