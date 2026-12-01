import { notFound, redirect } from 'next/navigation';
import { getSignedInUserId, SIGN_IN_PATH } from '@/modules/identity';
import { calcTextAr, formFieldNames, GeometricCalculator, getGeometricCalculatorView, isGeometricKind, MAX_ROWS } from '@/modules/materials';
import { getMyProject, SETUP_DETAILS_PATH } from '@/modules/projects';
import { BottomNav } from '../../../_shell/BottomNav';

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  return { title: `${isGeometricKind(kind) ? calcTextAr.geometric[kind].title : calcTextAr.others.pageTitle} · ركيزة` };
}

// One of the other calculators (design S23.2 «حجم الخرسانة», and the finish area, tile count, blocks, paint, cement and sand).
// GET form: nothing is saved.
export default async function GeometricCalculatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string }>;
  searchParams: Promise<Params>;
}) {
  const { kind } = await params;
  if (!isGeometricKind(kind)) notFound();
  if (!(await getSignedInUserId())) redirect(SIGN_IN_PATH);
  if (!(await getMyProject())) redirect(SETUP_DETAILS_PATH);

  const query = await searchParams;
  // Concrete and area may have several rows (1 Dec 2026): «إضافة عنصر» and «حذف العنصر الأخير» send the form with the typed values
  // and change the number of rows without calculating.
  const sent = Number.parseInt(one(query.rows), 10);
  const adding = one(query.addRow) === '1';
  const removing = one(query.removeRow) === '1';
  const rows = Math.min(Math.max((Number.isFinite(sent) ? sent : 1) + (adding ? 1 : 0) - (removing ? 1 : 0), 1), MAX_ROWS);
  const values: Record<string, string> = {};
  for (const f of formFieldNames(kind, rows)) if (one(query[f]) !== '') values[f] = one(query[f]);
  // Cement and sand also read their two stored coefficients (0047); the others use only what was typed.
  const calculation = adding || removing ? null : await getGeometricCalculatorView(kind, values, rows);
  return (
    <>
      <GeometricCalculator kind={kind} values={values} calculation={calculation} rows={rows} />
      <BottomNav active="materials" />
    </>
  );
}
