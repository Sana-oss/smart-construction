import { describe, expect, it } from 'vitest';
import { formatAmount, formatAmountFixed } from './format';

describe('formatAmount', () => {
  it.each([
    ['450000', '450,000'],
    ['1250.500', '1,250.5'],
    ['0', '0'],
    ['-12500', '-12,500'],
    ['999.999', '999.999'],
  ])('%s -> %s', (input, expected) => {
    expect(formatAmount(input)).toBe(expected);
  });
});

describe('formatAmountFixed (printed tables)', () => {
  it.each([
    ['4000.5', '4,000.500'],
    ['11570', '11,570.000'],
    ['0', '0.000'],
    ['-1234567.8915', '-1,234,567.892'],
  ])('%s -> %s', (input, expected) => {
    expect(formatAmountFixed(input)).toBe(expected);
  });
});
