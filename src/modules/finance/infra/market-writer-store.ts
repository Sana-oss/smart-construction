import { Client } from 'pg';
import type { RateStore } from '../application/record-market-rate';

// The database as the role market_writer (migration 0051): it may read the 'forecast' flag and call market.record_rate, nothing else.
// SERVER ONLY. MARKET_WRITER_DATABASE_URL is the connection string of the login rakeeza_market_job (a member of market_writer),
// created by hand with its password and kept only in the server environment (R8). Not the service role (plan q13).
// A direct Postgres connection, because the Supabase API only reaches the public schema and acts as a signed-in user or the service
// role; this is the one place the app uses the `pg` package. One short connection per run (the job runs once a week).
export const marketWriterStore = (): RateStore => {
  const withClient = async <T>(work: (client: Client) => Promise<T>): Promise<T> => {
    const connectionString = process.env.MARKET_WRITER_DATABASE_URL;
    if (!connectionString) throw new Error('MARKET_WRITER_DATABASE_URL is not set');
    // Encrypted always; the certificate is Supabase's own authority, which Node does not know, so it is not checked against a list.
    const client = new Client({ connectionString, connectionTimeoutMillis: 10_000, ssl: { rejectUnauthorized: false } });
    await client.connect();
    try {
      return await work(client);
    } finally {
      await client.end();
    }
  };
  return {
    forecastEnabled: () =>
      withClient(async (client) => {
        const { rows } = await client.query<{ enabled: boolean }>("select enabled from public.feature_flags where module = 'forecast'");
        return rows.length === 0 ? true : rows[0]!.enabled; // a missing row means on, as everywhere (platform/feature-flags.ts)
      }),
    recordRate: (day, currency, source) =>
      withClient(async (client) => {
        await client.query('select market.record_rate($1, $2, $3::date, $4::numeric, $5, $6::numeric, $7::numeric, $8::integer)', [
          currency,
          'parallel',
          day.observedOn,
          day.close,
          source,
          day.low,
          day.high,
          day.readings,
        ]);
      }),
  };
};
