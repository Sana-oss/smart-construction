/* global URL, process */
// Security headers sent with every response (NFR-SEC). Each one closes a well-known browser risk:
//   X-Frame-Options / frame-ancestors: no other site may show our pages inside a frame (clickjacking:
//     tricking an owner into pressing "confirm" on a hidden page).
//   X-Content-Type-Options: the browser must not guess a file's type (an uploaded "image" run as a script).
//   Referrer-Policy: other sites learn only our address, not the page the owner came from.
//   Permissions-Policy: the app asks for the camera (receipt and site photos), since 27 Nov 2026 the microphone (voice fill-in
//     of the quick expense) and, since 7 Dec 2026, the location («موقعي الحالي» on «موقع الأرض», FR-PRJ-07, only when pressed),
//     all for this site only; nothing else.
// A full Content-Security-Policy for scripts is not set here: Next.js needs a per-request nonce for it,
// which is a separate, larger change.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(self)' },
];

import { readFileSync } from 'node:fs';

// «عن ركيزة» (settings, 6 Dec 2026): which version is running. Fixed when the app is built, so the phone shows the version it has.
// None of these is a secret: the version number, the commit Vercel built (VERCEL_GIT_COMMIT_SHA, set by Vercel at build time), and
// the build time.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const buildInfo = {
  APP_VERSION: pkg.version,
  APP_COMMIT: process.env.VERCEL_GIT_COMMIT_SHA ?? '',
  APP_BUILT_AT: new Date().toISOString(),
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Do not tell visitors which framework serves the site.
  poweredByHeader: false,
  // The development badge sits in the bottom-left corner, on top of the bottom navigation's «المزيد» tab, and
  // catches its taps. Development only; production never shows it.
  devIndicators: false,
  env: buildInfo,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // 3.20: the service worker is checked for a new version on every visit, never kept stale by a cache.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};
export default nextConfig;
