'use client';

// Set where the plot is (FR-PRJ-07): the owner only (the page checks; RLS enforces). Three ways that all fill the same two fields:
// a tap on the map or a drag of the pin, «موقعي الحالي» (the phone's position, asked only when pressed), or typing the numbers
// (also the way without a map: offline, or by keyboard). The point is checked by the domain when saved.

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { formatDegrees, validateSiteLocation, type SiteLocation } from '../domain/site-location';
import { BackIcon } from './icons';
import { siteTextAr as t } from './messages.ar';
import { removeSiteAction, saveSiteAction, type RemoveSiteState, type SiteFormState } from './site-actions';
import { SiteMap } from './SiteMap';
import site from './site.module.css';
import styles from './wizard.module.css';

const FORM_ID = 'site-form';
type Field = keyof SiteLocation;
const FIELDS: Field[] = ['latitude', 'longitude'];

type Locate = { kind: 'idle' } | { kind: 'busy' } | { kind: 'done'; meters: number } | { kind: 'error'; message: string };

interface Props {
  projectId: string;
  location: SiteLocation | null;
  backHref: string;
}

export function SiteForm({ projectId, location, backHref }: Props) {
  const [state, formAction, pending] = useActionState(saveSiteAction.bind(null, projectId), {} as SiteFormState);
  const [removeState, removeAction, removing] = useActionState(async (): Promise<RemoveSiteState> => removeSiteAction(projectId), {});
  const [values, setValues] = useState<Record<Field, string>>({
    latitude: location ? formatDegrees(location.latitude) : '',
    longitude: location ? formatDegrees(location.longitude) : '',
  });
  const [locate, setLocate] = useState<Locate>({ kind: 'idle' });
  const errors = state.fieldErrors ?? {};

  // The pin follows the fields whenever they hold a valid point.
  const checked = validateSiteLocation(values);
  const point = checked.ok ? checked.value : null;

  const pick = (p: SiteLocation) => setValues({ latitude: formatDegrees(p.latitude), longitude: formatDegrees(p.longitude) });

  const useMyPosition = () => {
    if (!('geolocation' in navigator)) {
      setLocate({ kind: 'error', message: t.locateErrors.unsupported });
      return;
    }
    setLocate({ kind: 'busy' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pick({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocate({ kind: 'done', meters: Math.round(pos.coords.accuracy) });
      },
      (err) => setLocate({ kind: 'error', message: err.code === err.PERMISSION_DENIED ? t.locateErrors.denied : t.locateErrors.failed }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };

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
        {state.formError && (
          <p role="alert" className={styles.errorSummary}>
            {state.formError}
          </p>
        )}
        {removeState.error && (
          <p role="alert" className={styles.errorSummary}>
            {removeState.error}
          </p>
        )}

        <div>
          <button type="button" className={styles.secondary} onClick={useMyPosition} disabled={locate.kind === 'busy'}>
            {locate.kind === 'busy' ? t.locating : t.locate}
          </button>
          <p className={styles.helper} role="status">
            {locate.kind === 'done' ? t.accuracy(locate.meters) : locate.kind === 'error' ? locate.message : t.locateNote}
          </p>
        </div>

        <div>
          <SiteMap point={point} onPick={pick} />
          <p className={styles.helper}>{t.pinHint}</p>
        </div>

        <form id={FORM_ID} action={formAction} noValidate className={site.row}>
          {FIELDS.map((f) => (
            <div key={f} className={styles.field}>
              <label htmlFor={f} className={styles.label}>
                {t.fields[f]}
              </label>
              <input
                id={f}
                name={f}
                type="text"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                className={`${styles.input} ${site.coords}`}
                value={values[f]}
                onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
                aria-invalid={errors[f] ? true : undefined}
                aria-describedby={errors[f] ? `${f}-error ${f}-hint` : `${f}-hint`}
              />
              <p id={`${f}-hint`} className={styles.helper}>
                {t.hints[f]}
              </p>
              {errors[f] && (
                <p id={`${f}-error`} className={styles.fieldError}>
                  {errors[f]}
                </p>
              )}
            </div>
          ))}
        </form>

        <p className={styles.helper}>{t.privacy}</p>

        {location && (
          <form action={removeAction}>
            <button type="submit" className={styles.secondary} disabled={removing}>
              {removing ? t.removing : t.remove}
            </button>
          </form>
        )}
      </div>

      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={pending}>
          {pending ? t.saving : t.save}
        </button>
        <Link href={backHref} className={styles.secondary}>
          {t.cancel}
        </Link>
      </div>
    </main>
  );
}
