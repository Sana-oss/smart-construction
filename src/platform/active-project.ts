import { cookies } from 'next/headers';

// The project the owner is working on (owner's decision D11, 21 Nov 2026). A preference only: whoever reads it checks it against the
// projects the signed-in user can actually read (RLS), and anything that is not a project id is ignored by the caller. It is never
// proof of access. HttpOnly (no script reads it), SameSite lax, secure in production; cleared when the user signs out.

export const ACTIVE_PROJECT_COOKIE = 'rk_project';

export async function readActiveProjectCookie(): Promise<string | null> {
  return (await cookies()).get(ACTIVE_PROJECT_COOKIE)?.value ?? null;
}

/** Server Actions and Route Handlers only (a Server Component cannot write cookies). */
export async function writeActiveProjectCookie(projectId: string): Promise<void> {
  (await cookies()).set(ACTIVE_PROJECT_COOKIE, projectId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 90,
  });
}

export async function clearActiveProjectCookie(): Promise<void> {
  (await cookies()).delete(ACTIVE_PROJECT_COOKIE);
}
