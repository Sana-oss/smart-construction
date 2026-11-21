'use client';

// A button that runs a Server Action (bound by the page to one project); with `confirm` the browser asks first.

import styles from './projects.module.css';

interface Props {
  action: () => Promise<void>;
  label: string;
  ariaLabel: string;
  confirm?: string;
}

export function ProjectConfirmButton({ action, label, ariaLabel, confirm }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      <button type="submit" className={styles.linkButton} aria-label={ariaLabel}>
        {label}
      </button>
    </form>
  );
}
