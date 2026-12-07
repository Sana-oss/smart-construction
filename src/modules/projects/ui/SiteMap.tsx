'use client';

// An OpenStreetMap map with the plot's pin (FR-PRJ-07). Leaflet (BSD-2, ~40 KB) is loaded only on this screen, after the page is shown
// (dynamic import: it needs the browser's window). Tiles come from tile.openstreetmap.org, which asks for the attribution shown on the
// map and for light use (a few owners, a few views each): https://operations.osmfoundation.org/policies/tiles/
// Read only (members) or editable (the owner's form): a tap on the map or a drag of the pin calls onPick. The numbers themselves are
// checked by the domain when the form is saved; the map only shows and picks a point.

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import type { Map as LeafletMap, Marker } from 'leaflet';
import { LIBYA_CENTER, type SiteLocation } from '../domain/site-location';
import { siteTextAr as t } from './messages.ar';
import styles from './site.module.css';

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
/** Libya as a whole when there is no pin; the street level when there is one. */
const ZOOM_COUNTRY = 5;
const ZOOM_SITE = 17;

interface Props {
  point: SiteLocation | null;
  onPick?: (point: SiteLocation) => void;
}

export function SiteMap({ point, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const pick = useRef(onPick);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    import('leaflet')
      .then((L) => {
        if (cancelled || !box.current || map.current) return;
        const start = point ?? LIBYA_CENTER;
        const m = L.map(box.current, { attributionControl: false }).setView([start.latitude, start.longitude], point ? ZOOM_SITE : ZOOM_COUNTRY);
        L.control.attribution({ prefix: false }).addAttribution(ATTRIBUTION).addTo(m);
        L.tileLayer(TILES, { maxZoom: 19 }).addTo(m);
        map.current = m;
        if (pick.current) {
          m.on('click', (e) => pick.current?.({ latitude: e.latlng.lat, longitude: e.latlng.lng }));
        }
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // The start point only: later points move the pin (below), they do not rebuild the map.
  }, []);

  // Place or move the pin when the point changes (typed, picked, or the phone's position).
  useEffect(() => {
    let cancelled = false;
    import('leaflet')
      .then((L) => {
        const m = map.current;
        if (cancelled || !m) return;
        if (!point) {
          marker.current?.remove();
          marker.current = null;
          return;
        }
        const at = L.latLng(point.latitude, point.longitude);
        if (!marker.current) {
          // The shape is an inner element: Leaflet places the outer one with a CSS transform that a rotation on it would turn too.
          const icon = L.divIcon({ className: styles.pin, html: `<span class="${styles.pinShape}"></span>`, iconSize: [28, 28], iconAnchor: [14, 28] });
          marker.current = L.marker(at, { icon, draggable: Boolean(pick.current), keyboard: false }).addTo(m);
          marker.current.on('dragend', () => {
            const p = marker.current?.getLatLng();
            if (p) pick.current?.({ latitude: p.lat, longitude: p.lng });
          });
        } else {
          marker.current.setLatLng(at);
        }
        // A point typed or taken from the phone may be off screen: bring it into view at the street level.
        if (!m.getBounds().contains(at)) m.setView(at, ZOOM_SITE);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [point]);

  if (failed) return <p className={styles.mapNote}>{t.mapUnavailable}</p>;
  return <div ref={box} className={styles.map} role="region" aria-label={t.mapLabel} dir="ltr" />;
}
