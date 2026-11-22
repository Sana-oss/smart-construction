'use client';

// Removing a member: the browser asks first, then the Server Action (bound by the page to one member) runs.

import styles from './members.module.css';

interface Props {
  action: () => Promise<void>;
  label: string;
  ariaLabel: string;
  confirm: string;
}

export function MemberRemoveButton({ action, label, ariaLabel, confirm }: Props) {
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
