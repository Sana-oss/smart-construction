// «عن ركيزة» (owner's decisions of 7 Dec 2026), opened from «الإعدادات»: what the system does and does not do, and the running
// version. No design screen exists for it; it uses the settings screen's pieces. Server Component, display only.

import Link from 'next/link';
import type { AppVersion } from '../domain/app-version';
import { longDateAr } from './share-dates';
import { aboutTextAr as t } from './settings-messages.ar';
import styles from './members.module.css';

/** ltr: a code (0.1.0, 01d2921) reads left to right; an Arabic date does not. */
function Row({ title, value, ltr = false }: { title: string; value: string; ltr?: boolean }) {
  return (
    <li className={styles.row}>
      <span className={styles.rowText}>
        <strong>{title}</strong>
      </span>
      <span className={styles.rowValue} dir={ltr ? 'ltr' : undefined}>
        {value}
      </span>
    </li>
  );
}

export function AboutScreen({ version, backHref }: { version: AppVersion; backHref: string }) {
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
        <p>{t.intro}</p>

        <section className={styles.section} aria-labelledby="about-safety">
          <h2 id="about-safety" className={styles.sectionTitle}>
            {t.safety.title}
          </h2>
          <div className={styles.info}>
            <p>
              <strong>{t.safety.body}</strong>
            </p>
            <p>{t.safety.review}</p>
            <p>{t.safety.warnings}</p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="about-version">
          <h2 id="about-version" className={styles.sectionTitle}>
            {t.version.title}
          </h2>
          <ul className={styles.list} aria-labelledby="about-version">
            <Row title={t.version.number} value={version.version} ltr />
            <Row title={t.version.build} value={version.build ?? t.version.unknown} ltr={version.build !== null} />
            <Row title={t.version.builtOn} value={version.builtAt ? longDateAr(version.builtAt) : t.version.unknown} />
          </ul>
        </section>
      </div>
    </main>
  );
}
