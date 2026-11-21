// The expenses report as a CSV file (FR-FIN-05; owner's decision of 21 Nov 2026), for the same period as the report: the
// address carries the same ?period= (and ?from=&to=). Thin route: the numbers and the rows are the finance domain's; the
// phases (names, plan order) come from the projects module, as for the screen. Signed-in members only (RLS decides what is read).

import { todayInTripoli } from '@/shared-kernel';
import { expenseReportCsv, getExpenseReportView, parseExpenseFilter } from '@/modules/finance';
import { getSignedInUserId } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';

export async function GET(request: Request) {
  if (!(await getSignedInUserId())) return new Response('unauthorized', { status: 401 });
  const project = await getMyProject();
  if (!project) return new Response('no project', { status: 404 });

  const filter = parseExpenseFilter(Object.fromEntries(new URL(request.url).searchParams));
  // A file for «فترة محددة» with wrong dates must not quietly hold ALL the periods: it is refused, the screen says why.
  if (filter.periodError) return new Response(filter.periodError, { status: 400 });

  const today = todayInTripoli();
  const view = await getExpenseReportView({ id: project.id, phases: project.phases }, filter, today);
  return new Response(expenseReportCsv(view, project.phases), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="expenses-report-${today}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
