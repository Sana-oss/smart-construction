import { describe, expect, it } from 'vitest';
import { checkPriceVoice, readPriceLocally } from './price-voice';

const TODAY = '2026-12-06';
const ctx = { today: TODAY, yesterday: '2026-12-05', knownUnits: ['قنطار', 'كيس'] };

describe('checkPriceVoice', () => {
  it('keeps values that pass the form rules and drops the rest', () => {
    const p = checkPriceVoice(
      { material: 'حديد 12', unit: 'قنطار', price: '530', kind: 'paid', supplier: 'مورد الأمل', recordedOn: TODAY, transport: '50', other: 'x' },
      TODAY,
    );
    expect(p.values).toEqual({ material: 'حديد 12', unit: 'قنطار', price: '530', kind: 'paid', supplier: 'مورد الأمل', recordedOn: TODAY, transport: '50' });
    expect(p.dropped).toEqual([]);
  });

  it('drops what the form would refuse: a one-letter material, a negative price, an unknown kind, a bad date', () => {
    const p = checkPriceVoice({ material: 'ح', price: '-5', kind: 'gift', recordedOn: '2026-13-01' }, TODAY);
    expect(p.values).toEqual({});
    expect(p.dropped.sort()).toEqual(['kind', 'material', 'price', 'recordedOn']);
  });

  it('a date after today is not filled and is said apart', () => {
    const p = checkPriceVoice({ recordedOn: '2027-01-01', price: '10' }, TODAY);
    expect(p.values).toEqual({ price: '10' });
    expect(p.futureDate).toBe('2027-01-01');
  });

  it('empty or missing values are not said; anything but an object gives nothing', () => {
    expect(checkPriceVoice({ material: '', price: null }, TODAY)).toEqual({ values: {}, dropped: [] });
    expect(checkPriceVoice('حديد', TODAY)).toEqual({ values: {}, dropped: [] });
    expect(checkPriceVoice([1], TODAY)).toEqual({ values: {}, dropped: [] });
  });
});

describe('readPriceLocally', () => {
  it('reads material (with its number), price said with «بـ», unit and supplier', () => {
    expect(readPriceLocally('الحديد 12 بخمسمية وثلاثين القنطار عند مورد الأمل', ctx)).toEqual({
      material: 'الحديد 12',
      price: '530',
      unit: 'قنطار',
      supplier: 'مورد الأمل',
    });
  });

  it('a price followed by «دينار», a quote, today, and the transport apart', () => {
    expect(readPriceLocally('عرض سعر اسمنت أبيض 62 دينار للكيس من محل النور اليوم والنقل بمية', ctx)).toEqual({
      material: 'اسمنت أبيض',
      price: '62',
      unit: 'كيس',
      kind: 'quote',
      supplier: 'محل النور',
      recordedOn: TODAY,
      transport: '100',
    });
  });

  it('a unit not used yet in the project comes from the common list; yesterday', () => {
    expect(readPriceLocally('رمل بتلاتميه الطن امس', ctx)).toEqual({ material: 'رمل', price: '300', unit: 'طن', recordedOn: '2026-12-05' });
  });

  it('says nothing it did not hear', () => {
    expect(readPriceLocally('مرحبا', ctx)).toEqual({ material: 'مرحبا' });
    expect(readPriceLocally('', ctx)).toEqual({});
  });

  it('its answer passes the domain check', () => {
    const p = checkPriceVoice(readPriceLocally('الحديد 12 بخمسمية وثلاثين القنطار عند مورد الأمل', ctx), TODAY);
    expect(p.values.price).toBe('530');
    expect(p.dropped).toEqual([]);
  });
});
