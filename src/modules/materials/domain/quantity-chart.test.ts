import { describe, expect, it } from 'vitest';
import { itemProgress } from './quantities';
import { quantityBar, quantitySummary } from './quantity-chart';

describe('quantityBar', () => {
  it('nothing bought: an empty bar', () => {
    expect(quantityBar(itemProgress('10', '0', []))).toEqual({ state: 'none', boughtPct: 0, overPct: 0 });
  });

  it('partly bought: the share of the planned quantity', () => {
    expect(quantityBar(itemProgress('8', '0', ['2', '1']))).toEqual({ state: 'partial', boughtPct: 37.5, overPct: 0 });
  });

  it('with waste the bar runs to the allowance', () => {
    // allowed 10 × 1.1 = 11
    expect(quantityBar(itemProgress('10', '10', ['5.5']))).toEqual({ state: 'partial', boughtPct: 50, overPct: 0 });
  });

  it('bought to the planned quantity, within the waste: done', () => {
    expect(quantityBar(itemProgress('10', '10', ['10.5'])).state).toBe('done');
    expect(quantityBar(itemProgress('10', '0', ['10']))).toEqual({ state: 'done', boughtPct: 100, overPct: 0 });
  });

  it('over the allowance: the solid part ends at the allowance, the rest is over (FR-MAT-03: 5.8 of 5.5)', () => {
    // planned 5, waste 10% -> allowed 5.5; bought 5.8 -> scale 5.8
    expect(quantityBar(itemProgress('5', '10', ['5.8']))).toEqual({ state: 'over', boughtPct: 94.8, overPct: 5.2 });
    expect(quantityBar(itemProgress('4', '0', ['5']))).toEqual({ state: 'over', boughtPct: 80, overPct: 20 });
  });
});

describe('quantitySummary', () => {
  it('counts the lines still to buy', () => {
    const rows = [itemProgress('10', '0', []), itemProgress('8', '0', ['3']), itemProgress('5', '10', ['5.8']), itemProgress('2', '0', ['2'])];
    expect(quantitySummary(rows)).toEqual({ total: 4, toBuy: 2 });
    expect(quantitySummary([])).toEqual({ total: 0, toBuy: 0 });
  });
});
