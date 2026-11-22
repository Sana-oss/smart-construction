// «الإعدادات» (design S04.1; owner's decision of 22 Nov 2026: every row of the design). The language and the currency are what the app is
// (Arabic, LYD); the appearance is the brand's dark one; task and payment notifications and sync are not built yet and say «قريبًا»
// (3.20 offline, change register). The weekly report row (3.21) is the owner's and links to its screen. Server Component: display only.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { settingsTextAr as t } from './settings-messages.ar';
import { SignOutButton } from './SignOutButton';
import styles from './members.module.css';

interface Props {
  backHref: string;
  /** The owner's weekly report: its state and its screen. Null for someone who is not the open project's owner. */
  weeklyReport: { enabled: boolean; href: string } | null;
}

function Row({ title, note, value, href, soon = false }: { title: string; note: string; value: ReactNode; href?: string; soon?: boolean }) {
  return (
    <li className={styles.row}>
      <span className={styles.rowText}>
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
      <span className={styles.rowValue}>
        {href ? (
          <Link href={href} className={styles.linkButton} aria-label={`${title}: ${String(value)}`}>
            {value}
          </Link>
        ) : (
          <span className={styles.badge} aria-label={soon ? `${title}: ${t.soon}` : undefined}>
            {value}
          </span>
        )}
      </span>
    </li>
  );
}

export function SettingsScreen({ backHref, weeklyReport }: Props) {
  const r = t.rows;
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
        <ul className={styles.list} aria-label={t.title}>
          <Row title={r.language.title} note={r.language.note} value={r.language.value} />
          <Row title={r.currency.title} note={r.currency.note} value={r.currency.value} />
          <Row title={r.taskNotifications.title} note={r.taskNotifications.note} value={t.soon} soon />
          <Row title={r.paymentNotifications.title} note={r.paymentNotifications.note} value={t.soon} soon />
          <Row title={r.appearance.title} note={r.appearance.note} value={r.appearance.value} />
          <Row title={r.sync.title} note={r.sync.note} value={t.soon} soon />
          {weeklyReport && (
            <Row
              title={r.weeklyReport.title}
              note={r.weeklyReport.note}
              value={weeklyReport.enabled ? r.weeklyReport.on : r.weeklyReport.off}
              href={weeklyReport.href}
            />
          )}
        </ul>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.account}</h2>
          <SignOutButton />
        </section>

        <Link href={backHref} className={styles.primary}>
          {t.backButton}
        </Link>
      </div>
    </main>
  );
}
