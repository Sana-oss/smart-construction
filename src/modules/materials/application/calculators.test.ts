import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import type { MortarCoefficients, RebarCoefficient } from '../domain/calculators';
import {
  formFieldNames,
  getCalculatorCoefficients,
  getRebarCalculator,
  isGeometricKind,
  quantityTableLines,
  rebarTableLine,
  runGeometricCalculator,
} from './calculators';
import { calculateRebar } from '../domain/calculators';

// Test data (the app reads the coefficient from the database, with its review status).
const COEFF: RebarCoefficient = { divisor: new Decimal(162), status: 'unreviewed', source: 'S22.2', reviewedBy: null, reviewedOn: null };
// Test data only, for easy arithmetic; the real mortar coefficients are stored rows (0047) with their status.
const MORTAR: MortarCoefficients = {
  dryFactor: { value: new Decimal(1.5), status: 'approved', source: 'test', reviewedBy: 'م. مراجع', reviewedOn: '2026-12-01' },
  cementDensity: { value: new Decimal(1000), status: 'unreviewed', source: 'test', reviewedBy: null, reviewedOn: null },
};
const reader = (c: RebarCoefficient | null, m: MortarCoefficients | null = MORTAR) => ({ rebarCoefficient: async () => c, mortarCoefficients: async () => m });

describe('getRebarCalculator (design S22)', () => {
  it('shows the empty form before anything is submitted', async () => {
    expect(await getRebarCalculator(reader(COEFF), null)).toEqual({ coefficient: COEFF, calculation: null });
  });

  it('calculates with the stored coefficient', async () => {
    const v = await getRebarCalculator(reader(COEFF), { diameterMm: '16', lengthM: '12', count: '50' });
    expect(v.calculation?.ok && v.calculation.value.totalKg.toString()).toBe('948');
  });

  it('gives a notice, not a number, when the database has no coefficient', async () => {
    const v = await getRebarCalculator(reader(null), { diameterMm: '16', lengthM: '12', count: '50' });
    expect(v.calculation).toEqual({ ok: false, noCoefficient: true });
  });
});

describe('runGeometricCalculator (design S23)', () => {
  it('runs each calculator and returns display strings', () => {
    expect(runGeometricCalculator('concrete', { lengthM: '10', widthM: '8', thicknessM: '0.15' })).toEqual({ ok: true, kind: 'concrete', inputs: ['10', '8', '0.15'], rows: [['10', '8', '0.15']], value: { volumeM3: '12' } });
    expect(runGeometricCalculator('area', { lengthM: '٥', widthM: '4' })).toEqual({ ok: true, kind: 'area', inputs: ['5', '4'], rows: [['5', '4']], value: { areaM2: '20', grossM2: '20' } });
    expect(runGeometricCalculator('tiles', { areaM2: '20', tileLengthCm: '60', tileWidthCm: '60' })).toEqual({
      ok: true,
      kind: 'tiles',
      inputs: ['20', '60', '60'],
      value: { tileAreaM2: '0.36', count: '56' },
    });
  });

  it('passes the errors on', () => {
    expect(runGeometricCalculator('area', { lengthM: '5' })).toEqual({ ok: false, kind: 'area', errors: [{ field: 'widthM', code: 'required' }] });
  });

  it('knows its kinds', () => {
    expect([isGeometricKind('tiles'), isGeometricKind('blocks'), isGeometricKind('mortar'), isGeometricKind('bricks')]).toEqual([true, true, true, false]);
  });
});

describe('blocks, paint, cement and sand (FR-MAT-05)', () => {
  it('counts blocks and paint from what the owner typed, openings subtracted', () => {
    expect(runGeometricCalculator('blocks', { wallAreaM2: '20', openingsM2: '2', blockLengthCm: '40', blockHeightCm: '20', jointMm: '10' })).toEqual({
      ok: true,
      kind: 'blocks',
      inputs: ['20', '2', '40', '20', '10'],
      value: { netAreaM2: '18', faceLengthCm: '41', faceHeightCm: '21', blockFaceM2: '0.0861', count: '210' },
    });
    expect(runGeometricCalculator('paint', { areaM2: '100', coats: '2', coverageM2PerL: '12', canL: '4' })).toMatchObject({
      ok: true,
      value: { netAreaM2: '100', litres: '16.67', cans: '5' },
    });
  });

  it('gives cement and sand with the coefficients it used and their review state', () => {
    const r = runGeometricCalculator('mortar', { volumeM3: '2', cementPart: '1', sandPart: '4', bagKg: '50' }, MORTAR);
    expect(r).toMatchObject({ ok: true, value: { dryVolumeM3: '3', cementKg: '600', bags: '12', sandM3: '2.4' } });
    expect(r.ok && r.coefficients).toEqual({
      dryFactor: { value: '1.5', approved: true, source: 'test', reviewedBy: 'م. مراجع', reviewedOn: '2026-12-01' },
      cementDensity: { value: '1000', approved: false, source: 'test', reviewedBy: null, reviewedOn: null },
    });
  });

  it('says there is no coefficient rather than guessing one', () => {
    expect(runGeometricCalculator('mortar', { volumeM3: '2', cementPart: '1', sandPart: '4', bagKg: '50' }, null)).toEqual({ ok: false, kind: 'mortar', noCoefficient: true });
  });

  it('reads the mortar coefficients only for cement and sand', async () => {
    expect(await getCalculatorCoefficients(reader(COEFF), 'mortar')).toBe(MORTAR);
    expect(await getCalculatorCoefficients(reader(COEFF), 'blocks')).toBeNull();
  });
});

describe('quantityTableLines (1 Dec 2026)', () => {
  it('offers the calculated quantity of each material, two lines for cement and sand, none for an area or an error', () => {
    const concrete = { lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '١٢' };
    expect(quantityTableLines(runGeometricCalculator('concrete', concrete), concrete)).toEqual([
      {
        material: 'concrete',
        qty: '3.24',
        basis: {
          kind: 'concrete',
          typed: { lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '12' },
          rows: [['0.3', '0.3', '3', '12']],
          unreviewedCoefficients: false,
        },
      },
    ]);
    const mortar = { volumeM3: '2', cementPart: '1', sandPart: '4', bagKg: '50' };
    const lines = quantityTableLines(runGeometricCalculator('mortar', mortar, MORTAR), mortar);
    expect(lines.map((l) => [l.material, l.qty])).toEqual([
      ['cement', '12'],
      ['sand', '2.4'],
    ]);
    // MORTAR has one approved and one unreviewed coefficient: the lines stay marked.
    expect(lines.every((l) => l.basis.unreviewedCoefficients)).toBe(true);
    const area = { lengthM: '4', widthM: '3' };
    expect(quantityTableLines(runGeometricCalculator('area', area), area)).toEqual([]);
    expect(quantityTableLines(runGeometricCalculator('tiles', { areaM2: '' }), { areaM2: '' })).toEqual([]);
  });

  it('sends tiles by the box when the pieces per box are typed', () => {
    const boxes = { areaM2: '13.5', tileLengthCm: '60', tileWidthCm: '60', piecesPerBox: '4' };
    expect(quantityTableLines(runGeometricCalculator('tiles', boxes), boxes).map((l) => [l.material, l.qty])).toEqual([['tileBoxes', '10']]);
  });

  it('marks nothing when both mortar coefficients are approved', () => {
    const approved = { ...MORTAR, cementDensity: { ...MORTAR.cementDensity, status: 'approved' as const, reviewedBy: 'م. مراجع', reviewedOn: '2026-12-01' } };
    const mortar = { volumeM3: '2', cementPart: '1', sandPart: '4', bagKg: '50' };
    expect(quantityTableLines(runGeometricCalculator('mortar', mortar, approved), mortar)[0].basis.unreviewedCoefficients).toBe(false);
  });
});

describe('several sizes, openings on the area, rebar to the table (accuracy slice 2)', () => {
  it('names the form fields of each row; row 1 keeps the plain names', () => {
    expect(formFieldNames('area', 2)).toEqual(['lengthM', 'widthM', 'elementCount', 'lengthM_2', 'widthM_2', 'elementCount_2', 'openingsM2']);
    expect(formFieldNames('tiles', 3)).toEqual(['areaM2', 'tileLengthCm', 'tileWidthCm', 'piecesPerBox']);
    expect(formFieldNames('concrete', 99)).toHaveLength(40);
  });

  it('adds the rows and shows each one', () => {
    const input = { lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '12', lengthM_2: '10', widthM_2: '8', thicknessM_2: '0.15' };
    const r = runGeometricCalculator('concrete', input, null, 2);
    expect(r).toMatchObject({ ok: true, rows: [['0.3', '0.3', '3', '12'], ['10', '8', '0.15']], value: { volumeM3: '15.24' } });
    // The table line's source shows both rows.
    expect(quantityTableLines(r, input)[0].basis.rows).toEqual([['0.3', '0.3', '3', '12'], ['10', '8', '0.15']]);
  });

  it('names a row error with its row', () => {
    expect(runGeometricCalculator('area', { lengthM: '4', widthM: '3', lengthM_2: '5' }, null, 2)).toEqual({
      ok: false,
      kind: 'area',
      errors: [{ field: 'widthM_2', code: 'required' }],
    });
  });

  it('subtracts the openings from the area total', () => {
    const r = runGeometricCalculator('area', { lengthM: '4', widthM: '3', lengthM_2: '5', widthM_2: '3', openingsM2: '4.5' }, null, 2);
    expect(r).toMatchObject({ ok: true, value: { areaM2: '22.5', grossM2: '27', openingsM2: '4.5' } });
  });

  it('turns a rebar result into a table line without waste, keeping the typed waste and the coefficient state', () => {
    const r = calculateRebar({ diameterMm: '16', lengthM: '12', count: '50', wastePct: '5' }, COEFF);
    expect(r.ok && rebarTableLine(r.value)).toEqual({ diameterMm: '16', tons: '0.948', wastePct: '5', count: '50', lengthM: '12', unreviewed: true });
  });
});

describe('tile adhesive and gypsum board (owner\'s request of 6 Dec 2026)', () => {
  it('runs both from what the owner typed and offers each to the quantity table', () => {
    const glue = { areaM2: '40', consumptionKgPerM2: '5', bagKg: '25' };
    const g = runGeometricCalculator('adhesive', glue);
    expect(g).toEqual({ ok: true, kind: 'adhesive', inputs: ['40', '5', '25'], value: { kg: '200', bagsExact: '8', bags: '8' } });
    expect(quantityTableLines(g, glue).map((l) => [l.material, l.qty])).toEqual([['adhesive', '8']]);

    const boards = { areaM2: '30', openingsM2: '2', boardLengthCm: '240', boardWidthCm: '120' };
    const b = runGeometricCalculator('boards', boards);
    expect(b).toEqual({ ok: true, kind: 'boards', inputs: ['30', '2', '240', '120'], value: { netAreaM2: '28', boardAreaM2: '2.88', count: '10' } });
    expect(quantityTableLines(b, boards).map((l) => [l.material, l.qty])).toEqual([['boards', '10']]);
  });
  it('knows both kinds', () => {
    expect([isGeometricKind('adhesive'), isGeometricKind('boards')]).toEqual([true, true]);
  });
});
