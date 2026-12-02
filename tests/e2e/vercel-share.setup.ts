import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

// The browser state every test starts from (playwright.config.ts → use.storageState).
//  - The guided tour opens by itself once for a member on a new device (2 Dec 2026). The tests are not about the tour (except
//    tour.spec.ts, which removes the mark), so every test browser starts with it marked seen; otherwise it would cover the page.
//  - Only for runs against a Vercel site behind Vercel's own sign-in (team default protection): E2E_VERCEL_SHARE_URL is a
//    temporary share link from the team's Vercel account (it expires; never commit it). Opening it once sets Vercel's access
//    cookie, which every test then reuses.

export const E2E_STATE_FILE = 'test-results/.auth/e2e-state.json';
/** The same key as TOUR_SEEN_KEY in src/app/_shell/tour.ts (the tests do not import the app's code). */
export const TOUR_SEEN_KEY = 'rakeeza.tour-seen';

export default async function globalSetup() {
  const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
  const origin = new URL(baseURL).origin;
  mkdirSync(dirname(E2E_STATE_FILE), { recursive: true });
  const shareUrl = process.env.E2E_VERCEL_SHARE_URL;
  if (!shareUrl) {
    writeFileSync(E2E_STATE_FILE, JSON.stringify({ cookies: [], origins: [{ origin, localStorage: [{ name: TOUR_SEEN_KEY, value: '1' }] }] }));
    return;
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(shareUrl);
  await page.evaluate((key) => window.localStorage.setItem(key, '1'), TOUR_SEEN_KEY);
  await page.context().storageState({ path: E2E_STATE_FILE });
  await browser.close();
}
