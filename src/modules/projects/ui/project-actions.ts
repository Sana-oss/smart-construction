'use server';

// Server Actions of «مشاريعي» (S08.1): open a project (it becomes the active one), archive, restore. Each runs as the signed-in
// user (RLS); the browser's id is checked by the domain (a uuid), and the database decides who may change a project.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { writeActiveProjectCookie } from '@/platform/active-project';
import { createServerSupabase } from '@/platform/supabase/server';
import { changeProjectStatus } from '../application/my-projects';
import { isProjectId, type ProjectStatus } from '../domain/project-choice';
import { supabaseProjectGateway } from '../infra/supabase-project-gateway';
import { PROJECT_HOME_PATH, PROJECTS_PATH } from './routes';

/** Make a project the one the owner works on. Only a project the user can read (and that is active) is accepted. */
export async function openProjectAction(projectId: string): Promise<void> {
  if (!isProjectId(projectId)) redirect(PROJECTS_PATH);
  const gateway = supabaseProjectGateway(await createServerSupabase());
  if (!(await gateway.activeProjectIds()).includes(projectId)) redirect(PROJECTS_PATH);
  await writeActiveProjectCookie(projectId);
  revalidatePath('/', 'layout');
  redirect(PROJECT_HOME_PATH);
}

async function change(projectId: string, status: ProjectStatus, done: 'archived' | 'restored'): Promise<void> {
  const result = await changeProjectStatus(supabaseProjectGateway(await createServerSupabase()), projectId, status);
  revalidatePath('/', 'layout');
  redirect(`${PROJECTS_PATH}?${result.status === 'updated' ? `done=${done}` : `failed=${result.reason}`}`);
}

export async function archiveProjectAction(projectId: string): Promise<void> {
  await change(projectId, 'archived', 'archived');
}

export async function restoreProjectAction(projectId: string): Promise<void> {
  await change(projectId, 'active', 'restored');
}
