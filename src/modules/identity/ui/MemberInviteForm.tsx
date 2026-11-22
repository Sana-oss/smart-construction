'use client';

// «دعوة عضو» (design S03.2): the phone number of a registered account, the role, and whether the member sees money. The Server
// Action comes from the page (src/app), because it needs the project.

import { useActionState } from 'react';
import { MEMBER_ROLES } from '../domain/member-role';
import type { MemberFormState } from './member-form-state';
import { memberTextAr, roleNoteAr, roleTitleAr } from './member-messages.ar';
import styles from './members.module.css';

const t = memberTextAr.form;

export function MemberInviteForm({ action }: { action: (prev: MemberFormState, form: FormData) => Promise<MemberFormState> }) {
  const [state, formAction, pending] = useActionState(action, {} as MemberFormState);
  const errors = state.fieldErrors ?? {};
  const v = state.values ?? {};
  return (
    <form action={formAction} noValidate>
      {state.formError && (
        <p role="alert" className={styles.errorSummary}>
          {state.formError}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="phone" className={styles.label}>
          {t.phone}
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          dir="ltr"
          defaultValue={v.phone ?? ''}
          className={styles.input}
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? 'phone-error' : undefined}
        />
        <p className={styles.hint}>{t.phoneHint}</p>
        {errors.phone && (
          <p id="phone-error" role="alert" className={styles.fieldError}>
            {errors.phone}
          </p>
        )}
      </div>

      <fieldset className={styles.field} aria-describedby={errors.role ? 'role-error' : undefined}>
        <legend className={styles.label}>{t.role}</legend>
        {MEMBER_ROLES.map((r) => (
          <label key={r} className={styles.checkRow}>
            <input type="radio" name="role" value={r} defaultChecked={v.role === r} />
            <span>
              {roleTitleAr[r]}
              <small>{roleNoteAr[r]}</small>
            </span>
          </label>
        ))}
        {errors.role && (
          <p id="role-error" role="alert" className={styles.fieldError}>
            {errors.role}
          </p>
        )}
      </fieldset>

      <label className={styles.checkRow}>
        <input type="checkbox" name="canSeeMoney" defaultChecked={v.canSeeMoney === true} />
        <span>
          {t.money}
          <small>{t.moneyHint}</small>
        </span>
      </label>

      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? t.saving : t.submit}
      </button>
    </form>
  );
}
