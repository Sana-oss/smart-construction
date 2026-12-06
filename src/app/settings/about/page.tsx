import { redirect } from 'next/navigation';
import { AboutScreen, aboutTextAr, appVersion, getSignedInUserId, SETTINGS_PATH, SIGN_IN_PATH } from '@/modules/identity';
import { BottomNav } from '../../_shell/BottomNav';

export const metadata = { title: `${aboutTextAr.pageTitle} · ركيزة` };

// «عن ركيزة». Thin route: the screen lives in the identity module, next to «الإعدادات». The version values are fixed at build time
// (next.config.mjs, `env`).
export default async function AboutPage() {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const version = appVersion({
    version: process.env.APP_VERSION,
    commit: process.env.APP_COMMIT,
    builtAt: process.env.APP_BUILT_AT,
  });
  return (
    <>
      <AboutScreen version={version} backHref={SETTINGS_PATH} />
      <BottomNav active="more" />
    </>
  );
}
