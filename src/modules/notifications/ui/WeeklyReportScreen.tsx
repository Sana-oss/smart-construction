// «التقرير الأسبوعي» (3.21, FR-NTF-01/03/05; no design screen: built in the style of the other settings screens, decision of 22 Nov 2026).
// What the mail holds, the owner's settings, and the last sends. Server Component: only displays (R5).

import Link from 'next/link';
import type { ReportSettingsView } from '../application/report-settings';
import type { ReportFormState } from './report-form-state';
import { reportTextAr as t } from './messages.ar';
import { WeeklyReportForm } from './WeeklyReportForm';
import styles from './report.module.css';

const when = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Tripoli' }).format(new Date(iso));

interface Props {
  view: ReportSettingsView;
  backHref: string;
  action: (prev: ReportFormState, form: FormData) => Promise<ReportFormState>;
}

export function WeeklyReportScreen({ view, backHref, action }: Props) {
  const { settings, log } = view;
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
        <div className={styles.info}>
          <p>{t.intro}</p>
          <p>{t.reminder}</p>
          <p>{t.numbers}</p>
        </div>

        <WeeklyReportForm action={action} initial={settings} />
        {settings.updatedAt && <p className={styles.hint}>{t.lastSaved(when(settings.updatedAt))}</p>}

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.log.title}</h2>
          {log.length === 0 ? (
            <p className={styles.hint}>{t.log.empty}</p>
          ) : (
            <ul className={styles.list} aria-label={t.log.title}>
              {log.map((l) => (
                <li key={l.sentAt + l.status} className={styles.row}>
                  <span className={styles.rowText}>
                    <strong>
                      {when(l.sentAt)}
                      <span className={styles.badge}>{l.status === 'sent' ? t.log.sent : t.log.failed}</span>
                    </strong>
                    {l.status === 'failed' && <small>{t.log.retry}</small>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
