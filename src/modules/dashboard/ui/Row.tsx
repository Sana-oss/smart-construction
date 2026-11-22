import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './summary.module.css';

/** One row of the dashboard (design S07.1): title, a note, and a value; a link when it has an address. */
export function Row({ href, title, note, value }: { href?: string; title: string; note?: ReactNode; value: ReactNode }) {
  const body = (
    <>
      <span className={styles.rowText}>
        <strong>{title}</strong>
        {note && <small>{note}</small>}
      </span>
      <span className={styles.rowValue}>{value}</span>
    </>
  );
  return href ? (
    <Link href={href} className={`${styles.row} ${styles.rowLink}`}>
      {body}
    </Link>
  ) : (
    <div className={styles.row}>{body}</div>
  );
}
