// Reads for Server Components (pages). Server-only: they use the signed-in user's session cookie, so RLS applies.

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { readActiveProjectCookie } from '@/platform/active-project';
import { createServerSupabase } from '@/platform/supabase/server';
import { listMyProjects, resolveMyProject, type MyProjectsView } from '../application/my-projects';
import type { MyProject, TemplatePhase } from '../application/project-gateway';
import type { ProjectAccess } from '../domain/project-access';
import { supabaseProjectGateway } from '../infra/supabase-project-gateway';
import type { PhaseTask } from '../application/tasks';
import { supabaseTaskGateway } from '../infra/supabase-task-gateway';
import { getDesignRefs } from '../application/design-refs';
import { supabaseDesignRefsStore } from '../infra/supabase-design-refs-store';
import { getSiteLocation } from '../application/site-location';
import { supabaseSiteLocationStore } from '../infra/supabase-site-location-store';
import { PROJECTS_PATH } from './routes';

/**
 * The project the signed-in user works on, or null when they have none (the pages then send them to the wizard). With several
 * projects and no valid saved choice the owner is sent to «مشاريعي» (decision D11). Once per request (cache): every page asks.
 */
const resolveCurrent = cache(async () => resolveMyProject(supabaseProjectGateway(await createServerSupabase()), await readActiveProjectCookie()));

export const getMyProject = cache(async (): Promise<MyProject | null> => {
  const resolved = await resolveCurrent();
  if (resolved.kind === 'pick') redirect(PROJECTS_PATH);
  return resolved.kind === 'project' ? resolved.project : null;
});

/** What the user is in the project they work on, or null (no project, or none chosen). Never redirects: the navigation bar asks it on «مشاريعي» too. */
export const getMyAccess = cache(async (): Promise<ProjectAccess | null> => {
  const resolved = await resolveCurrent();
  return resolved.kind === 'project' ? resolved.project.access : null;
});

/** Every project of the user, active ones first, and whether one more may be added (S08.1). */
export async function getMyProjects(): Promise<MyProjectsView> {
  return listMyProjects(supabaseProjectGateway(await createServerSupabase()));
}

/** The id of the project the cookie names, only so «مشاريعي» can mark it. */
export async function getSavedProjectId(): Promise<string | null> {
  return readActiveProjectCookie();
}

export async function getPhaseTemplate(): Promise<TemplatePhase[]> {
  return supabaseProjectGateway(await createServerSupabase()).phaseTemplate();
}

/** All tasks of the project, oldest first (FR-PRJ-04). */
export async function getProjectTasks(projectId: string): Promise<PhaseTask[]> {
  return supabaseTaskGateway(await createServerSupabase()).projectTasks(projectId);
}

/** The project's design references (§5.4), or null when none were saved. */
export async function getDesignRefsView(projectId: string) {
  return getDesignRefs(supabaseDesignRefsStore(await createServerSupabase()), projectId);
}

/** Where the plot is (FR-PRJ-07), or null when no pin was saved. */
export async function getSiteLocationView(projectId: string) {
  return getSiteLocation(supabaseSiteLocationStore(await createServerSupabase()), projectId);
}
