'use server';

// Server Action: save the project's design references (engineering review §5.4). Runs as the signed-in user: RLS lets only the
// owner write (0048); the values are checked again by the domain rules.

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { isUuid, todayInTripoli } from '@/shared-kernel';
import { createServerSupabase } from '@/platform/supabase/server';
import { saveDesignRefs } from '../application/design-refs';
import { DESIGN_REF_FIELDS, type DesignRefField } from '../domain/design-refs';
import { supabaseDesignRefsStore } from '../infra/supabase-design-refs-store';
import { designRefsTextAr as t } from './messages.ar';
import { DESIGN_REFS_PATH } from './routes';

export interface DesignRefsFormState {
  formError?: string;
  fieldErrors?: Partial<Record<DesignRefField, string>>;
  values?: Partial<Record<DesignRefField, string>>;
}

/** Bound to the project id by the page. */
export async function saveDesignRefsAction(projectId: string, _prev: DesignRefsFormState, form: FormData): Promise<DesignRefsFormState> {
  const values: Partial<Record<DesignRefField, string>> = {};
  for (const f of DESIGN_REF_FIELDS) {
    const v = form.get(f);
    if (typeof v === 'string') values[f] = v;
  }
  if (!isUuid(projectId)) return { formError: t.failed, values };
  const result = await saveDesignRefs(supabaseDesignRefsStore(await createServerSupabase()), projectId, values, todayInTripoli());
  if (!result.ok) {
    if (result.kind === 'failed') return { formError: t.failed, values };
    const fieldErrors: DesignRefsFormState['fieldErrors'] = {};
    for (const e of result.errors) fieldErrors[e.field] ??= t.errors[e.code];
    return { fieldErrors, values };
  }
  revalidatePath(DESIGN_REFS_PATH);
  redirect(`${DESIGN_REFS_PATH}?saved=1`);
}
