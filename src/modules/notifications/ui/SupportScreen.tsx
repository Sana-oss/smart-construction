// «الدعم والتواصل» (FR-NTF-08; no design screen: built in the style of the other settings screens). The form, then the user's own past
// messages. Server Component: only displays.

import Link from 'next/link';
import type { SupportRow } from '../application/support';
import { SUPPORT_KIND_AR } from '../domain/support';
import { supportTextAr as t } from './messages.ar';
import type { SupportFormState } from './support-form-state';
import { SupportForm } from './SupportForm';
import styles from './report.module.css';

const when = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Tripoli' }).format(new Date(iso));

interface Props {
  history: SupportRow[];
  backHref: string;
  action: (prev: SupportFormState, form: FormData) => Promise<SupportFormState>;
}

export function SupportScreen({ history, backHref, action }: Props) {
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
        </div>

        <SupportForm action={action} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.history.title}</h2>
          {history.length === 0 ? (
            <p className={styles.hint}>{t.history.empty}</p>
          ) : (
            <ul className={styles.list} aria-label={t.history.title}>
              {history.map((m) => (
                <li key={m.createdAt} className={styles.row}>
                  <span className={styles.rowText}>
                    <strong>
                      {when(m.createdAt)}
                      <span className={styles.badge}>{SUPPORT_KIND_AR[m.kind]}</span>
                    </strong>
                    <small>{m.message}</small>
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
