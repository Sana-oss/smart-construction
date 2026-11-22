// «أعضاء المشروع» (design S03.1): the project's members, each with role and whether they see money, and the invitation button.
// Server Component: only displays what the use cases returned (R5).

import Link from 'next/link';
import { MAX_MEMBERS } from '../domain/member-role';
import type { MemberRow } from '../application/project-members';
import { memberTextAr, roleTitleAr } from './member-messages.ar';
import { MEMBER_NEW_PATH, memberPath } from './routes';
import styles from './members.module.css';

const t = memberTextAr;

interface Props {
  projectName: string;
  ownerName: string;
  members: MemberRow[];
  backHref: string;
  notice?: 'added' | 'changed' | 'removed' | null;
  failure?: keyof typeof t.failed | null;
}

export function MembersList({ projectName, ownerName, members, backHref, notice = null, failure = null }: Props) {
  const full = members.length >= MAX_MEMBERS;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <span aria-hidden="true">›</span>
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle(projectName)}</p>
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
        <div className={styles.info}>
          <p>{t.intro}</p>
          <p>{t.never}</p>
        </div>

        <ul className={styles.list} aria-label={t.title}>
          <li className={styles.row}>
            <span className={styles.rowText}>
              <strong>
                {ownerName}
                <span className={styles.badge}>{t.ownerRow}</span>
              </strong>
            </span>
          </li>
          {members.map((m) => (
            <li key={m.userId} className={styles.row}>
              <span className={styles.rowText}>
                <strong>
                  {m.fullName}
                  <span className={styles.badge}>{roleTitleAr[m.role]}</span>
                </strong>
                <small>{m.canSeeMoney ? t.moneyOn : t.moneyOff}</small>
              </span>
              <span className={styles.rowValue}>
                <Link href={memberPath(m.userId)} className={styles.linkButton} aria-label={t.openLabel(m.fullName)}>
                  {t.open}
                </Link>
              </span>
            </li>
          ))}
        </ul>
        {members.length === 0 && (
          <div className={`${styles.list} ${styles.empty}`}>
            <strong>{t.empty}</strong>
            <p>{t.emptyNote}</p>
          </div>
        )}

        {full ? (
          <p role="note" className={styles.hint}>
            {t.limit(MAX_MEMBERS)}
          </p>
        ) : (
          <Link href={MEMBER_NEW_PATH} className={styles.primary}>
            {t.invite}
          </Link>
        )}
      </div>
    </main>
  );
}
