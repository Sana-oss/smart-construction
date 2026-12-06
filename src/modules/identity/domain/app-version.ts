// «عن ركيزة» (settings, 7 Dec 2026): the running version, from the values fixed when the app was built (next.config.mjs). Pure.

export interface AppVersion {
  /** package.json "version", e.g. 0.1.0. */
  version: string;
  /** The first 7 characters of the commit Vercel built, or null (a build on a computer, not on Vercel). */
  build: string | null;
  /** When the app was built (ISO date-time), or null. */
  builtAt: string | null;
}

export function appVersion(raw: { version?: string; commit?: string; builtAt?: string }): AppVersion {
  const commit = (raw.commit ?? '').trim();
  const builtAt = (raw.builtAt ?? '').trim();
  return {
    version: (raw.version ?? '').trim() || '0.0.0',
    build: /^[0-9a-f]{7,40}$/i.test(commit) ? commit.slice(0, 7).toLowerCase() : null,
    builtAt: builtAt && !Number.isNaN(Date.parse(builtAt)) ? builtAt : null,
  };
}
