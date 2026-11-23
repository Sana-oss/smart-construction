/* global self, caches, fetch, URL, Response */
// Rakeeza service worker (3.20; owner's decisions of 23 Nov 2026). Hand-written, no library, so every line can be explained.
// What it does: keeps the quick-expense page («مصروف سريع») and «حالة المزامنة» on the phone with the app files they need, so they
// open with no signal. It never stores what the owner types: waiting expenses live in IndexedDB and are sent by the page itself.
// Strategy: always try the network first; the copy on the phone is used only when the network fails. So with a signal the owner
// always gets the current page, and a new version of the app replaces the old files on its own.
// Installed and removed by OfflineSync (feature flag 'offline'); the page cache is cleared on sign-out.

const PAGES = 'rk-pages-v1'; // pages with the user's project names: cleared on sign-out (platform/offline/device-store.ts)
const ASSETS = 'rk-assets-v1'; // the app's scripts, styles and fonts: the same for everyone
const OFFLINE_PAGES = ['/expenses/new', '/sync'];

// The page shown for any other address with no signal: plain Arabic, no script.
const FALLBACK = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>لا يوجد اتصال · ركيزة</title><style>body{font-family:system-ui,sans-serif;background:#1f1f1f;color:#f5f5f5;padding:24px;line-height:1.7}
a{display:block;margin-block:12px;padding:14px;border-radius:12px;background:#f5f5f5;color:#1f1f1f;text-align:center;text-decoration:none}</style></head>
<body><h1>لا يوجد اتصال</h1><p>هذه الصفحة تحتاج اتصالًا. يمكنك تسجيل مصروف سريع الآن، ويُرسل عند عودة الاتصال.</p>
<a href="/expenses/new">مصروف سريع</a><a href="/sync">حالة المزامنة</a></body></html>`;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  // Remove the caches of older versions of this file.
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rk-') && k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isAsset = (url) => url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/brand/');

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // Server Actions and every write go straight to the network
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Next.js page data for client-side navigation: not kept (with no signal Next.js then loads the full page, served below).
  if (url.searchParams.has('_rsc') || req.headers.get('RSC') === '1') return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (OFFLINE_PAGES.includes(url.pathname) && res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(url.pathname, { cacheName: PAGES, ignoreVary: true, ignoreSearch: true })) ?? new Response(FALLBACK, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })),
    );
    return;
  }

  if (isAsset(url)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(ASSETS).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req, { cacheName: ASSETS, ignoreVary: true })) ?? Response.error()),
    );
  }
});
