import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { getMarketReviewView, marketTextAr, MarketReviewScreen, type MarketReviewNotice } from '@/modules/materials';
import { LIBYA_DISTRICTS } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { todayInTripoli } from '@/shared-kernel';

export const metadata = { title: `${marketTextAr.review.pageTitle} · ركيزة` };

const NOTICES = ['approved', 'rejected', 'suggested', 'material_added', 'review_failed'] as const;

// Review of market prices (FR-MAT-14). Thin route: the screen lives in the materials module. Reviewers only (market_reviewers,
// 0052): anyone else gets «not found», as if the screen did not exist. Off with the 'forecast' flag (R6). Not tied to a project:
// market prices are global.
export default async function MarketReviewPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await isFeatureEnabled('forecast'))) notFound();
  const queue = await getMarketReviewView();
  if (!queue) notFound();
  const { done } = await searchParams;
  const notice: MarketReviewNotice = (NOTICES as readonly string[]).includes(done ?? '') ? (done as MarketReviewNotice) : null;
  return <MarketReviewScreen queue={queue} today={todayInTripoli()} cities={LIBYA_DISTRICTS} backHref="/more" notice={notice} />;
}
