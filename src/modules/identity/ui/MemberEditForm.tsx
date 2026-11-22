'use client';

// One member (S03.1 → tap a row): the role and the money flag. The Server Action comes from the page (it needs the project).

import { useActionState } from 'react';
import { MEMBER_ROLES } from '../domain/member-role';
import type { StoredRole } from '../application/project-members';
import type { MemberFormState } from './member-form-state';
import { memberTextAr, roleNoteAr, roleTitleAr } from './member-messages.ar';
import styles from './members.module.css';

export function MemberEditForm({
  action,
  role,
  canSeeMoney,
}: {
  action: (prev: MemberFormState, form: FormData) => Promise<MemberFormState>;
  role: StoredRole;
  canSeeMoney: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {} as MemberFormState);
  const current = state.values ?? { role, canSeeMoney };
  return (
    <form action={formAction} noValidate>
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}
      <fieldset className={styles.field}>
        <legend className={styles.label}>{memberTextAr.form.role}</legend>
        {MEMBER_ROLES.map((r) => (
          <label key={r} className={styles.checkRow}>
            <input type="radio" name="role" value={r} defaultChecked={current.role === r} />
            <span>
              {roleTitleAr[r]}
              <small>{roleNoteAr[r]}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <label className={styles.checkRow}>
        <input type="checkbox" name="canSeeMoney" defaultChecked={current.canSeeMoney === true} />
        <span>
          {memberTextAr.form.money}
          <small>{memberTextAr.form.moneyHint}</small>
        </span>
      </label>
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? memberTextAr.form.saving : memberTextAr.edit.save}
      </button>
    </form>
  );
}
