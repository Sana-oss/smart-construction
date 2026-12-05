import { Client } from 'pg';
import type { MarketAgentStore } from '../application/suggest-market-prices';

// The database as the role market_writer, for the weekly price agent (migration 0054): it may read the 'forecast' flag and the
// market list's names, and add a suggestion through market.suggest_price; nothing else. SERVER ONLY. The same login as the dollar's
// weekly job (MARKET_WRITER_DATABASE_URL, server environment only: R8), not the service role. The connection is written here again
// rather than imported from finance, because two L2 modules never import each other (R2). One connection per run.
export const marketAgentStore = (): MarketAgentStore => {
  let client: Client | null = null;
  const connect = async (): Promise<Client> => {
    if (client) return client;
    const connectionString = process.env.MARKET_WRITER_DATABASE_URL;
    if (!connectionString) throw new Error('MARKET_WRITER_DATABASE_URL is not set');
    // Encrypted always; the certificate is Supabase's own authority, which Node does not know (as in finance's market-writer-store).
    const c = new Client({ connectionString, connectionTimeoutMillis: 10_000, ssl: { rejectUnauthorized: false } });
    await c.connect();
    client = c;
    return c;
  };
  return {
    async forecastEnabled() {
      const { rows } = await (await connect()).query<{ enabled: boolean }>("select enabled from public.feature_flags where module = 'forecast'");
      return rows.length === 0 ? true : rows[0]!.enabled; // a missing row means on, as everywhere (platform/feature-flags.ts)
    },
    async materialNames() {
      const { rows } = await (await connect()).query<{ name: string }>('select name from market.agent_materials()');
      return rows.map((r) => r.name);
    },
    async suggest(s) {
      const { rows } = await (await connect()).query<{ added: boolean }>(
        'select market.suggest_price($1, $2::numeric, $3::date, $4, $5, $6) as added',
        [s.material, s.priceLyd, s.observedOn, s.city, s.sourceUrl, s.note],
      );
      return rows[0]?.added === true;
    },
    async close() {
      if (client) await client.end();
      client = null;
    },
  };
};
