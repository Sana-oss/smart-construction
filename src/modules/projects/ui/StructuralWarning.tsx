// The structural-change warning of the engineering review (§5.3, 28 Nov 2026; owner's decision of 1 Dec 2026). Shown where a
// structural element may be changed: the structural phases, adding a floor, and extra works or changes. A statement, not a block:
// the system documents and warns, it never certifies safety (CLAUDE.md, decision D2). Plain markup, so pages and client forms
// (the setup wizard) can both place it; other modules place it through `@/modules/projects`.

import { structuralWarningAr as t } from './messages.ar';
import styles from './projects.module.css';

export function StructuralWarning() {
  return (
    <div role="note" aria-label={t.title} className={styles.structuralWarning}>
      <strong>{t.title}</strong>
      <p>{t.body}</p>
    </div>
  );
}
