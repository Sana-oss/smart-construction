import { parseDecimalInput } from '@/shared-kernel';
import {
  blockCount,
  calculateRebar,
  type CalcErrorCode,
  concreteVolume,
  finishArea,
  type MortarCoefficients,
  mortarMaterials,
  paintQuantity,
  tileCount,
  type RebarCalculation,
  type RebarCoefficient,
  type RebarInput,
  type StoredCoefficient,
} from '../domain/calculators';

// Quantity calculators (3.3, slice 1; more calculators 1 Dec 2026): read the coefficients, run the pure formulas. Nothing is saved.

/** Where the stored coefficients come from (the database in the app, a fake in tests). */
export interface CoefficientReader {
  rebarCoefficient(): Promise<RebarCoefficient | null>;
  /** null when either mortar coefficient is missing (0047). */
  mortarCoefficients(): Promise<MortarCoefficients | null>;
}

export interface RebarCalculatorView {
  /** null = no row in the database: the screen shows a notice instead of a number. */
  coefficient: RebarCoefficient | null;
  /** null = nothing submitted yet (the empty form, design S22.1). */
  calculation: RebarCalculation | null;
}

/** Design S22.1 / S22.2. `input` is null until the owner presses «احسب الوزن التقريبي». */
export async function getRebarCalculator(reader: CoefficientReader, input: RebarInput | null): Promise<RebarCalculatorView> {
  const coefficient = await reader.rebarCoefficient();
  return { coefficient, calculation: input ? calculateRebar(input, coefficient) : null };
}

/**
 * The other calculators of design S23.1 in the design's order, then blocks, paint, and cement and sand (1 Dec 2026). The first
 * five use only what the owner types; cement and sand also use the two stored mortar coefficients.
 */
export const GEOMETRIC_KINDS = ['concrete', 'area', 'tiles', 'blocks', 'paint', 'mortar'] as const;
export type GeometricKind = (typeof GEOMETRIC_KINDS)[number];
export const isGeometricKind = (s: string): s is GeometricKind => (GEOMETRIC_KINDS as readonly string[]).includes(s);

/** The fields of each calculator, in the order the form shows them. */
export const GEOMETRIC_FIELDS = {
  concrete: ['lengthM', 'widthM', 'thicknessM', 'elementCount'],
  area: ['lengthM', 'widthM', 'elementCount'],
  tiles: ['areaM2', 'tileLengthCm', 'tileWidthCm', 'piecesPerBox'],
  blocks: ['wallAreaM2', 'openingsM2', 'blockLengthCm', 'blockHeightCm', 'jointMm'],
  paint: ['areaM2', 'openingsM2', 'coats', 'coverageM2PerL', 'canL'],
  mortar: ['volumeM3', 'cementPart', 'sandPart', 'bagKg'],
} as const satisfies Record<GeometricKind, readonly string[]>;

export type GeometricField = (typeof GEOMETRIC_FIELDS)[GeometricKind][number];

/** Fields the owner may leave empty (no openings = nothing subtracted; no count = one element). */
export const OPTIONAL_FIELDS: readonly GeometricField[] = ['openingsM2', 'elementCount', 'piecesPerBox'];

/** A stored coefficient as the screen shows it: its value as text and whether a named engineer approved it. */
export interface CoefficientView {
  value: string;
  approved: boolean;
  source: string;
  reviewedBy: string | null;
  reviewedOn: string | null;
}

export type GeometricCalculation =
  | {
      ok: true;
      kind: GeometricKind;
      /** The typed inputs as numbers ("١٠" -> "10"), in the form's order, to show the calculation; empty optional ones left out. */
      inputs: string[];
      value: {
        volumeM3?: string;
        areaM2?: string;
        tileAreaM2?: string;
        count?: string;
        boxes?: string;
        piecesPerBox?: string;
        netAreaM2?: string;
        blockFaceM2?: string;
        faceLengthCm?: string;
        faceHeightCm?: string;
        litres?: string;
        cans?: string;
        dryVolumeM3?: string;
        cementM3?: string;
        cementKg?: string;
        bagsExact?: string;
        bags?: string;
        sandM3?: string;
      };
      /** Cement and sand only: the stored coefficients the result used. */
      coefficients?: { dryFactor: CoefficientView; cementDensity: CoefficientView };
    }
  | { ok: false; kind: GeometricKind; errors: { field: GeometricField; code: CalcErrorCode }[] }
  | { ok: false; kind: GeometricKind; noCoefficient: true };

const toView = (c: StoredCoefficient): CoefficientView => ({
  value: c.value.toString(),
  approved: c.status === 'approved' && c.reviewedBy !== null && c.reviewedOn !== null,
  source: c.source,
  reviewedBy: c.reviewedBy,
  reviewedOn: c.reviewedOn,
});

/** Cement and sand need the stored coefficients; the other calculators need nothing from the database. */
export async function getCalculatorCoefficients(reader: CoefficientReader, kind: GeometricKind): Promise<MortarCoefficients | null> {
  return kind === 'mortar' ? reader.mortarCoefficients() : null;
}

/**
 * Design S23.2 and its siblings. Results are returned as strings, ready to display (rule R5). `mortar` is the stored pair of
 * coefficients, used only by the cement and sand calculator.
 */
export function runGeometricCalculator(
  kind: GeometricKind,
  input: Partial<Record<GeometricField, string | null>>,
  mortar: MortarCoefficients | null = null,
): GeometricCalculation {
  // Optional fields left empty are not part of the shown calculation.
  const inputs = () => GEOMETRIC_FIELDS[kind].map((f) => parseDecimalInput(input[f]) ?? '').filter((v) => v !== '');
  if (kind === 'concrete') {
    const r = concreteVolume(input);
    return r.ok ? { ok: true, kind, inputs: inputs(), value: { volumeM3: r.value.volumeM3.toString() } } : { ok: false, kind, errors: r.errors };
  }
  if (kind === 'area') {
    const r = finishArea(input);
    return r.ok ? { ok: true, kind, inputs: inputs(), value: { areaM2: r.value.areaM2.toString() } } : { ok: false, kind, errors: r.errors };
  }
  if (kind === 'blocks') {
    const r = blockCount(input);
    if (!r.ok) return { ok: false, kind, errors: r.errors };
    const v = r.value;
    return { ok: true, kind, inputs: inputs(), value: {
        netAreaM2: v.netAreaM2.toString(),
        faceLengthCm: v.faceLengthCm.toString(),
        faceHeightCm: v.faceHeightCm.toString(),
        blockFaceM2: v.blockFaceM2.toString(),
        count: v.count.toString(),
      },
    };
  }
  if (kind === 'paint') {
    const r = paintQuantity(input);
    if (!r.ok) return { ok: false, kind, errors: r.errors };
    const v = r.value;
    return { ok: true, kind, inputs: inputs(), value: { netAreaM2: v.netAreaM2.toString(), litres: v.litres.toString(), cans: v.cans.toString() } };
  }
  if (kind === 'mortar') {
    const r = mortarMaterials(input, mortar);
    if (!r.ok) return 'noCoefficient' in r ? { ok: false, kind, noCoefficient: true } : { ok: false, kind, errors: r.errors };
    const v = r.value;
    return {
      ok: true,
      kind,
      inputs: inputs(),
      value: {
        dryVolumeM3: v.dryVolumeM3.toString(),
        cementM3: v.cementM3.toString(),
        cementKg: v.cementKg.toString(),
        bagsExact: v.bagsExact.toString(),
        bags: v.bags.toString(),
        sandM3: v.sandM3.toString(),
      },
      coefficients: { dryFactor: toView(v.coefficients.dryFactor), cementDensity: toView(v.coefficients.cementDensity) },
    };
  }
  const r = tileCount(input);
  return r.ok
    ? {
        ok: true,
        kind,
        inputs: inputs(),
        value: {
          tileAreaM2: r.value.tileAreaM2.toString(),
          count: r.value.count.toString(),
          ...(r.value.boxes ? { boxes: r.value.boxes.toString(), piecesPerBox: parseDecimalInput(input.piecesPerBox) ?? '' } : {}),
        },
      }
    : { ok: false, kind, errors: r.errors };
}

/** What a calculator result can add to the quantity table (FR-MAT-01; owner's decision of 1 Dec 2026). The finish area is not a material. */
export type TableMaterial = 'concrete' | 'tiles' | 'tileBoxes' | 'blocks' | 'paint' | 'cement' | 'sand';

/** How a line was calculated, for its source in the quantity table: the typed numbers (normalised) and whether a stored coefficient
 * it used is still unreviewed (live review of 1 Dec 2026: an unreviewed number must stay marked wherever it goes). */
export interface TableLineBasis {
  kind: GeometricKind;
  typed: Partial<Record<GeometricField, string>>;
  unreviewedCoefficients: boolean;
}

/** The lines a result offers to the quantity table, with the quantity as calculated (no waste: the owner adds the engineer's there). */
export function quantityTableLines(
  calculation: GeometricCalculation,
  input: Partial<Record<GeometricField, string | null>>,
): { material: TableMaterial; qty: string; basis: TableLineBasis }[] {
  if (!calculation.ok) return [];
  const v = calculation.value;
  const typed: Partial<Record<GeometricField, string>> = {};
  for (const f of GEOMETRIC_FIELDS[calculation.kind]) {
    const n = parseDecimalInput(input[f]);
    if (n !== null) typed[f] = n;
  }
  const c = calculation.coefficients;
  const basis: TableLineBasis = { kind: calculation.kind, typed, unreviewedCoefficients: c ? !c.dryFactor.approved || !c.cementDensity.approved : false };
  const line = (material: TableMaterial, qty: string) => ({ material, qty, basis });
  switch (calculation.kind) {
    case 'concrete':
      return [line('concrete', v.volumeM3!)];
    case 'tiles':
      // Bought by the box when the owner typed the pieces per box.
      return [v.boxes ? line('tileBoxes', v.boxes) : line('tiles', v.count!)];
    case 'blocks':
      return [line('blocks', v.count!)];
    case 'paint':
      return [line('paint', v.litres!)];
    case 'mortar':
      return [line('cement', v.bags!), line('sand', v.sandM3!)];
    default:
      return [];
  }
}
