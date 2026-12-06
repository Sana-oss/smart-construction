import Decimal from 'decimal.js';
import { money, parseDecimalInput, type Money } from '@/shared-kernel';

// Quantity calculators (3.3; FR-MAT-04, FR-MAT-05; design S22.1 «حاسبة الحديد», S22.2 «نتيجة وزن الحديد», S23.1
// «الحاسبات الأخرى», S23.2 «حجم الخرسانة»). Deterministic formulas, no AI (master reference 3.3). Pure: no React, no
// database. The calculators save nothing (slice 1 of 3.3); the quantity table comes in slice 2.
//
// Engineering content: the only engineering number here is the rebar coefficient, and it is NOT in the code. It comes
// from the database (calc_coefficients, migration 0023) with its review status, and the screen shows that status.
// The geometric calculators (volume, area, tile count) use only geometry, so they need no coefficient.

const D = Decimal.clone({ precision: 30, rounding: Decimal.ROUND_HALF_UP });

/** Input sanity limits (not engineering values): they only stop typing mistakes such as an extra zero. */
export const LIMITS = {
  diameterMm: 100,
  lengthM: 1000,
  count: 100000,
  wastePct: 100,
  tileCm: 500,
  areaM2: 1000000,
  blockCm: 200,
  jointMm: 50,
  coats: 10,
  coverageM2PerL: 100,
  canL: 1000,
  volumeM3: 100000,
  mixPart: 20,
  bagKg: 100,
  /** Tile adhesive consumption, kg per m² (6 Dec 2026): typed from the bag. */
  consumptionKgPerM2: 50,
  boardCm: 500,
} as const;

export type CalcErrorCode = 'required' | 'invalid_number' | 'must_be_positive' | 'too_large' | 'must_be_whole' | 'openings_too_large';
export interface CalcError<F extends string> {
  field: F;
  code: CalcErrorCode;
}
type Read = { ok: true; value: Decimal } | { ok: false; code: CalcErrorCode };

/** A typed positive number (Arabic or Latin digits). Optional fields may be empty: the result is then null. */
function readNumber(raw: string | null | undefined, max: number, { whole = false, allowZero = false } = {}): Read {
  if ((raw ?? '').trim() === '') return { ok: false, code: 'required' };
  const parsed = parseDecimalInput(raw);
  if (parsed === null) return { ok: false, code: 'invalid_number' };
  const value = new D(parsed);
  if (whole && !value.isInteger()) return { ok: false, code: 'must_be_whole' };
  if (allowZero ? value.isNegative() : value.lte(0)) return { ok: false, code: 'must_be_positive' };
  if (value.gt(max)) return { ok: false, code: 'too_large' };
  return { ok: true, value };
}

type Spec<F extends string> = Record<F, { max: number; whole?: boolean; optional?: boolean; allowZero?: boolean }>;

function readAll<F extends string>(input: Partial<Record<F, string | null>>, spec: Spec<F>) {
  const errors: CalcError<F>[] = [];
  const values = {} as Record<F, Decimal | null>;
  for (const field of Object.keys(spec) as F[]) {
    const { max, whole, optional, allowZero } = spec[field];
    const raw = input[field];
    if (optional && (raw ?? '').trim() === '') {
      values[field] = null;
      continue;
    }
    const r = readNumber(raw, max, { whole, allowZero });
    if (r.ok) values[field] = r.value;
    else errors.push({ field, code: r.code });
  }
  return { errors, values };
}

// ---------------------------------------------------------------------------------------------------------------
// Rebar (FR-MAT-04). The diameters, lengths and counts come from the engineer's bar schedule: the app never estimates
// rebar from an area or dimensions (master reference, 13 Oct 2026). Weight per metre = d² / divisor (kg/m, d in mm).

/** The coefficient as stored, with its review status (CLAUDE.md: engineering numbers are data until approved). */
export interface RebarCoefficient {
  divisor: Decimal;
  status: 'unreviewed' | 'approved';
  source: string;
  reviewedBy: string | null;
  reviewedOn: string | null;
}

export type RebarField = 'diameterMm' | 'lengthM' | 'count' | 'wastePct' | 'priceLydPerTon';
export type RebarInput = Partial<Record<RebarField, string | null>>;

export interface RebarResult {
  diameterMm: Decimal;
  lengthM: Decimal;
  count: Decimal;
  /** kg per metre and per bar, rounded to 3 and 2 places for display. */
  kgPerM: Decimal;
  barKg: Decimal;
  /** count × length, in metres. */
  totalLengthM: Decimal;
  /** Without waste, to the nearest kg (an approximate value, as the design says: «قيمة تقريبية»). */
  totalKg: Decimal;
  /** null when no waste was typed. */
  wastePct: Decimal | null;
  /** To the nearest kg. The tons and the cost are computed from the exact weight, not from this rounded one. */
  totalWithWasteKg: Decimal;
  totalWithWasteTons: Decimal;
  /** Without waste, in tons to 3 places: what goes to the quantity table, whose own waste field takes the engineer's % (1 Dec 2026). */
  totalTons: Decimal;
  /** The price per ton the owner typed, and the cost; both null when no price was typed. */
  priceLydPerTon: Money | null;
  costLyd: Money | null;
  coefficient: RebarCoefficient;
}

export type RebarCalculation =
  | { ok: true; value: RebarResult }
  | { ok: false; errors: CalcError<RebarField>[] }
  | { ok: false; noCoefficient: true };

export function calculateRebar(input: RebarInput, coefficient: RebarCoefficient | null): RebarCalculation {
  const { errors, values } = readAll<RebarField>(input, {
    diameterMm: { max: LIMITS.diameterMm },
    lengthM: { max: LIMITS.lengthM },
    count: { max: LIMITS.count, whole: true },
    wastePct: { max: LIMITS.wastePct, optional: true, allowZero: true },
    priceLydPerTon: { max: 99_999_999_999, optional: true, allowZero: true },
  });
  if (errors.length > 0) return { ok: false, errors };
  // No coefficient in the database: a notice instead of a number (FR-MAT-04), never a guessed value.
  if (!coefficient || coefficient.divisor.lte(0)) return { ok: false, noCoefficient: true };

  const d = values.diameterMm!;
  const length = values.lengthM!;
  const count = values.count!;
  const exactKgPerM = d.pow(2).div(coefficient.divisor);
  const exactBarKg = exactKgPerM.times(length);
  const exactTotalKg = exactBarKg.times(count);
  const exactWithWaste = values.wastePct ? exactTotalKg.times(new D(100).plus(values.wastePct)).div(100) : exactTotalKg;
  const tons = exactWithWaste.div(1000);

  return {
    ok: true,
    value: {
      diameterMm: d,
      lengthM: length,
      count,
      kgPerM: exactKgPerM.toDecimalPlaces(3),
      barKg: exactBarKg.toDecimalPlaces(2),
      totalLengthM: length.times(count).toDecimalPlaces(3),
      totalKg: exactTotalKg.toDecimalPlaces(0),
      wastePct: values.wastePct,
      totalWithWasteKg: exactWithWaste.toDecimalPlaces(0),
      totalWithWasteTons: tons.toDecimalPlaces(2),
      totalTons: exactTotalKg.div(1000).toDecimalPlaces(3),
      priceLydPerTon: values.priceLydPerTon === null ? null : money(values.priceLydPerTon),
      costLyd: values.priceLydPerTon === null ? null : money(tons.times(values.priceLydPerTon)),
      coefficient,
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Geometric calculators (FR-MAT-05, design S23). Geometry only, «دون إضافات»: no waste, no mix ratios.

export type CalcResult<F extends string, R> = { ok: true; value: R } | { ok: false; errors: CalcError<F>[] };

/** «عدد العناصر المتشابهة» (1 Dec 2026): optional, a whole number; empty means one element. */
const ELEMENTS = { max: LIMITS.count, whole: true, optional: true } as const;

export type VolumeField = 'lengthM' | 'widthM' | 'thicknessM' | 'elementCount';
/** S23.2 «حجم الخرسانة»: length × width × thickness × the number of identical elements, in m³ (3 places). */
export function concreteVolume(input: Partial<Record<VolumeField, string | null>>): CalcResult<VolumeField, { volumeM3: Decimal }> {
  const { errors, values } = readAll<VolumeField>(input, {
    lengthM: { max: LIMITS.lengthM },
    widthM: { max: LIMITS.lengthM },
    thicknessM: { max: LIMITS.lengthM },
    elementCount: ELEMENTS,
  });
  if (errors.length > 0) return { ok: false, errors };
  const one = values.lengthM!.times(values.widthM!).times(values.thicknessM!);
  return { ok: true, value: { volumeM3: one.times(values.elementCount ?? 1).toDecimalPlaces(3) } };
}

export type AreaField = 'lengthM' | 'widthM' | 'elementCount';
/** S23.1 «مساحة التشطيب»: length × width × the number of identical surfaces, in m² (3 places). */
export function finishArea(input: Partial<Record<AreaField, string | null>>): CalcResult<AreaField, { areaM2: Decimal }> {
  const { errors, values } = readAll<AreaField>(input, { lengthM: { max: LIMITS.lengthM }, widthM: { max: LIMITS.lengthM }, elementCount: ELEMENTS });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { areaM2: values.lengthM!.times(values.widthM!).times(values.elementCount ?? 1).toDecimalPlaces(3) } };
}

export type TileField = 'areaM2' | 'tileLengthCm' | 'tileWidthCm' | 'piecesPerBox';
/**
 * S23.1 «عدد البلاط»: area ÷ tile area, rounded UP to whole tiles (half a tile is still a tile to buy). No waste or
 * cutting allowance: that is an engineering value the app does not invent.
 */
export function tileCount(
  input: Partial<Record<TileField, string | null>>,
): CalcResult<TileField, { tileAreaM2: Decimal; count: Decimal; boxes: Decimal | null }> {
  const { errors, values } = readAll<TileField>(input, {
    areaM2: { max: LIMITS.areaM2 },
    tileLengthCm: { max: LIMITS.tileCm },
    tileWidthCm: { max: LIMITS.tileCm },
    // «عدد القطع في الكرتونة» (1 Dec 2026): optional, from the box; tiles are bought by the box.
    piecesPerBox: { max: LIMITS.count, whole: true, optional: true },
  });
  if (errors.length > 0) return { ok: false, errors };
  const tileArea = values.tileLengthCm!.times(values.tileWidthCm!).div(10000);
  const count = values.areaM2!.div(tileArea).toDecimalPlaces(0, Decimal.ROUND_CEIL);
  return {
    ok: true,
    value: {
      tileAreaM2: tileArea.toDecimalPlaces(4),
      count,
      // Whole boxes, rounded up: an opened box is still a box to buy.
      boxes: values.piecesPerBox ? count.div(values.piecesPerBox).toDecimalPlaces(0, Decimal.ROUND_CEIL) : null,
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Blocks, paint, cement and sand (FR-MAT-05; owner's decisions of 1 Dec 2026). Every size, ratio and coverage is TYPED by
// the owner (from the block, the can, the bag or the engineer); the only stored numbers are the mortar coefficients below,
// read from the database with their review status. Openings (doors, windows) are optional and subtracted from the area.

/** Wall area minus openings; an error when the openings take the whole wall. */
function netArea<F extends string>(area: Decimal, openings: Decimal | null, field: F): { ok: true; value: Decimal } | { ok: false; error: CalcError<F> } {
  if (openings === null) return { ok: true, value: area };
  if (openings.gte(area)) return { ok: false, error: { field, code: 'openings_too_large' } };
  return { ok: true, value: area.minus(openings) };
}

export type BlockField = 'wallAreaM2' | 'openingsM2' | 'blockLengthCm' | 'blockHeightCm' | 'jointMm';
/**
 * Blocks for a wall: net area ÷ the block face with one joint added to its length and height, rounded UP to whole blocks.
 * No waste or breakage allowance (an engineering value the app does not invent).
 */
export function blockCount(
  input: Partial<Record<BlockField, string | null>>,
): CalcResult<BlockField, { netAreaM2: Decimal; faceLengthCm: Decimal; faceHeightCm: Decimal; blockFaceM2: Decimal; count: Decimal }> {
  const { errors, values } = readAll<BlockField>(input, {
    wallAreaM2: { max: LIMITS.areaM2 },
    openingsM2: { max: LIMITS.areaM2, optional: true, allowZero: true },
    blockLengthCm: { max: LIMITS.blockCm },
    blockHeightCm: { max: LIMITS.blockCm },
    jointMm: { max: LIMITS.jointMm, allowZero: true },
  });
  if (errors.length > 0) return { ok: false, errors };
  const net = netArea(values.wallAreaM2!, values.openingsM2, 'openingsM2');
  if (!net.ok) return { ok: false, errors: [net.error] };
  const jointCm = values.jointMm!.div(10);
  const faceLength = values.blockLengthCm!.plus(jointCm);
  const faceHeight = values.blockHeightCm!.plus(jointCm);
  const face = faceLength.times(faceHeight).div(10000);
  return {
    ok: true,
    value: {
      netAreaM2: net.value.toDecimalPlaces(3),
      // Shown as «41 × 21 سم» (live test of 1 Dec: 0.0861 m² showed as 0.086).
      faceLengthCm: faceLength,
      faceHeightCm: faceHeight,
      blockFaceM2: face.toDecimalPlaces(4),
      count: net.value.div(face).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    },
  };
}

export type PaintField = 'areaM2' | 'openingsM2' | 'coats' | 'coverageM2PerL' | 'canL';
/** Paint: net area × coats ÷ the coverage on the can (m² per litre), then whole cans. No waste allowance. */
export function paintQuantity(
  input: Partial<Record<PaintField, string | null>>,
): CalcResult<PaintField, { netAreaM2: Decimal; litres: Decimal; cans: Decimal }> {
  const { errors, values } = readAll<PaintField>(input, {
    areaM2: { max: LIMITS.areaM2 },
    openingsM2: { max: LIMITS.areaM2, optional: true, allowZero: true },
    coats: { max: LIMITS.coats, whole: true },
    coverageM2PerL: { max: LIMITS.coverageM2PerL },
    canL: { max: LIMITS.canL },
  });
  if (errors.length > 0) return { ok: false, errors };
  const net = netArea(values.areaM2!, values.openingsM2, 'openingsM2');
  if (!net.ok) return { ok: false, errors: [net.error] };
  const litres = net.value.times(values.coats!).div(values.coverageM2PerL!);
  return {
    ok: true,
    value: {
      netAreaM2: net.value.toDecimalPlaces(3),
      // Rounded up: 10.001 litres is not covered by 10.
      litres: litres.toDecimalPlaces(2, Decimal.ROUND_CEIL),
      cans: litres.div(values.canL!).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    },
  };
}

/** One stored coefficient with its review status (calc_coefficients, 0023 and 0047). */
export interface StoredCoefficient {
  value: Decimal;
  status: 'unreviewed' | 'approved';
  source: string;
  reviewedBy: string | null;
  reviewedOn: string | null;
}

/** The two mortar coefficients (0047): wet-to-dry volume factor and cement bulk density (kg/m³). */
export interface MortarCoefficients {
  dryFactor: StoredCoefficient;
  cementDensity: StoredCoefficient;
}

export type MortarField = 'volumeM3' | 'cementPart' | 'sandPart' | 'bagKg';
export interface MortarResult {
  dryVolumeM3: Decimal;
  cementM3: Decimal;
  /** To 2 places, and the exact bag count before rounding up (live test of 1 Dec: «400 kg» beside «9 bags» looked wrong). */
  cementKg: Decimal;
  bagsExact: Decimal;
  bags: Decimal;
  sandM3: Decimal;
  coefficients: MortarCoefficients;
}

/**
 * Cement and sand for a volume of mortar (masonry or plaster), at the cement : sand ratio the engineer gives:
 * dry volume = mortar volume × dry factor; cement = dry × c ÷ (c + s), in m³, then kg (× density) and whole bags (÷ the bag's
 * weight); sand = dry × s ÷ (c + s). Both coefficients come from the database; without them there is no number.
 */
export function mortarMaterials(
  input: Partial<Record<MortarField, string | null>>,
  coefficients: MortarCoefficients | null,
): { ok: true; value: MortarResult } | { ok: false; errors: CalcError<MortarField>[] } | { ok: false; noCoefficient: true } {
  const { errors, values } = readAll<MortarField>(input, {
    volumeM3: { max: LIMITS.volumeM3 },
    cementPart: { max: LIMITS.mixPart },
    sandPart: { max: LIMITS.mixPart },
    bagKg: { max: LIMITS.bagKg },
  });
  if (errors.length > 0) return { ok: false, errors };
  if (!coefficients || coefficients.dryFactor.value.lte(0) || coefficients.cementDensity.value.lte(0)) return { ok: false, noCoefficient: true };

  const parts = values.cementPart!.plus(values.sandPart!);
  const dry = values.volumeM3!.times(coefficients.dryFactor.value);
  const cementM3 = dry.times(values.cementPart!).div(parts);
  const cementKg = cementM3.times(coefficients.cementDensity.value);
  return {
    ok: true,
    value: {
      dryVolumeM3: dry.toDecimalPlaces(3),
      cementM3: cementM3.toDecimalPlaces(3),
      cementKg: cementKg.toDecimalPlaces(2),
      bagsExact: cementKg.div(values.bagKg!).toDecimalPlaces(2),
      bags: cementKg.div(values.bagKg!).toDecimalPlaces(0, Decimal.ROUND_CEIL),
      sandM3: dry.times(values.sandPart!).div(parts).toDecimalPlaces(3),
      coefficients,
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Several elements of different sizes (accuracy slice 2, 1 Dec 2026): each row is one size (with its own count of identical
// elements); the total is their sum. The finish area may also subtract openings from the total.

/** At most this many rows in one calculation (a sanity limit, not an engineering value). */
export const MAX_ROWS = 10;

export interface RowError<F extends string> {
  /** 1-based row; 0 for a field of the whole calculation (the openings). */
  row: number;
  field: F;
  code: CalcErrorCode;
}

export function concreteTotal(
  rows: Partial<Record<VolumeField, string | null>>[],
): { ok: true; value: { volumeM3: Decimal; rowVolumesM3: Decimal[] } } | { ok: false; errors: RowError<VolumeField>[] } {
  const errors: RowError<VolumeField>[] = [];
  const volumes: Decimal[] = [];
  rows.slice(0, MAX_ROWS).forEach((row, i) => {
    const r = concreteVolume(row);
    if (r.ok) volumes.push(r.value.volumeM3);
    else errors.push(...r.errors.map((e) => ({ row: i + 1, ...e })));
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { volumeM3: volumes.reduce((a, b) => a.plus(b), new D(0)).toDecimalPlaces(3), rowVolumesM3: volumes } };
}

export type AreaTotalField = AreaField | 'openingsM2';
export function areaTotal(
  rows: Partial<Record<AreaField, string | null>>[],
  openingsRaw: string | null | undefined,
): { ok: true; value: { grossM2: Decimal; openingsM2: Decimal | null; areaM2: Decimal } } | { ok: false; errors: RowError<AreaTotalField>[] } {
  const errors: RowError<AreaTotalField>[] = [];
  const areas: Decimal[] = [];
  rows.slice(0, MAX_ROWS).forEach((row, i) => {
    const r = finishArea(row);
    if (r.ok) areas.push(r.value.areaM2);
    else errors.push(...r.errors.map((e) => ({ row: i + 1, ...e })));
  });
  const { errors: openingErrors, values } = readAll<'openingsM2'>({ openingsM2: openingsRaw }, { openingsM2: { max: LIMITS.areaM2, optional: true, allowZero: true } });
  errors.push(...openingErrors.map((e) => ({ row: 0, ...e })));
  if (errors.length > 0) return { ok: false, errors };
  const gross = areas.reduce((a, b) => a.plus(b), new D(0));
  const net = netArea(gross, values.openingsM2, 'openingsM2' as const);
  if (!net.ok) return { ok: false, errors: [{ row: 0, ...net.error }] };
  return { ok: true, value: { grossM2: gross.toDecimalPlaces(3), openingsM2: values.openingsM2, areaM2: net.value.toDecimalPlaces(3) } };
}

// ---------------------------------------------------------------------------------------------------------------
// Tile adhesive and gypsum board (owner's request of 6 Dec 2026, D15: «حاسبة خاصة بالأرضيات وحاسبة خاصة بالجبس والجبسن بورد»).
// As for paint: the consumption and the sizes are TYPED by the owner (from the bag or the board); no stored number, no waste.

export type AdhesiveField = 'areaM2' | 'consumptionKgPerM2' | 'bagKg';
/**
 * Tile adhesive («الكولة»): area × the consumption written on the bag (kg per m²; it depends on the tile and the trowel, so the
 * owner reads it for his tile), then whole bags. No waste allowance.
 */
export function adhesiveQuantity(
  input: Partial<Record<AdhesiveField, string | null>>,
): CalcResult<AdhesiveField, { kg: Decimal; bagsExact: Decimal; bags: Decimal }> {
  const { errors, values } = readAll<AdhesiveField>(input, {
    areaM2: { max: LIMITS.areaM2 },
    consumptionKgPerM2: { max: LIMITS.consumptionKgPerM2 },
    bagKg: { max: LIMITS.bagKg },
  });
  if (errors.length > 0) return { ok: false, errors };
  const kg = values.areaM2!.times(values.consumptionKgPerM2!);
  const bags = kg.div(values.bagKg!);
  return {
    ok: true,
    value: {
      // Rounded up: 10.001 kg is not covered by 10.
      kg: kg.toDecimalPlaces(2, Decimal.ROUND_CEIL),
      bagsExact: bags.toDecimalPlaces(2),
      bags: bags.toDecimalPlaces(0, Decimal.ROUND_CEIL),
    },
  };
}

export type BoardField = 'areaM2' | 'openingsM2' | 'boardLengthCm' | 'boardWidthCm';
/**
 * Gypsum boards («الجبسن بورد») for a ceiling or one face of a wall: net area ÷ the board's area, rounded UP to whole boards.
 * No waste or cutting allowance (an engineering value the app does not invent).
 */
export function boardCount(
  input: Partial<Record<BoardField, string | null>>,
): CalcResult<BoardField, { netAreaM2: Decimal; boardAreaM2: Decimal; count: Decimal }> {
  const { errors, values } = readAll<BoardField>(input, {
    areaM2: { max: LIMITS.areaM2 },
    openingsM2: { max: LIMITS.areaM2, optional: true, allowZero: true },
    boardLengthCm: { max: LIMITS.boardCm },
    boardWidthCm: { max: LIMITS.boardCm },
  });
  if (errors.length > 0) return { ok: false, errors };
  const net = netArea(values.areaM2!, values.openingsM2, 'openingsM2');
  if (!net.ok) return { ok: false, errors: [net.error] };
  const board = values.boardLengthCm!.times(values.boardWidthCm!).div(10000);
  return {
    ok: true,
    value: {
      netAreaM2: net.value.toDecimalPlaces(3),
      boardAreaM2: board.toDecimalPlaces(4),
      count: net.value.div(board).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    },
  };
}
