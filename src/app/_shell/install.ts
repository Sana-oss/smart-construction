// Installing Rakeeza on the phone's home screen (3.20, feature flag 'offline'): what «المزيد» offers. Pure, so it is unit-tested.
//   Android / desktop Chrome: the browser says the app can be installed (event "beforeinstallprompt"): show an «تثبيت» button
//     that opens the browser's own install dialog.
//   iPhone / iPad: Safari has no such event and no button can install; show how to do it by hand (Share → Add to Home Screen).
//   Already opened from the home screen, or nothing to offer: show nothing.

export type InstallOffer = 'none' | 'button' | 'ios-hint';

export function installOffer(device: { installed: boolean; canPrompt: boolean; ios: boolean }): InstallOffer {
  if (device.installed) return 'none';
  if (device.canPrompt) return 'button';
  if (device.ios) return 'ios-hint';
  return 'none';
}

/** iPhone, iPod or iPad (an iPad says "Macintosh" but has a touch screen). */
export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
