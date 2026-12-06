import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { OfflineSync } from '@/modules/finance';
import { getSignedInUserId } from '@/modules/identity';
import { isFeatureEnabled } from '@/platform/feature-flags';
import { APP_BACKGROUND } from './_shell/brand-icon';
import { InstallListener } from './_shell/InstallPrompt';
import { thmanyah } from './fonts';
import './globals.css';

export const metadata = { title: 'ركيزة', manifest: '/manifest.webmanifest' };

// Phones first (owners use the system on site): fit the screen, respect notches.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // The status bar: the page background (--color-bg), the same as the installed app's (manifest.ts).
  themeColor: APP_BACKGROUND,
};

// 3.20: the sync of expenses kept on the phone runs in every page (it shows nothing); off with the feature flag 'offline'.
export default async function RootLayout({ children }: { children: ReactNode }) {
  const userId = await getSignedInUserId();
  // Signed out: the flags cannot be read (RLS), so the worker is left as it is (null) rather than removed.
  const offline = userId ? await isFeatureEnabled('offline') : null;
  return (
    <html lang="ar" dir="rtl" className={thmanyah.variable}>
      <body>
        {children}
        <OfflineSync enabled={offline} userId={userId} />
        {/* 3.20: keeps the browser's install offer for «المزيد» (flag 'offline'). */}
        {offline && <InstallListener />}
      </body>
    </html>
  );
}
