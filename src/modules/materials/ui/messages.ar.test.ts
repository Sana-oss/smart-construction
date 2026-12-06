import { describe, expect, it } from 'vitest';
import { COUNT_WORDS, countWordAr, tableSourceAr } from './messages.ar';

describe('countWordAr (live test of 1 Dec 2026)', () => {
  it('follows Arabic counting on the last two digits', () => {
    const bags = (n: number) => countWordAr(n, COUNT_WORDS.bags);
    expect([1, 2, 3, 9, 10, 11, 38, 99].map(bags)).toEqual(['كيس', 'كيسان', 'أكياس', 'أكياس', 'أكياس', 'كيسًا', 'كيسًا', 'كيسًا']);
    expect([100, 101, 102, 103, 110, 111, 200, 210].map(bags)).toEqual(['كيس', 'كيس', 'كيس', 'أكياس', 'أكياس', 'كيسًا', 'كيس', 'أكياس']);
  });

  it('has the forms of each counted unit', () => {
    expect(countWordAr(5, COUNT_WORDS.cans)).toBe('علب');
    expect(countWordAr(210, COUNT_WORDS.blocks)).toBe('طوبات');
    expect(countWordAr(38, COUNT_WORDS.tiles)).toBe('قطعة');
  });
});

describe('tableSourceAr (live review of 1 Dec 2026)', () => {
  it('keeps the calculation in the source', () => {
    expect(tableSourceAr({ kind: 'concrete', typed: { lengthM: '0.3', widthM: '0.3', thicknessM: '3', elementCount: '12' }, unreviewedCoefficients: false })).toBe(
      'حاسبة الخرسانة: 0.3 × 0.3 × 3 × 12 م',
    );
    expect(tableSourceAr({ kind: 'blocks', typed: { wallAreaM2: '20', blockLengthCm: '40', blockHeightCm: '20', jointMm: '10' }, unreviewedCoefficients: false })).toBe(
      'حاسبة الطوب: 20 م²، طوبة 40×20 سم، عراميس 10 مم',
    );
  });

  it('marks a quantity that used unreviewed coefficients', () => {
    expect(tableSourceAr({ kind: 'mortar', typed: { volumeM3: '1', cementPart: '1', sandPart: '4', bagKg: '50' }, unreviewedCoefficients: true })).toBe(
      'حاسبة المونة: 1 م³ بخلطة 1:4، بمعاملات غير مراجَعة',
    );
  });

  it('never exceeds the 80 characters of the source field', () => {
    const long = tableSourceAr({ kind: 'paint', typed: { areaM2: '123456.789', openingsM2: '12345.678', coats: '10', coverageM2PerL: '99.999' }, unreviewedCoefficients: false });
    expect(long.length).toBeLessThanOrEqual(80);
  });
});

describe('tableSourceAr with several rows (accuracy slice 2)', () => {
  it('shows each row of concrete', () => {
    expect(tableSourceAr({ kind: 'concrete', typed: {}, rows: [['0.3', '0.3', '3', '12'], ['10', '8', '0.15']], unreviewedCoefficients: false })).toBe(
      'حاسبة الخرسانة: 0.3 × 0.3 × 3 × 12 + 10 × 8 × 0.15 م',
    );
  });
});

describe('adhesive and board wording (6 Dec 2026)', () => {
  it('counts boards and writes each source', () => {
    expect([1, 2, 5, 12].map((n) => countWordAr(n, COUNT_WORDS.boards))).toEqual(['لوح', 'لوحان', 'ألواح', 'لوحًا']);
    expect(tableSourceAr({ kind: 'adhesive', typed: { areaM2: '40', consumptionKgPerM2: '5', bagKg: '25' }, unreviewedCoefficients: false })).toBe(
      'حاسبة الكولة: 40 م² × 5 كجم/م²، كيس 25 كجم',
    );
    expect(tableSourceAr({ kind: 'boards', typed: { areaM2: '30', openingsM2: '2', boardLengthCm: '240', boardWidthCm: '120' }, unreviewedCoefficients: false })).toBe(
      'حاسبة الجبسن بورد: 30 م² ناقص 2، لوح 240×120 سم',
    );
  });
});
