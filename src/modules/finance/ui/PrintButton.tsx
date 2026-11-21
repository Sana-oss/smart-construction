'use client';

// Opens the browser's print dialog (which also saves a PDF). The page's print style (expense.module.css, globals.css) hides
// the buttons, the forms and the bottom bar, and prints in black on white.

import styles from './expense.module.css';

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className={`${styles.secondary} ${styles.noPrint}`} onClick={() => window.print()}>
      {label}
    </button>
  );
}
