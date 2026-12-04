import { redirect } from 'next/navigation';
import { todayInTripoli } from '@/shared-kernel';
import { DecisionOverview, decisionTextAr, getComparison } from '@/modules/decisions';
import { getDollarOutlook } from '@/modules/finance';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { PRICES_PATH } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav, MORE_PATH } from '../_shell/BottomNav';

export const metadata = { title: `${decisionTextAr.overview.pageTitle} · ركيزة` };

// Continue or pause (design S18.1). Thin route: the screen lives in the decisions module (level 3), which reads the
// cash (finance) and the price log (materials) through their public APIs.
export default async function DecisionPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);

  const today = todayInTripoli();
  // The dollar card (FR-DEC-06): money is shown only to members who see it (D11), and the forecast only while its flag is on (R6).
  const showDollar = project.access.canSeeMoney && (await isFeatureEnabled('forecast'));
  const [view, dollar] = await Promise.all([getComparison(project, today), showDollar ? getDollarOutlook(today) : Promise.resolve(null)]);
  const { done } = await searchParams;
  return (
    <>
      <DecisionOverview
        view={view}
        phases={project.phases.map((p) => ({ id: p.id, name: p.name }))}
        backHref={MORE_PATH}
        pricesHref={PRICES_PATH}
        notice={done === 'saved' || done === 'reviewed' ? done : null}
        dollar={dollar}
      />
      <BottomNav active="more" />
    </>
  );
}
