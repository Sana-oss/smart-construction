import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DOCUMENTS_PATH, PHOTOS_PATH } from '@/modules/documents';
import { DECISION_PATH } from '@/modules/decisions';
import { ASSISTANT_PATH } from '@/modules/knowledge';
import { BUDGET_PATH, CASHFLOW_PATH, SYNC_PATH } from '@/modules/finance';
import { getMarketReviewView, MARKET_REVIEW_PATH, marketTextAr, PRICES_PATH } from '@/modules/materials';
import { getSignedInUserId, MEMBERS_PATH, SETTINGS_PATH, SHARE_PATH, SIGN_IN_PATH, SignOutButton } from '@/modules/identity';
import { SUPPORT_PATH, WEEKLY_REPORT_PATH } from '@/modules/notifications';
import { DESIGN_REFS_PATH, getMyProject, PROJECTS_PATH, SETUP_DETAILS_PATH, SITE_PATH } from '@/modules/projects';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { BottomNav } from '../_shell/BottomNav';
import { InstallPrompt } from '../_shell/InstallPrompt';
import { TOUR_PATH } from '../_shell/tour';
import { morePageTextAr as t } from '../messages.ar';
import styles from './more.module.css';

export const metadata = { title: `${t.pageTitle} · ركيزة` };

// «المزيد»: the screens without a tab of their own (design S07.1's «الفريق والوثائق والتقارير» row and the «المزيد» tab).
// Team and reports are not built yet, so only what exists is listed. Materials has its own tab (since 20 Nov 2026).
export default async function MorePage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const { access } = project;
  // 3.20: quick expenses kept on this phone with no signal (those who record expenses; feature flag 'offline').
  const offline = await isFeatureEnabled('offline');
  const showSync = access.canWriteMoney && offline;
  // 3.6: the assistant, for every member (feature flag 'assistant').
  const showAssistant = await isFeatureEnabled('assistant');
  // Phase B (2 Dec 2026): the guided tour, for every member (feature flag 'tour').
  const showTour = await isFeatureEnabled('tour');
  // FR-MAT-14: the review of market prices, for reviewers only (market_reviewers, 0052; feature flag 'forecast').
  const review = (await isFeatureEnabled('forecast')) ? await getMarketReviewView().catch(() => null) : null;

  const row = (href: string, title: string, note: string) => (
    <Link href={href} className={`${styles.row} ${styles.link}`}>
      <strong>{title}</strong>
      <small>{note}</small>
    </Link>
  );

  return (
    <>
      <main className={styles.screen}>
        <header className={styles.header}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </header>
        <div className={styles.content}>
          <div className={styles.list}>
            {row(PROJECTS_PATH, t.projects, t.projectsNote)}
            {/* The owner's screens, and the money screens for those who may see money (decision D11, slice 3). */}
            {access.isOwner && row(MEMBERS_PATH, t.members, t.membersNote)}
            {access.canSeeMoney && row(BUDGET_PATH, t.budget, t.budgetNote)}
            {access.canSeeMoney && row(DECISION_PATH, t.decision, t.decisionNote)}
            {access.canSeeMoney && row(CASHFLOW_PATH, t.cashflow, t.cashflowNote)}
            {access.canSeeMoney && row(PRICES_PATH, t.prices, t.pricesNote)}
            {/* Engineering review §5.4: the design references, for every member. */}
            {row(DESIGN_REFS_PATH, t.designRefs, t.designRefsNote)}
            {/* FR-PRJ-07: where the plot is, for every member (the owner sets it). */}
            {row(SITE_PATH, t.site, t.siteNote)}
            {row(DOCUMENTS_PATH, t.documents, t.documentsNote)}
            {row(PHOTOS_PATH, t.photos, t.photosNote)}
            {access.isOwner && row(SHARE_PATH, t.share, t.shareNote)}
            {access.isOwner && row(WEEKLY_REPORT_PATH, t.weeklyReport, t.weeklyReportNote)}
            {showAssistant && row(ASSISTANT_PATH, t.assistant, t.assistantNote)}
            {showTour && row(TOUR_PATH, t.tour, t.tourNote)}
            {showSync && row(SYNC_PATH, t.sync, t.syncNote)}
            {/* 3.20: install on the home screen, for every member (shown only where the phone can install). */}
            {offline && <InstallPrompt className={`${styles.row} ${styles.install}`} />}
            {review && row(MARKET_REVIEW_PATH, marketTextAr.review.moreLink, marketTextAr.review.moreNote(review.pending.length))}
            {/* FR-NTF-08: a message to the team, for every member. */}
            {row(SUPPORT_PATH, t.support, t.supportNote)}
            {row(SETTINGS_PATH, t.settings, t.settingsNote)}
          </div>
          <div className={styles.account}>
            <p className={styles.groupTitle}>{t.account}</p>
            <SignOutButton />
          </div>
        </div>
      </main>
      <BottomNav active="more" />
    </>
  );
}
