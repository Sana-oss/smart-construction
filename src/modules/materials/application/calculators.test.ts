import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import type { MortarCoefficients, RebarCoefficient } from '../domain/calculators';
import { getCalculatorCoefficients, getRebarCalculator, isGeometricKind, quantityTableLines, runGeometricCalculator } from './calculators';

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
    expect(runGeometricCalculator('concrete', { lengthM: '10', widthM: '8', thicknessM: '0.15' })).toEqual({ ok: true, kind: 'concrete', inputs: ['10', '8', '0.15'], value: { volumeM3: '12' } });
    expect(runGeometricCalculator('area', { lengthM: '٥', widthM: '4' })).toEqual({ ok: true, kind: 'area', inputs: ['5', '4'], value: { areaM2: '20' } });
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
    expect(quantityTableLines(runGeometricCalculator('concrete', { lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '12' }))).toEqual([
      { material: 'concrete', qty: '3.24' },
    ]);
    expect(quantityTableLines(runGeometricCalculator('mortar', { volumeM3: '2', cementPart: '1', sandPart: '4', bagKg: '50' }, MORTAR))).toEqual([
      { material: 'cement', qty: '12' },
      { material: 'sand', qty: '2.4' },
    ]);
    expect(quantityTableLines(runGeometricCalculator('area', { lengthM: '4', widthM: '3' }))).toEqual([]);
    expect(quantityTableLines(runGeometricCalculator('tiles', { areaM2: '' }))).toEqual([]);
  });
});
