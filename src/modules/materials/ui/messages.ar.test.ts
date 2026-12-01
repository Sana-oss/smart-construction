import { describe, expect, it } from 'vitest';
import { COUNT_WORDS, countWordAr } from './messages.ar';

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
