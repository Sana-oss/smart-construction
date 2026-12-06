import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import {
  blockCount,
  areaTotal,
  calculateRebar,
  concreteTotal,
  concreteVolume,
  finishArea,
  mortarMaterials,
  paintQuantity,
  adhesiveQuantity,
  boardCount,
  tileCount,
  type MortarCoefficients,
  type RebarCoefficient,
} from './calculators';

// The coefficient below is test data, matching the teammate's design S22.2 (16 mm × 12 m = 18.96 kg per bar).
// The app reads the real one from the database with its review status.
const COEFF: RebarCoefficient = { divisor: new Decimal(162), status: 'unreviewed', source: 'S22.2', reviewedBy: null, reviewedOn: null };

describe('calculateRebar (FR-MAT-04, design S22)', () => {
  it('gives the design example: 16 mm, 12 m, 50 bars = 948 kg', () => {
    const r = calculateRebar({ diameterMm: '16', lengthM: '12', count: '50' }, COEFF);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.barKg.toFixed(2)).toBe('18.96');
    expect(r.value.totalLengthM.toString()).toBe('600');
    // Exactly 948.148… kg; shown to the nearest kg, as in the design.
    expect(r.value.totalKg.toString()).toBe('948');
    expect(r.value.totalWithWasteTons.toFixed(2)).toBe('0.95');
    expect(r.value.wastePct).toBeNull();
    expect(r.value.costLyd).toBeNull();
    expect(r.value.coefficient.status).toBe('unreviewed');
  });

  it('adds the waste the owner typed, then prices the tons', () => {
    const r = calculateRebar({ diameterMm: '١٦', lengthM: '12', count: '50', wastePct: '5', priceLydPerTon: '4,000' }, COEFF);
    // Exactly 948.148… × 1.05 = 995.555… kg; the cost uses the exact weight: 0.995555… t × 4,000 = 3,982.222.
    expect(r.ok && [r.value.totalWithWasteKg.toString(), r.value.totalWithWasteTons.toFixed(2), r.value.costLyd!.toFixed(3)]).toEqual(['996', '1.00', '3982.222']);
  });

  it('accepts 0 waste and a 0 price', () => {
    const r = calculateRebar({ diameterMm: '12', lengthM: '6', count: '10', wastePct: '0', priceLydPerTon: '0' }, COEFF);
    expect(r.ok && [r.value.wastePct!.toString(), r.value.costLyd!.toFixed(3)]).toEqual(['0', '0.000']);
  });

  it('reports every wrong field', () => {
    const r = calculateRebar({ diameterMm: '', lengthM: '-3', count: '2.5', wastePct: '101', priceLydPerTon: 'abc' }, COEFF);
    expect(r.ok === false && 'errors' in r ? r.errors : []).toEqual([
      { field: 'diameterMm', code: 'required' },
      { field: 'lengthM', code: 'invalid_number' },
      { field: 'count', code: 'must_be_whole' },
      { field: 'wastePct', code: 'too_large' },
      { field: 'priceLydPerTon', code: 'invalid_number' },
    ]);
  });

  it('refuses zero and absurd values', () => {
    const r = calculateRebar({ diameterMm: '0', lengthM: '1001', count: '1' }, COEFF);
    expect(r.ok === false && 'errors' in r ? r.errors : []).toEqual([
      { field: 'diameterMm', code: 'must_be_positive' },
      { field: 'lengthM', code: 'too_large' },
    ]);
  });

  it('gives no number without a coefficient', () => {
    expect(calculateRebar({ diameterMm: '16', lengthM: '12', count: '50' }, null)).toEqual({ ok: false, noCoefficient: true });
  });
});

describe('geometric calculators (FR-MAT-05, design S23)', () => {
  it('concrete volume: the design example 10 × 8 × 0.15 = 12 m³', () => {
    const r = concreteVolume({ lengthM: '10', widthM: '8', thicknessM: '0.15' });
    expect(r.ok && r.value.volumeM3.toString()).toBe('12');
  });

  it('finish area: length × width', () => {
    const r = finishArea({ lengthM: '4.5', widthM: '3' });
    expect(r.ok && r.value.areaM2.toString()).toBe('13.5');
  });

  it('tile count rounds up to whole tiles', () => {
    const r = tileCount({ areaM2: '13.5', tileLengthCm: '60', tileWidthCm: '60' });
    expect(r.ok && [r.value.tileAreaM2.toString(), r.value.count.toString()]).toEqual(['0.36', '38']);
    const exact = tileCount({ areaM2: '36', tileLengthCm: '60', tileWidthCm: '60' });
    expect(exact.ok && exact.value.count.toString()).toBe('100');
  });

  it('reports wrong inputs', () => {
    const r = concreteVolume({ lengthM: '10', widthM: '', thicknessM: '0' });
    expect(r.ok ? [] : r.errors).toEqual([
      { field: 'widthM', code: 'required' },
      { field: 'thicknessM', code: 'must_be_positive' },
    ]);
  });
});

describe('blockCount (FR-MAT-05)', () => {
  it('divides the net wall area by the block face with one joint, rounded up', () => {
    // 40 × 20 cm blocks with a 10 mm joint: (41 × 21) cm = 0.0861 m²; 20 m² − 2 m² = 18 m² → 209.06… → 210 blocks.
    const r = blockCount({ wallAreaM2: '20', openingsM2: '2', blockLengthCm: '40', blockHeightCm: '20', jointMm: '10' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.netAreaM2.toString()).toBe('18');
    expect(r.value.blockFaceM2.toString()).toBe('0.0861');
    expect([r.value.faceLengthCm.toString(), r.value.faceHeightCm.toString()]).toEqual(['41', '21']);
    expect(r.value.count.toString()).toBe('210');
  });

  it('takes no openings when the field is empty, and a zero joint', () => {
    const r = blockCount({ wallAreaM2: '8', blockLengthCm: '40', blockHeightCm: '20', jointMm: '0' });
    expect(r.ok && r.value.count.toString()).toBe('100');
  });

  it('refuses openings as large as the wall, and missing sizes', () => {
    const big = blockCount({ wallAreaM2: '10', openingsM2: '10', blockLengthCm: '40', blockHeightCm: '20', jointMm: '10' });
    expect(big).toEqual({ ok: false, errors: [{ field: 'openingsM2', code: 'openings_too_large' }] });
    const missing = blockCount({ wallAreaM2: '10', jointMm: '10' });
    expect(!missing.ok && missing.errors.map((e) => e.field)).toEqual(['blockLengthCm', 'blockHeightCm']);
  });
});

describe('paintQuantity (FR-MAT-05)', () => {
  it("gives litres for the coats at the can's coverage, and whole cans", () => {
    // (100 − 10) m² × 2 coats ÷ 12 m²/L = 15 L → 4 L cans: 3.75 → 4 cans.
    const r = paintQuantity({ areaM2: '100', openingsM2: '10', coats: '2', coverageM2PerL: '12', canL: '4' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.netAreaM2.toString()).toBe('90');
    expect(r.value.litres.toString()).toBe('15');
    expect(r.value.cans.toString()).toBe('4');
  });

  it('rounds litres up so the paint is enough', () => {
    const r = paintQuantity({ areaM2: '10', coats: '1', coverageM2PerL: '3', canL: '18' });
    expect(r.ok && r.value.litres.toString()).toBe('3.34');
  });

  it('wants whole coats', () => {
    const r = paintQuantity({ areaM2: '10', coats: '1.5', coverageM2PerL: '10', canL: '4' });
    expect(!r.ok && 'errors' in r && r.errors).toEqual([{ field: 'coats', code: 'must_be_whole' }]);
  });
});

// Test data only, chosen for easy arithmetic: the app reads the real coefficients from the database (0047) with their status.
const MORTAR: MortarCoefficients = {
  dryFactor: { value: new Decimal(1.5), status: 'unreviewed', source: 'test', reviewedBy: null, reviewedOn: null },
  cementDensity: { value: new Decimal(1000), status: 'unreviewed', source: 'test', reviewedBy: null, reviewedOn: null },
};

describe('mortarMaterials (FR-MAT-05)', () => {
  it('splits the dry volume by the ratio, then cement kg and whole bags', () => {
    // 2 m³ × 1.5 = 3 m³ dry; 1 : 4 → cement 0.6 m³ = 600 kg → 50 kg bags: 12; sand 2.4 m³.
    const r = mortarMaterials({ volumeM3: '2', cementPart: '1', sandPart: '4', bagKg: '50' }, MORTAR);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.dryVolumeM3.toString()).toBe('3');
    expect(r.value.cementM3.toString()).toBe('0.6');
    expect(r.value.cementKg.toString()).toBe('600');
    expect(r.value.bags.toString()).toBe('12');
    expect(r.value.sandM3.toString()).toBe('2.4');
    expect(r.value.coefficients).toBe(MORTAR);
  });

  it('rounds the bags up', () => {
    const r = mortarMaterials({ volumeM3: '1', cementPart: '1', sandPart: '3', bagKg: '50' }, MORTAR);
    // 1.5 × ¼ = 0.375 m³ = 375 kg → 7.5 → 8 bags.
    expect(r.ok && [r.value.cementKg.toString(), r.value.bagsExact.toString(), r.value.bags.toString()]).toEqual(['375', '7.5', '8']);
  });

  it('shows no number without the stored coefficients', () => {
    expect(mortarMaterials({ volumeM3: '1', cementPart: '1', sandPart: '3', bagKg: '50' }, null)).toEqual({ ok: false, noCoefficient: true });
  });

  it('checks the inputs before the coefficients', () => {
    const r = mortarMaterials({ volumeM3: '', cementPart: '1', sandPart: '0', bagKg: '50' }, null);
    expect(!r.ok && 'errors' in r && r.errors).toEqual([
      { field: 'volumeM3', code: 'required' },
      { field: 'sandPart', code: 'must_be_positive' },
    ]);
  });
});

describe('similar elements (1 Dec 2026)', () => {
  it('multiplies the concrete volume and the area by the number of identical elements', () => {
    // 12 columns of 0.3 × 0.3 × 3 m = 0.27 m³ each → 3.24 m³.
    const v = concreteVolume({ lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '12' });
    expect(v.ok && v.value.volumeM3.toString()).toBe('3.24');
    const a = finishArea({ lengthM: '4', widthM: '3', elementCount: '٤' });
    expect(a.ok && a.value.areaM2.toString()).toBe('48');
  });

  it('counts one element when the field is empty, and wants a whole positive number', () => {
    const one = finishArea({ lengthM: '4', widthM: '3', elementCount: '' });
    expect(one.ok && one.value.areaM2.toString()).toBe('12');
    const half = concreteVolume({ lengthM: '1', widthM: '1', thicknessM: '1', elementCount: '2.5' });
    expect(!half.ok && half.errors).toEqual([{ field: 'elementCount', code: 'must_be_whole' }]);
    const zero = finishArea({ lengthM: '1', widthM: '1', elementCount: '0' });
    expect(!zero.ok && zero.errors).toEqual([{ field: 'elementCount', code: 'must_be_positive' }]);
  });
});

describe('tiles by the box (1 Dec 2026)', () => {
  it('gives whole boxes from the pieces per box, rounded up, and none when the field is empty', () => {
    // 13.5 m² of 60 × 60 tiles = 37.5 → 38 pieces; 4 per box → 9.5 → 10 boxes.
    const r = tileCount({ areaM2: '13.5', tileLengthCm: '60', tileWidthCm: '60', piecesPerBox: '4' });
    expect(r.ok && [r.value.count.toString(), r.value.boxes?.toString()]).toEqual(['38', '10']);
    const none = tileCount({ areaM2: '13.5', tileLengthCm: '60', tileWidthCm: '60' });
    expect(none.ok && none.value.boxes).toBeNull();
    const half = tileCount({ areaM2: '1', tileLengthCm: '60', tileWidthCm: '60', piecesPerBox: '2.5' });
    expect(!half.ok && half.errors).toEqual([{ field: 'piecesPerBox', code: 'must_be_whole' }]);
  });
});

describe('several sizes in one calculation (1 Dec 2026)', () => {
  it('adds the rows of concrete, each with its own count', () => {
    // 12 columns 0.3 × 0.3 × 3 = 3.24, plus a slab 10 × 8 × 0.15 = 12 → 15.24 m³.
    const r = concreteTotal([
      { lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '12' },
      { lengthM: '10', widthM: '8', thicknessM: '0.15' },
    ]);
    expect(r.ok && [r.value.volumeM3.toString(), r.value.rowVolumesM3.map(String)]).toEqual(['15.24', ['3.24', '12']]);
  });

  it('reports each error with its row', () => {
    const r = concreteTotal([{ lengthM: '1', widthM: '1', thicknessM: '1' }, { lengthM: '1', widthM: '' , thicknessM: '1' }]);
    expect(!r.ok && r.errors).toEqual([{ row: 2, field: 'widthM', code: 'required' }]);
  });

  it('adds the area rows and subtracts the openings from the total', () => {
    // Two walls 4 × 3 and 5 × 3 = 27 m², minus 4.5 m² of openings = 22.5 m².
    const r = areaTotal([{ lengthM: '4', widthM: '3' }, { lengthM: '5', widthM: '3' }], '4.5');
    expect(r.ok && [r.value.grossM2.toString(), r.value.openingsM2?.toString(), r.value.areaM2.toString()]).toEqual(['27', '4.5', '22.5']);
    const none = areaTotal([{ lengthM: '4', widthM: '3' }], '');
    expect(none.ok && [none.value.openingsM2, none.value.areaM2.toString()]).toEqual([null, '12']);
  });

  it('refuses openings as large as the total area', () => {
    expect(areaTotal([{ lengthM: '2', widthM: '2' }], '4')).toEqual({ ok: false, errors: [{ row: 0, field: 'openingsM2', code: 'openings_too_large' }] });
  });

  it('gives the rebar weight in tons without waste', () => {
    const r = calculateRebar({ diameterMm: '16', lengthM: '12', count: '50', wastePct: '5' }, COEFF);
    // 948.148… kg → 0.948 t without waste (the waste goes to the quantity table's own field).
    expect(r.ok && r.value.totalTons.toString()).toBe('0.948');
  });
});

describe('adhesiveQuantity (FR-MAT-05; 6 Dec 2026)', () => {
  it('gives kg from the consumption on the bag, and whole bags', () => {
    // 40 m² × 5 kg/m² = 200 kg ÷ 25 kg bags = 8 bags exactly.
    const r = adhesiveQuantity({ areaM2: '40', consumptionKgPerM2: '5', bagKg: '25' });
    expect(r.ok && [r.value.kg.toString(), r.value.bagsExact.toString(), r.value.bags.toString()]).toEqual(['200', '8', '8']);
    // 41 m² × 4.5 = 184.5 kg ÷ 20 = 9.225 → 10 bags.
    const up = adhesiveQuantity({ areaM2: '٤١', consumptionKgPerM2: '4.5', bagKg: '20' });
    expect(up.ok && [up.value.kg.toString(), up.value.bagsExact.toString(), up.value.bags.toString()]).toEqual(['184.5', '9.23', '10']);
  });
  it('needs every field and refuses a silly consumption', () => {
    const r = adhesiveQuantity({ areaM2: '40', consumptionKgPerM2: '', bagKg: '500' });
    expect(!r.ok && r.errors).toEqual([
      { field: 'consumptionKgPerM2', code: 'required' },
      { field: 'bagKg', code: 'too_large' },
    ]);
    expect(adhesiveQuantity({ areaM2: '40', consumptionKgPerM2: '60', bagKg: '25' }).ok).toBe(false);
  });
});

describe('boardCount (FR-MAT-05; 6 Dec 2026)', () => {
  it('counts whole boards for the net area', () => {
    // 120 × 240 cm = 2.88 m²; (30 − 2) m² ÷ 2.88 = 9.72 → 10 boards.
    const r = boardCount({ areaM2: '30', openingsM2: '2', boardLengthCm: '240', boardWidthCm: '120' });
    expect(r.ok && [r.value.netAreaM2.toString(), r.value.boardAreaM2.toString(), r.value.count.toString()]).toEqual(['28', '2.88', '10']);
    // No openings: 28.8 m² is exactly 10 boards.
    const exact = boardCount({ areaM2: '28.8', boardLengthCm: '240', boardWidthCm: '120' });
    expect(exact.ok && exact.value.count.toString()).toBe('10');
  });
  it('refuses openings as large as the area, and missing sizes', () => {
    const r = boardCount({ areaM2: '10', openingsM2: '10', boardLengthCm: '240', boardWidthCm: '120' });
    expect(!r.ok && r.errors).toEqual([{ field: 'openingsM2', code: 'openings_too_large' }]);
    const missing = boardCount({ areaM2: '10', boardLengthCm: '', boardWidthCm: '120' });
    expect(!missing.ok && missing.errors).toEqual([{ field: 'boardLengthCm', code: 'required' }]);
  });
});
