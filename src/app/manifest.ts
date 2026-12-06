import type { MetadataRoute } from 'next';
import { EXPENSE_NEW_PATH } from '@/modules/finance';
import { APP_BACKGROUND } from './_shell/brand-icon';
import { appManifestTextAr as t } from './messages.ar';

// The web app manifest (3.20): lets the owner add Rakeeza to the phone's home screen; it opens on the dashboard.
// Icons (6 Dec 2026): PNGs drawn from the logo (src/app/icons/, src/app/_shell/brand-icon.tsx), because Android needs PNG
// 192 and 512 and a "maskable" one it can cut into its own shape. iOS uses the Apple touch icon (src/app/apple-icon.tsx).
// Colours: the page background (--color-bg), so the status bar and the splash screen look like the app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: t.name,
    short_name: t.shortName,
    description: t.description,
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: APP_BACKGROUND,
    theme_color: APP_BACKGROUND,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // Long-press on the home-screen icon (Android): straight to the quick expense (design S14.1).
    shortcuts: [
      {
        name: t.quickExpense,
        short_name: t.quickExpense,
        description: t.quickExpenseNote,
        url: EXPENSE_NEW_PATH,
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
