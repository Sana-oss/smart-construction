// The project's design references (engineering review §5.4): every member reads them; the owner has a link to edit them.
// Server Component.

import Link from 'next/link';
import { DESIGN_REF_FIELDS, isEmptyDesignRefs, type DesignRefs } from '../domain/design-refs';
import { BackIcon } from './icons';
import { designRefsTextAr as t } from './messages.ar';
import { DESIGN_REFS_EDIT_PATH } from './routes';
import styles from './wizard.module.css';

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));

interface Props {
  refs: (DesignRefs & { updatedAt: string }) | null;
  canEdit: boolean;
  saved: boolean;
  backHref: string;
}

export function DesignRefsScreen({ refs, canEdit, saved, backHref }: Props) {
  const empty = isEmptyDesignRefs(refs);
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {saved && (
          <p role="status" className={styles.info}>
            {t.saved}
          </p>
        )}
        {empty ? (
          <div className={styles.info}>
            <strong>{t.empty}</strong>
            <p>{canEdit ? t.emptyOwner : t.emptyMember}</p>
          </div>
        ) : (
          <dl className={styles.list} aria-label={t.title}>
            {DESIGN_REF_FIELDS.map((f) => {
              const v = refs![f];
              return (
                <div key={f} className={styles.listRow}>
                  <dt className={styles.rowText}>
                    <strong>{t.fields[f]}</strong>
                  </dt>
                  <dd>{v === null ? t.none : f === 'drawingsRevisedOn' ? dateAr(v) : <bdi>{v}</bdi>}</dd>
                </div>
              );
            })}
          </dl>
        )}
        {refs && <p className={styles.helper}>{t.updated(dateAr(refs.updatedAt))}</p>}
        <p className={styles.helper}>{t.note}</p>
      </div>

      {canEdit && (
        <div className={styles.actions}>
          <Link href={DESIGN_REFS_EDIT_PATH} className={styles.primary}>
            {t.edit}
          </Link>
        </div>
      )}
    </main>
  );
}
