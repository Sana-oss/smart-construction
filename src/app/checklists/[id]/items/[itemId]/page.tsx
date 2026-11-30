import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getItemVideosView, VideoList } from '@/modules/knowledge';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import {
  checklistPath,
  checklistTextAr,
  CheckItemForm,
  getChecklistDetailView,
  getCheckPhotoUrl,
  handoverPath,
  READINESS_PATH,
  newIssuePath,
  recordCheckAction,
  stopPlanPath,
} from '@/modules/quality';

export const metadata = { title: `${checklistTextAr.item.pageTitle} · ركيزة` };

// Recording the check of one item (design S26.2). No bottom navigation: a form keeps its save button at the bottom.
export default async function CheckItemPage({ params }: { params: Promise<{ id: string; itemId: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { id, itemId } = await params;
  const detail = await getChecklistDetailView(project.id, id);
  const item = detail?.items.find((i) => i.id === itemId);
  if (!detail || !item) notFound();
  // Learning videos (0046): the videos of this item's template item, for pre-pour lists and trade packs, while the flag 'videos' is on.
  const videos = await isFeatureEnabled('videos') ? await getItemVideosView(detail.checklist.templateId, item.position) : [];
  return (
    <CheckItemForm
      action={recordCheckAction.bind(null, detail.checklist.id, item.id)}
      item={item}
      photoUrl={await getCheckPhotoUrl(item.photoPath)}
      checklistTitle={detail.checklist.title}
      kind={detail.checklist.kind}
      // A problem in a pre-pour or a trade pack check (3.22) can open a linked defect (3.17).
      newIssueHref={detail.checklist.kind === 'hold_point' || detail.checklist.kind === 'trade' ? newIssuePath({ checklistId: detail.checklist.id, itemId: item.id }) : null}
      learn={<VideoList videos={videos} />}
      backHref={
        detail.checklist.kind === 'readiness'
          ? READINESS_PATH
          : detail.checklist.kind === 'safe_stop' && detail.checklist.phaseId
            ? stopPlanPath(detail.checklist.phaseId)
            : detail.checklist.kind === 'closing' && detail.checklist.phaseId
              ? handoverPath(detail.checklist.phaseId)
              : checklistPath(detail.checklist.id)
      }
    />
  );
}
