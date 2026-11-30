// The phase guide «دليل المرحلة» (3.6 slice 1; FR-KNW-01, FR-KNW-02). Server Component: shows the approved entries the domain
// kept, each with who reviewed it, when, and its source (docs/ai_scope.md §6.2). No design screen exists for it (S10.1 links to it).

import Link from 'next/link';
import type { PhaseGuide } from '../domain/phase-guide';
import type { LearningVideo } from '../domain/videos';
import { BackIcon } from './icons';
import styles from './knowledge.module.css';
import { knowledgeTextAr as t } from './messages.ar';
import { VideoList } from './VideoList';

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

interface Props {
  phaseName: string;
  guide: PhaseGuide;
  /** The phase's learning videos (0046); empty while the flag 'videos' is off. */
  videos?: LearningVideo[];
  backHref: string;
}

export function PhaseGuideScreen({ phaseName, guide, videos = [], backHref }: Props) {
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle(phaseName)}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {guide.count === 0 ? (
          <div className={styles.empty}>
            <strong>{t.emptyTitle}</strong>
            <p>{t.emptyBody}</p>
          </div>
        ) : (
          guide.sections.map((section) => (
            <section key={section.kind} aria-labelledby={`kb-${section.kind}`}>
              <h2 id={`kb-${section.kind}`} className={styles.sectionTitle}>
                {t.kinds[section.kind]}
              </h2>
              <ul className={styles.list}>
                {section.items.map((item) => (
                  <li key={item.id} className={styles.item}>
                    <strong>{item.title}</strong>
                    {/* A common mistake is one line: its content repeats its title (0044), so it is shown once. */}
                    {item.content.trim() !== item.title.trim() && <p>{item.content}</p>}
                    <small>{t.citation(item.citation.reviewedBy, dateAr(item.citation.reviewedOn), item.citation.source)}</small>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        <VideoList videos={videos} />
        <p className={styles.hint}>{t.engineerNote}</p>
      </div>
    </main>
  );
}
