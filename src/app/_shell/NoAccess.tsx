// What a member sees on a screen that is not theirs (decision D11, slice 3). The database refuses them anyway (RLS, 0035); this only says so
// clearly instead of showing an empty screen or a refusal. A Server Component.

import Link from 'next/link';
import { PROJECT_HOME_PATH } from '@/modules/projects';
import { noAccessTextAr as t } from '../messages.ar';
import { BottomNav } from './BottomNav';
import styles from './no-access.module.css';

export function NoAccess({ kind }: { kind: 'money' | 'write' | 'owner' | 'area' }) {
  return (
    <>
      <main className={styles.screen}>
        <h1 className={styles.title}>{t.title}</h1>
        <p role="status" className={styles.note}>
          {t[kind]}
        </p>
        <Link href={PROJECT_HOME_PATH} className={styles.primary}>
          {t.home}
        </Link>
      </main>
      <BottomNav active="home" />
    </>
  );
}
