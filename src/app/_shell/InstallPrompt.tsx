'use client';

// Installing Rakeeza on the phone (3.20, feature flag 'offline'). Two parts that share the browser's install event:
//   InstallListener: in the root layout (flag on). Chrome sends "beforeinstallprompt" once, early, on whatever page is open;
//     it is kept here so «المزيد» can use it later. Keeping it also stops Chrome's own install bar from popping up.
//   InstallPrompt: a row in «المزيد»: an «تثبيت» button (Android, desktop Chrome) or the how-to hint (iPhone). Hidden once
//   the app is installed. What to show is decided by installOffer (install.ts, unit-tested).

import { useEffect, useState } from 'react';
import { installPromptTextAr as t } from '../messages.ar';
import { installOffer, isIos, type InstallOffer } from './install';

/** Chrome's install event (not in TypeScript's DOM types). */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let saved: InstallEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export function InstallListener() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      saved = e as InstallEvent;
      changed();
    };
    const onInstalled = () => {
      saved = null;
      changed();
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  return null;
}

function currentOffer(): InstallOffer {
  const installed =
    window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  return installOffer({ installed, canPrompt: saved !== null, ios: isIos(navigator.userAgent, navigator.maxTouchPoints) });
}

export function InstallPrompt({ className }: { className?: string }) {
  // 'none' on the server and the first render, so the page the server sent and the browser's first render match.
  const [offer, setOffer] = useState<InstallOffer>('none');

  useEffect(() => {
    const update = () => setOffer(currentOffer());
    update();
    listeners.add(update);
    return () => void listeners.delete(update);
  }, []);

  if (offer === 'none') return null;

  const install = async () => {
    const e = saved;
    if (!e) return;
    await e.prompt();
    await e.userChoice.catch(() => undefined);
    saved = null; // Chrome allows one prompt per event
    changed();
  };

  return (
    <div className={className}>
      <strong>{t.title}</strong>
      <small>{offer === 'ios-hint' ? t.iosNote : t.note}</small>
      {offer === 'button' && (
        <button type="button" data-install-button onClick={install}>
          {t.button}
        </button>
      )}
    </div>
  );
}
