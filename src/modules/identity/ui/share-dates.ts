/** Dates in words, in Libya's time zone (display only). */
export const longDateAr = (iso: string): string => {
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(d);
};

/** "2026-11" -> «نوفمبر 2026» (S05 «الفترة»). */
export const monthAr = (month: string): string =>
  new Intl.DateTimeFormat('ar-LY', { month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${month}-15T12:00:00Z`));
