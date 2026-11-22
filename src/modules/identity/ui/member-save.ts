// Server-only wiring of the project members: the owner's use cases with the signed-in user's client (RLS: only the owner manages
// members). Called by the Server Actions and pages in src/app/members.

import { createServerSupabase } from '@/platform/supabase/server';
import { changeMember, inviteMember, leaveProject, listMembers, removeMember } from '../application/project-members';
import type { InviteInput } from '../domain/member-role';
import { supabaseMemberStore } from '../infra/supabase-member-store';

export async function getProjectMembers(projectId: string) {
  return listMembers(supabaseMemberStore(await createServerSupabase()), projectId);
}

export async function inviteProjectMember(projectId: string, input: InviteInput) {
  return inviteMember(supabaseMemberStore(await createServerSupabase()), projectId, input);
}

export async function changeProjectMember(command: { projectId: string; userId: string; role: string; canSeeMoney: boolean }) {
  return changeMember(supabaseMemberStore(await createServerSupabase()), command);
}

export async function removeProjectMember(command: { projectId: string; userId: string }) {
  return removeMember(supabaseMemberStore(await createServerSupabase()), command);
}

/** The signed-in member leaves the project (S08.1 «مغادرة»). */
export async function leaveProjectAsMember(command: { projectId: string; userId: string }) {
  return leaveProject(supabaseMemberStore(await createServerSupabase()), command);
}

