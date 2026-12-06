import { describe, expect, it } from 'vitest';
import { latestPerMaterial, readBulletinLine, readBulletins } from './bulletin';

// Made-up prices (test fixtures, not market data); the names are the market list's (0053).
const LIST = [
  'حديد 12 مصراتة',
  'حديد 14 مصراتة',
  'حديد 5.5 تركي',
  'حديد 7 جزائري',
  'إسمنت المرقب',
  'إسمنت تونسي قابس',
  'إسمنت أبيض تونسي',
  'قزة زليتن',
  'بومشي 20 عادي',
  'بومشي 20 آلي حراري',
  'شرشور العزيزية رقم 1',
  'شرشور العزيزية رقم 1.5',
  'تل ربط',
];

describe('readBulletinLine', () => {
  it('reads the material and the one number left as its price, whatever the punctuation', () => {
    expect(readBulletinLine('حديد 12 مصراتة = 111', LIST)).toEqual({ material: 'حديد 12 مصراتة', priceLyd: '111' });
    expect(readBulletinLine('حديد 5.5 تركي =222', LIST)).toEqual({ material: 'حديد 5.5 تركي', priceLyd: '222' });
    expect(readBulletinLine('حديد 7 جزائري= 333دل', LIST)).toEqual({ material: 'حديد 7 جزائري', priceLyd: '333' });
    expect(readBulletinLine('🔴 قزة زليتن الغرفة  44 دينار', LIST)).toEqual({ material: 'قزة زليتن', priceLyd: '44' });
    expect(readBulletinLine('تل ربط 2.5 د.ل', LIST)).toEqual({ material: 'تل ربط', priceLyd: '2.5' });
  });

  it('ignores alef, taa marbuta and «ال» spellings, and reads Eastern Arabic digits', () => {
    expect(readBulletinLine('اسمنت المرقب مكيس 🇱🇾 55', LIST)).toEqual({ material: 'إسمنت المرقب', priceLyd: '55' });
    expect(readBulletinLine('بومشي 20 العادي 1.25 د.ل', LIST)).toEqual({ material: 'بومشي 20 عادي', priceLyd: '1.25' });
    expect(readBulletinLine('حديد ١٢ مصراته = ٦٦٦', LIST)).toEqual({ material: 'حديد 12 مصراتة', priceLyd: '666' });
  });

  it('tells «رقم 1» from «رقم 1.5»', () => {
    expect(readBulletinLine('شرشور العزيزية رقم 1 الغرفة ب 77', LIST)?.material).toBe('شرشور العزيزية رقم 1');
    expect(readBulletinLine('شرشور العزيزية رقم 1.5 الغرفة ب88', LIST)?.material).toBe('شرشور العزيزية رقم 1.5');
  });

  it('leaves a line that is unavailable, names no material, misses part of a name, or has no single price', () => {
    expect(readBulletinLine('حديد 14 مصراتة = غير متوفر', LIST)).toBeNull();
    expect(readBulletinLine('شرشور 99 دينار', LIST)).toBeNull(); // which شرشور?
    expect(readBulletinLine('اسمنت قابس ب 86', LIST)).toBeNull(); // «تونسي» missing
    expect(readBulletinLine('بومشي آلي حراري 4 د.ل', LIST)).toBeNull(); // «20» missing
    expect(readBulletinLine('حديد 12 مصراتة 100 - 120', LIST)).toBeNull(); // a range
    expect(readBulletinLine('حديد 12 مصراتة', LIST)).toBeNull(); // no price
    expect(readBulletinLine('حديد 12 مصراتة = 0', LIST)).toBeNull();
    expect(readBulletinLine('للطلب او الاستفسار', LIST)).toBeNull();
  });

  it('leaves a line two materials match', () => {
    expect(readBulletinLine('اسمنت تونسي قابس أبيض 50', LIST)).toBeNull();
  });
});

describe('readBulletins', () => {
  const posts = [
    { date: '2026-11-26', text: 'اسعار اليوم\nحديد 12 مصراتة = 111\nحديد 12 مصراتة = 111\nقزة زليتن 44 دينار' },
    { date: '2026-11-20', text: 'حديد 12 مصراتة = 105' },
    { date: '2026-11-10', text: 'حديد 12 مصراتة = 100' },
  ];

  it('reads only the posts in the window, each reading once, with its day and line', () => {
    expect(readBulletins(posts, LIST, { since: '2026-11-19', today: '2026-11-26' })).toEqual([
      { material: 'حديد 12 مصراتة', priceLyd: '111', observedOn: '2026-11-26', line: 'حديد 12 مصراتة = 111' },
      { material: 'قزة زليتن', priceLyd: '44', observedOn: '2026-11-26', line: 'قزة زليتن 44 دينار' },
      { material: 'حديد 12 مصراتة', priceLyd: '105', observedOn: '2026-11-20', line: 'حديد 12 مصراتة = 105' },
    ]);
  });

  it('never reads a post dated after today', () => {
    expect(readBulletins(posts, LIST, { since: '2026-11-01', today: '2026-11-25' }).map((r) => r.observedOn)).not.toContain('2026-11-26');
  });
});

describe('latestPerMaterial', () => {
  it("keeps each material's latest reading, the first one on that day", () => {
    const r = (material: string, priceLyd: string, observedOn: string) => ({ material, priceLyd, observedOn, line: `${material} ${priceLyd}` });
    expect(
      latestPerMaterial([r('أ', '1', '2026-11-20'), r('أ', '2', '2026-11-26'), r('ب', '5', '2026-11-21'), r('أ', '3', '2026-11-26')]),
    ).toEqual([r('أ', '2', '2026-11-26'), r('ب', '5', '2026-11-21')]);
  });
});

describe('gypsum powder in the trader\'s list (0057, 6 Dec 2026)', () => {
  it('reads the row as the price-list source writes it, the town after the name ignored', () => {
    // Made-up price; the row's shape is the trader's (name | unit | price).
    expect(readBulletinLine('جبس العز 40 كيلو الزاوية | كيس | 55 د.ل', [...LIST, 'جبس العز 40 كيلو'])).toEqual({ material: 'جبس العز 40 كيلو', priceLyd: '55' });
    // Lime is not in the list: the line is left.
    expect(readBulletinLine('جير مصري | كيس | 55 د.ل', [...LIST, 'جبس العز 40 كيلو'])).toBeNull();
  });
});
