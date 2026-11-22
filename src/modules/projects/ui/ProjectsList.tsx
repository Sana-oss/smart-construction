// «مشاريعي» (design S08.1; owner's decision D11): the owner's projects. Server Component: the counts and the limit come from the
// projects domain/use cases; this file only displays them (R5). Each active row opens its project (it becomes the active one);
// archiving and restoring are Server Actions bound by the page to one project.

import Link from 'next/link';
import type { MyProjectsView } from '../application/my-projects';
import type { ProjectSummary } from '../application/project-gateway';
import { projectsTextAr } from './messages.ar';
import { ProjectConfirmButton } from './ProjectConfirmButton';
import { SETUP_DETAILS_PATH } from './routes';
import styles from './projects.module.css';

const t = projectsTextAr;

interface Props {
  view: MyProjectsView;
  /** The project the cookie names (marked «المفتوح الآن»), or null. */
  currentId: string | null;
  backHref: string;
  openActionFor: (id: string) => () => Promise<void>;
  archiveActionFor: (id: string) => () => Promise<void>;
  restoreActionFor: (id: string) => () => Promise<void>;
  /** Bound by the page to one project: the member leaves it (S08.1, decision D11). */
  leaveActionFor: (id: string) => () => Promise<void>;
  notice?: 'archived' | 'restored' | 'left' | null;
  failure?: keyof typeof t.failed | null;
}

const place = (p: ProjectSummary) => [p.city, p.currentPhaseName ?? t.noCurrentPhase].filter(Boolean).join(' · ');

export function ProjectsList({ view, currentId, backHref, openActionFor, archiveActionFor, restoreActionFor, leaveActionFor, notice = null, failure = null }: Props) {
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
            {t.done[notice]}
          </p>
        )}
        {failure && (
          <p role="alert" className={styles.errorSummary}>
            {t.failed[failure]}
          </p>
        )}

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.active}</h2>
          {view.active.length === 0 ? (
            <div className={`${styles.list} ${styles.empty}`}>
              <strong>{t.empty}</strong>
            </div>
          ) : (
            <ul className={styles.list} aria-label={t.active}>
              {view.active.map((p) => (
                <li key={p.id} className={styles.row}>
                  <span className={styles.rowText}>
                    <strong>
                      {p.name}
                      <span className={styles.badge}>{p.myRole !== 'owner' ? t.tagInvited(p.myRole) : p.id === currentId ? t.tagCurrent : t.tagActive}</span>
                    </strong>
                    <small>{place(p)}</small>
                  </span>
                  <span className={styles.rowValue}>
                    <form action={openActionFor(p.id)}>
                      <button type="submit" className={styles.linkButton} aria-label={t.openLabel(p.name)}>
                        {t.open}
                      </button>
                    </form>
                    {p.myRole === 'owner' && (
                      <ProjectConfirmButton
                        action={archiveActionFor(p.id)}
                        label={t.archive}
                        ariaLabel={t.archiveLabel(p.name)}
                        confirm={t.archiveConfirm(p.name)}
                      />
                    )}
                    {p.myRole !== 'owner' && (
                      <ProjectConfirmButton
                        action={leaveActionFor(p.id)}
                        label={t.leave}
                        ariaLabel={t.leaveLabel(p.name)}
                        confirm={t.leaveConfirm(p.name)}
                      />
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {view.archived.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t.archived}</h2>
            <p className={styles.hint}>{t.archivedNote}</p>
            <ul className={styles.list} aria-label={t.archived}>
              {view.archived.map((p) => (
                <li key={p.id} className={styles.row}>
                  <span className={styles.rowText}>
                    <strong>
                      {p.name}
                      <span className={styles.badge}>{t.tagArchived}</span>
                    </strong>
                    <small>{place(p)}</small>
                  </span>
                  <span className={styles.rowValue}>
                    {p.myRole === 'owner' && (
                      <ProjectConfirmButton action={restoreActionFor(p.id)} label={t.restore} ariaLabel={t.restoreLabel(p.name)} />
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {view.canAdd ? (
          <Link href={SETUP_DETAILS_PATH} className={styles.primary}>
            {t.add}
          </Link>
        ) : (
          <p role="note" className={styles.hint}>
            {t.limitReached}
          </p>
        )}
      </div>
    </main>
  );
}
