import { timingSafeEqual } from 'node:crypto';
import { runWeeklyReports } from '@/modules/notifications';

// The weekly report job (3.21, FR-NTF-01..05; decision D17 of 6 Dec 2026: it replaces the n8n workflow), and since D18 the daily task
// and payment alerts (FR-NTF-06, FR-NTF-07), sent in the same runs. Vercel Cron calls it three
// times a day (vercel.json: 07:00, 11:00, 15:00 UTC = 09:00, 13:00, 17:00 in Tripoli; the second and third are the retries) with
// "Authorization: Bearer <CRON_SECRET>"; any other caller gets 401. The database decides which reports are due. The answer gives only
// counts, never an address, a key or an error text.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request.headers.get('authorization'))) return new Response(null, { status: 401 });
  try {
    const result = await runWeeklyReports();
    return Response.json(result, { status: result.status === 'not_configured' ? 503 : 200 });
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503 });
  }
}
