import { describe, expect, it } from 'vitest';
import { checkVoiceProposal } from './voice-fill';
import { normalizeArabic, readExpenseLocally, stripInvisible } from './voice-local';

const STRUCT = '7f1c0d2e-5b8a-4c3d-9e6f-1a2b3c4d5e6f';
const FOUND = '8a2d1e3f-6c9b-4d4e-8f70-2b3c4d5e6f70';
const ctx = {
  phases: [
    { id: STRUCT, name: 'الهيكل الخرساني' },
    { id: FOUND, name: 'الأساسات' },
  ],
  today: '2026-11-27',
  yesterday: '2026-11-26',
};
const read = (s: string) => readExpenseLocally(s, ctx);

describe('normalizeArabic', () => {
  it('one form for the same letters, no diacritics or tatweel, ASCII digits', () => {
    expect(normalizeArabic('أَرْبَعَة آلاف ـ ٤٥٠٠ مئة')).toBe('اربعه الاف  4500 مئه');
  });
});

describe('readExpenseLocally (the last resort, 27 Nov 2026)', () => {
  it('the owner\'s example: what, how much (spoken), from whom, when', () => {
    expect(read('اشتريت حديد بأربع آلاف وخمسمية من مورد الأمل اليوم')).toEqual({
      title: 'حديد',
      amount: '4500',
      expenseType: 'materials',
      payee: 'مورد الأمل',
      paidOn: '2026-11-27',
    });
  });

  it('dialect numbers: ميتين، ألفين، خمسطاش ألف، digits with separators', () => {
    expect(read('أجرة نقل ميتين دينار امس').amount).toBe('200');
    expect(read('دفعت للعمال ألفين وخمسمية دينار').amount).toBe('2500');
    expect(read('اسمنت خمسطاش ألف دينار').amount).toBe('15000');
    expect(read('بلوك ١٢٬٥٠٠ دينار').amount).toBe('12500');
    expect(read('رمل 350.5 دينار').amount).toBe('350.5');
  });

  it('the amount is the number with «دينار» or «بـ»; a quantity without them is not taken; two bare numbers give none', () => {
    expect(read('شريت 3 طن حديد بأربعة آلاف').amount).toBe('4000');
    expect(read('شريت 3 طن حديد بـ 4000').amount).toBe('4000');
    expect(read('50 كيس اسمنت 1500 دينار').amount).toBe('1500');
    expect(read('50 كيس اسمنت 1500').amount).toBeUndefined();
  });

  it('the type from usual words; the date from اليوم/امس (not اول امس); the phase by its name', () => {
    expect(read('يومية العمال ثلاثمية دينار').expenseType).toBe('labor');
    expect(read('ايجار خلاطة خمسمية دينار').expenseType).toBe('services');
    expect(read('دفعت حديد امس').paidOn).toBe('2026-11-26');
    expect(read('دفعت حديد اول امس').paidOn).toBeUndefined();
    // «للهيكل» is not the name said as a whole, but «الخرساني» is a distinctive word of only that phase (28 Nov 2026)
    expect(read('حديد للهيكل الخرساني بألفين').phaseId).toBe(STRUCT);
    expect(read('حديد الهيكل الخرساني بألفين').phaseId).toBe(STRUCT);
    expect(read('حفر الاساسات بألف').phaseId).toBe(FOUND);
  });

  it('what it cannot read stays empty, and its result goes through the same checks as a model\'s', () => {
    expect(read('مرحبا')).toEqual({ title: 'مرحبا' });
    const p = checkVoiceProposal(read('اشتريت حديد بأربع آلاف من مورد الأمل اليوم'), { phaseIds: [STRUCT, FOUND], today: ctx.today });
    expect(p.values).toEqual({ title: 'حديد', amount: '4000', expenseType: 'materials', payee: 'مورد الأمل', paidOn: '2026-11-27' });
    // a one-letter «title» is dropped by the check, as a typed one would be
    expect(checkVoiceProposal(read('ب ألف دينار'), { phaseIds: [], today: ctx.today }).values.title).toBeUndefined();
  });
});

describe('the owner\'s report of 28 Nov 2026', () => {
  const ctx2 = {
    ...ctx,
    phases: [
      { id: FOUND, name: 'الحفر والأساسات' },
      { id: STRUCT, name: 'المباني والتأسيسات' },
    ],
  };
  it('a phase is found by a distinctive word of its name, when only one phase has it', () => {
    expect(readExpenseLocally('طوب للمباني بألفين', ctx2).phaseId).toBeUndefined(); // «للمباني» is not the word as said
    expect(readExpenseLocally('طوب المباني بألفين', ctx2).phaseId).toBe(STRUCT);
    expect(readExpenseLocally('حديد الأساسات بألفين', ctx2).phaseId).toBe(FOUND); // «والأساسات» in the name
    expect(readExpenseLocally('حديد بألفين', ctx2).phaseId).toBeUndefined();
  });
});

describe('what a real phone said (27 Nov 2026)', () => {
  it('direction marks and Latin digits with a comma: «‏10,000 دينار قيمة المشتريات»', () => {
    const said = '\u200F10,000 دينار قيمة المشتريات';
    expect(stripInvisible(said)).toBe('10,000 دينار قيمة المشتريات');
    expect(read(said)).toEqual({ amount: '10000', title: 'المشتريات', expenseType: 'materials' });
  });
  it('invisible marks anywhere do not break words, numbers or names', () => {
    expect(read('اشتريت\u200F حديد\u200E بـ\u200F 4000 من\u200F مورد الأمل').payee).toBe('مورد الأمل');
    expect(read('\u202B2,500.5\u202C دينار نقل').amount).toBe('2500.5');
  });
  it('filler words before the thing paid for are skipped', () => {
    expect(read('دفعت ثمن حديد بألفين').title).toBe('حديد');
  });
});

describe('the stop word «على» (6 Dec 2026)', () => {
  it('«على» ends the title, as written with ى or with ي', () => {
    expect(read('اشتريت اسمنت على حساب المقاول بألفين').title).toBe('اسمنت');
    expect(read('اشتريت اسمنت علي حساب المقاول بألفين').title).toBe('اسمنت');
  });

  it('a type word with ى is found («حصى» is materials)', () => {
    expect(read('اشتريت حصى بألفين').expenseType).toBe('materials');
  });
});
