import { redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { ITEM_PREFILL_FIELDS, ItemForm, MATERIALS_PATH, qtyTextAr } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';

export const metadata = { title: `${qtyTextAr.itemForm.pageTitle} · ركيزة` };

// Add a line to the quantity table (FR-MAT-01). No bottom navigation: a form keeps its save button at the bottom.
// A calculator may pre-fill the material, unit, quantity and source (1 Dec 2026): only those four, as text; nothing is saved
// until the owner presses save, and the form checks them like anything typed.
export default async function NewItemPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  const project = await getMyProject();
  if (!project) redirect(SETUP_DETAILS_PATH);
  const query = await searchParams;
  const initial: Record<string, string> = {};
  for (const f of ITEM_PREFILL_FIELDS) {
    const v = query[f];
    if (typeof v === 'string' && v.trim() !== '') initial[f] = v.slice(0, 200);
  }
  return <ItemForm phases={project.phases.map((p) => ({ id: p.id, name: p.name }))} backHref={MATERIALS_PATH} initial={initial} />;
}
