import type { Metadata } from 'next';
import { getSharedReport, SharedInvalid, SharedReport, sharedTextAr } from '@/modules/identity';
import { overallProgress, progressByPhase } from '@/modules/projects';
import { pourTotals } from '@/modules/quality';

// The page the engineer opens with a share link (3.11, FR-ID-04): no account, read only, only what the owner chose. It is never
// indexed, never sends the address on to other sites, and is never cached (the token is in the address). The identity module reads
// it as the anonymous visitor through the share views; the progress and the concrete total come from the domains of projects and
// quality, composed here because identity may import neither (rule R2).
export const metadata: Metadata = {
  title: `${sharedTextAr.pageTitle} · ركيزة`,
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};
export const dynamic = 'force-dynamic';

export default async function SharedReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await getSharedReport(token);
  // Unknown, revoked, expired or mistyped: the same page, so it never tells which.
  if (!data) return <SharedInvalid />;

  const tasks = data.tasks.map((t) => ({ phaseId: t.phaseId, status: t.status }));
  const byPhase = progressByPhase(tasks);
  const progress = {
    overall: overallProgress(data.phases, tasks),
    byPhase: Object.fromEntries(data.phases.map((p) => [p.id, byPhase.get(p.id)?.percent ?? null])),
  };
  const totals = data.info.scope.includes('concrete') ? pourTotals(data.pours.map((p) => ({ qtyM3: p.qtyM3 }))) : null;
  return <SharedReport data={data} progress={progress} pourTotal={totals ? { totalM3: totals.totalM3.toFixed(3), count: totals.count } : null} />;
}
