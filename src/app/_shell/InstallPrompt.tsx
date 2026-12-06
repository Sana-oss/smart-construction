'use client';

// Installing Rakeeza on the phone (3.20, feature flag 'offline'). The parts share the browser's install event:
//   InstallListener: in the root layout (flag on). Chrome sends "beforeinstallprompt" once, early, on whatever page is open;
//     it is kept here so «المزيد» and «الإعدادات» can use it later. Keeping it also stops Chrome's own install bar.
//   InstallPrompt: a row in «المزيد»: an «تثبيت» button (Android, desktop Chrome) or the how-to hint (iPhone). Hidden once
//     the app is installed, or where the browser cannot install.
//   InstallNote + InstallValue: the row «تطبيق ركيزة على هاتفك» in «الإعدادات» (7 Dec 2026): always shown, with the state
//     («مثبّت», «تثبيت», how to on iPhone, or which browsers can).
// What to show is decided by installOffer (install.ts, unit-tested).

import { useEffect, useState } from 'react';
import { installPromptTextAr as t } from '../messages.ar';
import { installOffer, isIos, type InstallOffer } from './install';
import styles from './install.module.css';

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

/** The current offer, updated when the browser's install event arrives. null on the server and the first render, so the page the
 *  server sent and the browser's first render match. */
function useInstallOffer(): InstallOffer | null {
  const [offer, setOffer] = useState<InstallOffer | null>(null);
  useEffect(() => {
    const update = () => setOffer(currentOffer());
    update();
    listeners.add(update);
    return () => void listeners.delete(update);
  }, []);
  return offer;
}

/** Opens the browser's own install dialog. Chrome allows one prompt per event. */
async function install() {
  const e = saved;
  if (!e) return;
  await e.prompt();
  await e.userChoice.catch(() => undefined);
  saved = null;
  changed();
}

export function InstallPrompt({ className }: { className?: string }) {
  const offer = useInstallOffer();
  if (offer !== 'button' && offer !== 'ios-hint') return null;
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

/** «الإعدادات»: the row's note. */
export function InstallNote() {
  const offer = useInstallOffer();
  if (offer === 'ios-hint') return <>{t.iosNote}</>;
  if (offer === 'none') return <>{t.unavailableNote}</>;
  return <>{t.note}</>;
}

/** «الإعدادات»: the row's state, or the «تثبيت» button. */
export function InstallValue() {
  const offer = useInstallOffer();
  if (offer === 'button') {
    return (
      <button type="button" className={styles.action} data-install-button onClick={install}>
        {t.button}
      </button>
    );
  }
  if (offer === null) return null;
  const label = offer === 'installed' ? t.installed : offer === 'ios-hint' ? t.iosValue : t.unavailable;
  return <span className={styles.badge}>{label}</span>;
}
