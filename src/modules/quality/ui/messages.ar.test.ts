import { describe, expect, it } from 'vitest';
import { checklistTextAr, itemsCountAr } from './messages.ar';

describe('itemsCountAr (Arabic number agreement)', () => {
  it('says one, two, three to ten, and eleven and up correctly', () => {
    expect(itemsCountAr(1)).toBe('بند واحد');
    expect(itemsCountAr(2)).toBe('بندان');
    expect(itemsCountAr(7)).toBe('7 بنود');
    expect(itemsCountAr(10)).toBe('10 بنود');
    expect(itemsCountAr(11)).toBe('11 بندًا');
    expect(itemsCountAr(25)).toBe('25 بندًا');
  });

  it('is what the template choice shows (the general pre-pour list has 11 items since 0044)', () => {
    expect(checklistTextAr.form.templateNote(11)).toBe('11 بندًا');
    expect(checklistTextAr.form.templateNote(6)).toBe('6 بنود');
  });
});
