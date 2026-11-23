'use client';

// Sign-out (FR-ID-01). A form posting to signOutAction, which clears the session and goes to the sign-in page.
// 3.20: if expenses still wait on this phone, the browser asks first (they stay for this user, owner's decision of 23 Nov 2026);
// the pages kept for use with no signal are removed (they hold this user's project names).

import { useFormStatus } from 'react-dom';
import { clearOfflinePages, waitingOnDevice } from '@/platform/offline/device-store';
import { signOutAction } from './actions';
import { sessionTextAr as t } from './messages.ar';
import styles from './auth.module.css';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.linkButton} disabled={pending}>
      {pending ? t.signingOut : t.signOut}
    </button>
  );
}

export function SignOutButton() {
  return (
    <form
      action={signOutAction}
      onSubmit={(e) => {
        const waiting = waitingOnDevice();
        if (waiting > 0 && !window.confirm(t.signOutWaiting(waiting))) {
          e.preventDefault();
          return;
        }
        void clearOfflinePages();
      }}
    >
      <Submit />
    </form>
  );
}
