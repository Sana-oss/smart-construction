import { notFound, redirect } from 'next/navigation';
import { isUuid, todayInTripoli } from '@/shared-kernel';
import { ExtraForm, extrasTextAr, EXTRAS_PATH, getContractsView, getExtrasView, updateExtraAction } from '@/modules/finance';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMyProject, SETUP_DETAILS_PATH, StructuralWarning } from '@/modules/projects';
import { BottomNav } from '../../../../_shell/BottomNav';

export const metadata = { title: `${extrasTextAr.edit.pageTitle} · ركيزة` };

// Edit one extra work or change (FR-FIN-10; owner's decision of 22 Nov 2026): every field, at any time; an approved work whose value or
// status changes asks for a confirmation first (D2). Only a work of the open project is found (RLS); any other id is "not found".
export default async function EditExtraPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const [view, contracts] = await Promise.all([getExtrasView(project), getContractsView(project.id)]);
  const extra = view.extras.find((e) => e.id === id.toLowerCase());
  if (!extra) notFound();
  return (
    <>
      <ExtraForm
        phases={project.phases.map((p) => ({ id: p.id, name: p.name }))}
        contracts={contracts.contracts.map((c) => ({ id: c.id, title: c.title }))}
        today={todayInTripoli()}
        backHref={EXTRAS_PATH}
        // Engineering review §5.3, as on the new-work form.
        notice={<StructuralWarning />}
        edit={{
          action: updateExtraAction.bind(null, extra.id),
          initial: {
            title: extra.title,
            cost: extra.costLyd,
            occurredOn: extra.occurredOn,
            status: extra.status,
            phaseId: extra.phaseId ?? '',
            contractId: extra.contractId ?? '',
            note: extra.note ?? '',
          },
        }}
      />
      <BottomNav active="home" />
    </>
  );
}
