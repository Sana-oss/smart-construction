import { notFound, redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getItemDetailView, itemPath, PurchaseForm, qtyTextAr } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { isAiSpeechConfigured } from '@/platform/ai/openai-compatible';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { proposePurchaseFromRecordingAction, proposePurchaseFromSpeechAction } from '@/modules/materials';
import { recordPurchaseAction } from './actions';

export const metadata = { title: `${qtyTextAr.purchaseForm.pageTitle} · ركيزة` };

// Record a purchase for one line (design S21.1). No bottom navigation: a form keeps its save button at the bottom.
export default async function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { id } = await params;
  const detail = await getItemDetailView(project.id, id);
  if (!detail) notFound();
  const { item } = detail;
  // Voice fill-in for those who write money, while the flag 'voice' is on (6 Dec 2026); the actions are bound to this line.
  const voice =
    (await isFeatureEnabled('voice')) && project.access.canWriteMoney
      ? {
          backup: isAiSpeechConfigured(),
          fromSpeech: proposePurchaseFromSpeechAction.bind(null, item.id),
          fromRecording: proposePurchaseFromRecordingAction.bind(null, item.id),
        }
      : null;
  return (
    <PurchaseForm
      action={recordPurchaseAction.bind(null, item.id, item.unit)}
      material={item.material}
      unit={item.unit}
      phaseName={project.phases.find((p) => p.id === item.phaseId)?.name ?? null}
      today={todayInTripoli()}
      backHref={itemPath(item.id)}
      voice={voice}
    />
  );
}
