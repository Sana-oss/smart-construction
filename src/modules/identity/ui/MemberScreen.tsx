// The frame of the invitation and edit screens (S03.2 and a member's page): back button, title, subtitle, and the form below.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { memberTextAr } from './member-messages.ar';
import styles from './members.module.css';

export function MemberScreen({ title, subtitle, backHref, children }: { title: string; subtitle: string; backHref: string; children: ReactNode }) {
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={memberTextAr.back}>
          <span aria-hidden="true">›</span>
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
      </header>
      <div className={styles.content}>{children}</div>
    </main>
  );
}
