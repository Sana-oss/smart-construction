import { isUuid, toDb } from '@/shared-kernel';
import {
  latestPrices,
  priceHistory,
  purchasesAsPrices,
  quoteStatus,
  validatePrice,
  type MaterialPrices,
  type PriceError,
  type PriceInput,
  type PriceKind,
  type PriceRecord,
  type QuoteStatus,
} from '../domain/price';
import type { QuantityStore } from './quantities';

// Use cases: the owner's price log and quotes (design S24.1, S24.2, S24.3; FR-MAT-08, FR-MAT-10). Run on the server as
// the signed-in user, under RLS. The database audits every change and deletion (0018).

export interface NewPriceRecord {
  projectId: string;
  material: string;
  unit: string;
  priceLyd: string;
  kind: PriceKind;
  supplier: string | null;
  recordedOn: string | null;
  expiresOn: string | null;
  transportLyd: string | null;
  note: string | null;
}

export type PriceFailure =
  | 'not_allowed' // not signed in, or no write access to this project
  | 'rejected' // the database refused the values (its own check of the domain rules)
  | 'not_found' // not in this project, or not visible to this user (RLS hides both)
  | 'unavailable';

export type PriceOutcome = { status: 'done' } | { status: 'failed'; reason: PriceFailure };

/** Port. The Supabase adapter is infra/supabase-price-store.ts; tests use a fake. */
export interface PriceStore {
  /** All the project's prices. ALL of them, or throw (a partial log would hide a newer price). */
  list(projectId: string): Promise<PriceRecord[]>;
  add(price: NewPriceRecord): Promise<PriceOutcome>;
  remove(projectId: string, id: string): Promise<PriceOutcome>;
}

export type AddPriceResult =
  | { ok: true; material: string; unit: string }
  | { ok: false; kind: 'invalid'; errors: PriceError[] }
  | { ok: false; kind: 'failed'; reason: PriceFailure };

/** @param today the date in Libya, "YYYY-MM-DD". */
export async function addPrice(store: PriceStore, command: PriceInput & { projectId: string }, today: string): Promise<AddPriceResult> {
  if (!isUuid(command.projectId)) return { ok: false, kind: 'failed', reason: 'not_allowed' };
  const valid = validatePrice(command, today);
  if (!valid.ok) return { ok: false, kind: 'invalid', errors: valid.errors };
  const v = valid.value;
  const outcome = await store.add({
    projectId: command.projectId.toLowerCase(),
    material: v.material,
    unit: v.unit,
    priceLyd: toDb(v.priceLyd),
    kind: v.kind,
    supplier: v.supplier,
    recordedOn: v.recordedOn,
    expiresOn: v.expiresOn,
    transportLyd: v.transportLyd ? toDb(v.transportLyd) : null,
    note: v.note,
  });
  return outcome.status === 'done' ? { ok: true, material: v.material, unit: v.unit } : { ok: false, kind: 'failed', reason: outcome.reason };
}

export async function removePrice(store: PriceStore, command: { projectId: string; id: string }): Promise<{ ok: true } | { ok: false; reason: PriceFailure }> {
  if (!isUuid(command.projectId) || !isUuid(command.id)) return { ok: false, reason: 'not_found' };
  const outcome = await store.remove(command.projectId.toLowerCase(), command.id.toLowerCase());
  return outcome.status === 'done' ? { ok: true } : { ok: false, reason: outcome.reason };
}

export type PriceWithStatus = PriceRecord & { status: QuoteStatus };

export interface PriceLogRow extends MaterialPrices {
  /** The figure the row shows: the newest paid price (log or purchase), else the newest quote. */
  shown: PriceRecord;
  status: QuoteStatus;
  /** A supplier quote newer than (or as new as) the paid price shown and not expired, shown apart as «أحدث عرض». */
  quoteAside: (PriceRecord & { status: QuoteStatus }) | null;
}

export interface PriceLog {
  materials: PriceLogRow[];
  /** FR-MAT-10: quotes (latest or not) that expire within 7 days. */
  expiringQuotes: number;
  /** Material and unit names already used, for the form's suggestions (so the owner types the same name again). */
  knownMaterials: string[];
  knownUnits: string[];
}

/**
 * The purchases recorded on quantity lines, as paid prices (owner's decision of 11 Dec 2026: one «آخر سعر مدفوع» everywhere).
 * Read as the signed-in user (RLS); the same module owns both tables.
 */
export async function getPurchasePrices(quantities: Pick<QuantityStore, 'listItems' | 'listPurchases'>, projectId: string): Promise<PriceRecord[]> {
  const [items, purchases] = await Promise.all([quantities.listItems(projectId), quantities.listPurchases(projectId)]);
  return purchasesAsPrices(items, purchases);
}

/** S24.1. `bought`: getPurchasePrices, so a purchase counts as a paid price. */
export async function getPriceLog(store: PriceStore, projectId: string, today: string, bought: readonly PriceRecord[] = []): Promise<PriceLog> {
  const logged = await store.list(projectId);
  const records = [...logged, ...bought];
  return {
    // The row's tag follows the figure it shows: the newest paid price, else the newest quote.
    materials: latestPrices(records).map((g): PriceLogRow => {
      const shown = g.latestPaid ?? g.latest;
      const q = g.latestPaid && g.latestQuote && g.latestQuote.recordedOn >= g.latestPaid.recordedOn ? g.latestQuote : null;
      const qStatus = q ? quoteStatus(q, today) : null;
      return {
        ...g,
        shown,
        status: quoteStatus(shown, today),
        quoteAside: q && qStatus && qStatus.kind !== 'expired' ? { ...q, status: qStatus } : null,
      };
    }),
    expiringQuotes: logged.filter((r) => quoteStatus(r, today).kind === 'expiring').length,
    knownMaterials: [...new Set(records.map((r) => r.material))].sort(),
    knownUnits: [...new Set(records.map((r) => r.unit))].sort(),
  };
}

/** S24.2: one material and unit, newest first, purchases included (`bought`). Empty when nothing matches. */
export async function getPriceHistory(
  store: PriceStore,
  projectId: string,
  material: string,
  unit: string,
  today: string,
  bought: readonly PriceRecord[] = [],
): Promise<PriceWithStatus[]> {
  const records = [...(await store.list(projectId)), ...bought];
  return priceHistory(records, material, unit).map((r) => ({ ...r, status: quoteStatus(r, today) }));
}
