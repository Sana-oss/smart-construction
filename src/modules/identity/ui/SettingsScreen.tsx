// «الإعدادات» (design S04.1; owner's decision of 22 Nov 2026: every row of the design). The language and the currency are what the app is
// (Arabic, LYD); the appearance is the brand's dark one. The weekly report row (3.21) is the owner's and links to its screen.
// D18 (6 Dec 2026): the task and payment notifications are daily emails, the owner's, set on the weekly report's screen (they share its
// email); others see «للمالك». The sync row opens «حالة المزامنة» (/sync) while the flag 'offline' is on. Server Component: display only.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { settingsTextAr as t } from './settings-messages.ar';
import { SignOutButton } from './SignOutButton';
import styles from './members.module.css';

interface Props {
  backHref: string;
  /** The owner's weekly report and daily alerts: their state and their screen. Null for someone who is not the open project's owner. */
  weeklyReport: { enabled: boolean; taskAlerts: boolean; paymentAlerts: boolean; href: string; alertsHref: string } | null;
  /** «حالة المزامنة», or null when the feature flag 'offline' is off. */
  syncHref: string | null;
}

function Row({ title, note, value, href }: { title: string; note: string; value: ReactNode; href?: string }) {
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
          <span className={styles.badge}>
            {value}
          </span>
        )}
      </span>
    </li>
  );
}

export function SettingsScreen({ backHref, weeklyReport, syncHref }: Props) {
  const r = t.rows;
  const alert = (on: boolean | undefined) => (weeklyReport ? (on ? t.on : t.off) : t.ownerOnly);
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
          <Row
            title={r.taskNotifications.title}
            note={r.taskNotifications.note}
            value={alert(weeklyReport?.taskAlerts)}
            href={weeklyReport?.alertsHref}
          />
          <Row
            title={r.paymentNotifications.title}
            note={r.paymentNotifications.note}
            value={alert(weeklyReport?.paymentAlerts)}
            href={weeklyReport?.alertsHref}
          />
          <Row title={r.appearance.title} note={r.appearance.note} value={r.appearance.value} />
          <Row title={r.sync.title} note={r.sync.note} value={syncHref ? r.sync.open : t.off} href={syncHref ?? undefined} />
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
