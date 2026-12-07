// «الإعدادات» (design S04.1; owner's decision of 22 Nov 2026: every row of the design). The language and the currency are what the app is
// (Arabic, LYD); the appearance is the brand's dark one. The weekly report row (3.21) is the owner's and links to its screen.
// D18 (6 Dec 2026): the task and payment notifications are daily emails, the owner's, set on the weekly report's screen (they share its
// email); others see «للمالك». The sync row opens «حالة المزامنة» (/sync) while the flag 'offline' is on. Server Component: display only.
// 6 Dec 2026: the row «تطبيق ركيزة على هاتفك» (3.20, flag 'offline'). Whether this phone can install, or has, is known only in the
// browser, so the page passes the row's note and state in (client pieces from the app shell); this screen only places them.
// FR-ID-10 (6 Dec 2026): «حسابي» in the account section, for every signed-in user. «عن ركيزة» (6 Dec 2026) under it.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ABOUT_PATH, ACCOUNT_PATH } from './routes';
import { settingsTextAr as t } from './settings-messages.ar';
import { SignOutButton } from './SignOutButton';
import styles from './members.module.css';

interface Props {
  backHref: string;
  /** The owner's weekly report and daily alerts: their state and their screen. Null for someone who is not the open project's owner. */
  weeklyReport: { enabled: boolean; taskAlerts: boolean; paymentAlerts: boolean; href: string; alertsHref: string } | null;
  /** «حالة المزامنة», or null when the feature flag 'offline' is off. */
  syncHref: string | null;
  /** «تطبيق ركيزة على هاتفك»: its note and its state (worked out in the browser), or null when the flag 'offline' is off. */
  install: { note: ReactNode; value: ReactNode } | null;
  /** «الدعم والتواصل» (FR-NTF-08), or null when the user has no open project (a message is kept with its project). */
  supportHref: string | null;
}

function Row({ title, note, value, href }: { title: string; note: ReactNode; value: ReactNode; href?: string }) {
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

export function SettingsScreen({ backHref, weeklyReport, syncHref, install, supportHref }: Props) {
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
          {install && (
            <li className={styles.row}>
              <span className={styles.rowText}>
                <strong>{r.install.title}</strong>
                <small>{install.note}</small>
              </span>
              <span className={styles.rowValue}>{install.value}</span>
            </li>
          )}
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
          <ul className={styles.list} aria-label={t.account}>
            <Row title={t.accountRow.title} note={t.accountRow.note} value={t.accountRow.open} href={ACCOUNT_PATH} />
            <Row title={t.aboutRow.title} note={t.aboutRow.note} value={t.aboutRow.open} href={ABOUT_PATH} />
            {supportHref && <Row title={t.supportRow.title} note={t.supportRow.note} value={t.supportRow.open} href={supportHref} />}
          </ul>
          <SignOutButton />
        </section>

        <Link href={backHref} className={styles.primary}>
          {t.backButton}
        </Link>
      </div>
    </main>
  );
}
