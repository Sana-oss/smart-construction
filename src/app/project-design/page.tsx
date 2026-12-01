import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { DesignRefsScreen, designRefsTextAr, getDesignRefsView, getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../_shell/BottomNav';

export const metadata = { title: `${designRefsTextAr.title} · ركيزة` };

// The project's design references (engineering review §5.4): every member reads them, the owner edits them.
export default async function DesignRefsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const refs = await getDesignRefsView(project.id);
  const { saved } = await searchParams;
  return (
    <>
      <DesignRefsScreen refs={refs} canEdit={project.access.isOwner} saved={saved === '1'} backHref="/more" />
      <BottomNav active="more" />
    </>
  );
}
