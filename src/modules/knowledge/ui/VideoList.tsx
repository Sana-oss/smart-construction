// Learning videos of a phase or a check item (migration 0046). Server Component: links that open YouTube in a new tab (no embed:
// no tracking cookies on our pages and no data spent until the owner chooses to watch). Each says whether an engineer reviewed it.

import type { LearningVideo } from '../domain/videos';
import styles from './knowledge.module.css';
import { videoTextAr as t } from './messages.ar';

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

export function VideoList({ videos }: { videos: LearningVideo[] }) {
  if (videos.length === 0) return null;
  return (
    <section className={styles.videos} aria-labelledby="learning-videos">
      <h2 id="learning-videos" className={styles.sectionTitle}>
        {t.title}
      </h2>
      <ul className={styles.list} aria-label={t.title}>
        {videos.map((v) => (
          <li key={v.youtubeId} className={styles.item}>
            <a className={styles.videoLink} href={v.url} target="_blank" rel="noopener noreferrer">
              <strong>{v.title}</strong>
              <small>
                {v.channel} · {t.opensYoutube}
              </small>
            </a>
            <span className={styles.videoTag}>{v.reviewed && v.reviewedBy && v.reviewedOn ? t.reviewed(v.reviewedBy, dateAr(v.reviewedOn)) : t.unreviewed}</span>
          </li>
        ))}
      </ul>
      <p className={styles.hint}>{t.note}</p>
    </section>
  );
}
