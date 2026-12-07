// Where the plot is (FR-PRJ-07): every member sees the pin and can open it in a maps app; the owner has a link to set it.
// Server Component (the map inside is a Client Component).

import Link from 'next/link';
import { formatDegrees, geoUri, openStreetMapUrl, type SiteLocation } from '../domain/site-location';
import { BackIcon } from './icons';
import { siteTextAr as t } from './messages.ar';
import { SITE_EDIT_PATH } from './routes';
import { SiteMap } from './SiteMap';
import site from './site.module.css';
import styles from './wizard.module.css';

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(iso));

interface Props {
  location: (SiteLocation & { updatedAt: string }) | null;
  canEdit: boolean;
  notice: 'saved' | 'removed' | null;
  backHref: string;
}

export function SiteScreen({ location, canEdit, notice, backHref }: Props) {
  const point = location ? { latitude: location.latitude, longitude: location.longitude } : null;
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
        {notice && (
          <p role="status" className={styles.info}>
            {notice === 'saved' ? t.saved : t.removed}
          </p>
        )}
        {point ? (
          <>
            <SiteMap point={point} />
            <dl className={styles.list}>
              <div className={styles.listRow}>
                <dt className={styles.rowText}>
                  <strong>{t.coordinates}</strong>
                </dt>
                <dd className={site.coords} dir="ltr">
                  {formatDegrees(point.latitude)}, {formatDegrees(point.longitude)}
                </dd>
              </div>
            </dl>
            <div className={site.links}>
              <a href={openStreetMapUrl(point)} target="_blank" rel="noopener noreferrer">
                {t.openMap}
              </a>
              <a href={geoUri(point)}>{t.directions}</a>
            </div>
            <p className={styles.helper}>{t.updated(dateAr(location!.updatedAt))}</p>
          </>
        ) : (
          <div className={styles.info}>
            <strong>{t.empty}</strong>
            <p>{canEdit ? t.emptyOwner : t.emptyMember}</p>
          </div>
        )}
        <p className={styles.helper}>{t.privacy}</p>
      </div>

      {canEdit && (
        <div className={styles.actions}>
          <Link href={SITE_EDIT_PATH} className={styles.primary}>
            {point ? t.change : t.edit}
          </Link>
        </div>
      )}
    </main>
  );
}
