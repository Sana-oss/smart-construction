// The project's design references (engineering review §5.4, «إعدادات كل مشروع»; owner's decisions of 1 Dec 2026). Pure: what may be
// stored. Every field is optional and typed by the owner from the drawings; nothing is suggested. In particular the code is free text:
// the review warns that no international code may be presented as Libya's official code without checking, so the app never picks one.

export const DESIGN_REF_FIELDS = ['designCode', 'codeVersion', 'designEngineer', 'designOffice', 'drawingsRef', 'drawingsRevisedOn'] as const;
export type DesignRefField = (typeof DESIGN_REF_FIELDS)[number];

/** Length limits of the text fields (sanity limits, the same as the database's). */
export const DESIGN_REF_MAX: Record<Exclude<DesignRefField, 'drawingsRevisedOn'>, number> = {
  designCode: 120,
  codeVersion: 40,
  designEngineer: 80,
  designOffice: 120,
  drawingsRef: 120,
};

export type DesignRefs = Record<DesignRefField, string | null>;
export type DesignRefErrorCode = 'too_long' | 'invalid_date' | 'future_date';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isRealDate = (s: string) => DATE.test(s) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;

/** Trims every field (empty = null) and checks lengths and the revision date, which may not be in the future (`today` in Libya). */
export function validateDesignRefs(
  input: Partial<Record<DesignRefField, string | null>>,
  today: string,
): { ok: true; value: DesignRefs } | { ok: false; errors: { field: DesignRefField; code: DesignRefErrorCode }[] } {
  const errors: { field: DesignRefField; code: DesignRefErrorCode }[] = [];
  const value = {} as DesignRefs;
  for (const field of DESIGN_REF_FIELDS) {
    const raw = (input[field] ?? '').trim();
    value[field] = raw === '' ? null : raw;
    if (raw === '') continue;
    if (field === 'drawingsRevisedOn') {
      if (!isRealDate(raw)) errors.push({ field, code: 'invalid_date' });
      else if (raw > today) errors.push({ field, code: 'future_date' });
    } else if ([...raw].length > DESIGN_REF_MAX[field]) errors.push({ field, code: 'too_long' });
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}

/** True when the owner has typed nothing yet. */
export const isEmptyDesignRefs = (refs: DesignRefs | null) => !refs || DESIGN_REF_FIELDS.every((f) => refs[f] === null);
