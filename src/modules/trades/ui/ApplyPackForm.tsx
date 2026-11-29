'use client';

// Applying a pack to the phase (3.22; FR-TRD-03). For plaster with missing plumbing or electrical checks, the action returns the gaps
// and nothing is saved; the owner then ticks the confirmation and sends again (decision D2: warn, confirm, log, never block). A member
// who may not confirm (the engineer) sees that the owner must.

import { useActionState } from 'react';
import { applyPackAction } from './actions';
import { APPLY_INITIAL } from './apply-state';
import { tradesTextAr as t } from './messages.ar';
import styles from './trades.module.css';

export function ApplyPackForm({ trade, phaseId }: { trade: string; phaseId: string }) {
  const [state, action, pending] = useActionState(applyPackAction, APPLY_INITIAL);
  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="trade" value={trade} />
      <input type="hidden" name="phaseId" value={phaseId} />
      {state.gaps && (
        <div className={styles.confirmBox} role="alert">
          <strong>{t.gapsTitle}</strong>
          <p>{t.gapsIntro}</p>
          <ul>
            {state.gaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
          {state.canConfirm ? (
            <label className={styles.check}>
              <input type="checkbox" name="confirmed" value="yes" />
              <span>{t.confirm}</span>
            </label>
          ) : (
            <p>{t.ownerOnly}</p>
          )}
        </div>
      )}
      {state.error && (
        <p className={styles.fieldError} role="alert">
          {state.error}
        </p>
      )}
      {(!state.gaps || state.canConfirm) && (
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? t.applying : t.apply}
        </button>
      )}
    </form>
  );
}
