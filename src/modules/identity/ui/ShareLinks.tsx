// The owner's share links (3.11, UC-28): what a link shows, the new-link form, and the list with each link's status. Server
// Component: the status and the days left come from the identity domain (shareStatus, daysLeft); this file only displays them (R5).

import Link from 'next/link';
import type { ShareLinkRow } from '../application/share-links';
import { daysLeft } from '../domain/share-link';
import { longDateAr, monthAr } from './share-dates';
import type { ShareFormState } from './share-form-state';
import { shareTextAr } from './share-messages.ar';
import { ShareLinkForm } from './ShareLinkForm';
import { ShareRevokeButton } from './ShareRevokeButton';
import styles from './share.module.css';

const t = shareTextAr;

interface Props {
  links: ShareLinkRow[];
  /** `now`, so the days left are those of the moment the page is made. */
  now: Date;
  /** Today in Libya, "YYYY-MM-DD" (the months offered for the period). */
  today: string;
  backHref: string;
  createAction: (prev: ShareFormState, form: FormData) => Promise<ShareFormState>;
  /** Bound by the page to one link (a Server Action). */
  revokeActionFor: (id: string) => () => Promise<void>;
  notice?: 'revoked' | null;
}

export function ShareLinks({ links, now, today, backHref, createAction, revokeActionFor, notice = null }: Props) {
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
        {notice && (
          <p role="status" className={styles.info}>
            {t.list.revoked}
          </p>
        )}
        <div className={styles.info}>
          <p>{t.intro}</p>
          <p>{t.never}</p>
          <p>{t.careNotes}</p>
        </div>

        <ShareLinkForm action={createAction} today={today} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.list.title}</h2>
          {links.length === 0 ? (
            <div className={`${styles.list} ${styles.empty}`}>
              <strong>{t.list.empty}</strong>
              <p>{t.list.emptyNote}</p>
            </div>
          ) : (
            <ul className={styles.list} aria-label={t.list.title}>
              {links.map((l) => {
                const name = l.label ?? t.list.unnamed;
                return (
                  <li key={l.id} className={styles.row}>
                    <span className={styles.rowText}>
                      <strong>
                        {name}
                        <span className={styles.badge}>{t.list.status[l.status]}</span>
                      </strong>
                      <small>{t.list.sections(l.scope.map((s) => t.form.scopes[s].title).join('، '))}</small>
                      {l.period && <small>{t.list.period(monthAr(l.period.from.slice(0, 7)))}</small>}
                      <small>
                        {l.status === 'active' ? `${t.list.daysLeft(daysLeft(l.expiresAt, now))} · ` : ''}
                        {t.created.until(longDateAr(l.expiresAt))}
                      </small>
                    </span>
                    <span className={styles.rowValue}>
                      {l.status === 'active' && (
                        <ShareRevokeButton action={revokeActionFor(l.id)} label={t.list.revoke} ariaLabel={t.list.revokeLabel(name)} confirm={t.list.revokeConfirm(name)} />
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
