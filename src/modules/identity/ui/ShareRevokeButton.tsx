'use client';

// Cancelling a share link: the browser asks first, then the Server Action (bound to the link by the page) runs.

import styles from './share.module.css';

interface Props {
  action: () => Promise<void>;
  label: string;
  ariaLabel: string;
  confirm: string;
}

export function ShareRevokeButton({ action, label, ariaLabel, confirm }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    >
      <button type="submit" className={styles.linkButton} aria-label={ariaLabel}>
        {label}
      </button>
    </form>
  );
}
