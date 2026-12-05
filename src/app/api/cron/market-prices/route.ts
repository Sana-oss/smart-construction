import { timingSafeEqual } from 'node:crypto';
import { bulletinPageSource, marketAgentStore, suggestMarketPrices } from '@/modules/materials';

// The weekly price agent (FR-MAT-13; slice 4 of docs/forecast_plan.md). Vercel Cron calls it (vercel.json: Thursdays 21:00 UTC,
// 23:00 in Tripoli, an hour after the dollar's job) with "Authorization: Bearer <CRON_SECRET>"; any other caller gets 401.
// It only adds suggestions to the review queue; a reviewer approves each one. The answer says only what happened: counts, never a
// key, an error text or a price.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request.headers.get('authorization'))) return new Response(null, { status: 401 });
  const result = await suggestMarketPrices(bulletinPageSource(), marketAgentStore());
  // The outcome in the server log (Vercel keeps it an hour on the free plan): counts only.
  console.log(`[price-agent] ${JSON.stringify(result)}`);
  return Response.json(result, { status: result.status === 'unavailable' ? 503 : 200 });
}
