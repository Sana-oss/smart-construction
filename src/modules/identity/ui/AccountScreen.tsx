// «حسابي» (FR-ID-10, owner's decisions of 7 Dec 2026), opened from «الإعدادات». No design screen exists for it; it uses the
// settings screen's header and the members screens' form pieces. Server Component: the forms are client components.

import Link from 'next/link';
import type { AccountView } from '../application/account';
import { NameForm, PasswordForm } from './AccountForms';
import { accountTextAr as t } from './account-messages.ar';
import styles from './members.module.css';

export function AccountScreen({ account, backHref }: { account: AccountView; backHref: string }) {
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <span aria-hidden="true">›</span>
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.content}>
        <section className={styles.section} aria-labelledby="account-details">
          <h2 id="account-details" className={styles.sectionTitle}>
            {t.details.title}
          </h2>
          <NameForm fullName={account.fullName} phone={account.phone} />
        </section>

        <section className={styles.section} aria-labelledby="account-password">
          <h2 id="account-password" className={styles.sectionTitle}>
            {t.password.title}
          </h2>
          <PasswordForm />
        </section>
      </div>
    </main>
  );
}
