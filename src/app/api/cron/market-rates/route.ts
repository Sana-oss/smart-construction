import { timingSafeEqual } from 'node:crypto';
import { fulusRateSource, marketWriterStore, recordTodaysRate } from '@/modules/finance';

// The weekly job that records the dollar's market rate (FR-FIN-14). Vercel Cron calls it (vercel.json: Thursdays 20:00 UTC, 22:00 in
// Tripoli) with "Authorization: Bearer <CRON_SECRET>"; any other caller gets 401. CRON_SECRET, FULUS_API_KEY and
// MARKET_WRITER_DATABASE_URL are server environment variables (R8). The answer says only what happened, never a key or an error text.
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
  const result = await recordTodaysRate(fulusRateSource(), marketWriterStore());
  const status = result.status === 'unavailable' ? 503 : 200;
  return Response.json(result.status === 'recorded' ? { status: result.status, observedOn: result.day.observedOn } : result, { status });
}
