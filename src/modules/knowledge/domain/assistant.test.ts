import { describe, expect, it } from 'vitest';
import {
  buildAssistantPrompt,
  checkAnswer,
  checkQuestion,
  ENGINEER_LINE_AR,
  ENTRIES_MAX,
  sourceNoteOf,
  UNREVIEWED_LINE_AR,
  numbersIn,
  unknownNumbers,
  usableEntries,
  withEngineerLine,
  withoutBracketTags,
  withoutListMarkers,
  type FactLine,
} from './assistant';
import type { GuideScreen } from './app-guide';
import type { KbEntry } from './phase-guide';

// Placeholders only: no engineering content (CLAUDE.md).
const entry = (over: Partial<KbEntry> = {}): KbEntry => ({
  id: 'e1',
  phasePosition: 2,
  kind: 'what_to_check',
  title: 'عنوان تجريبي',
  content: 'نص تجريبي',
  source: 'مصدر تجريبي',
  status: 'approved',
  reviewedBy: 'م. مراجع',
  reviewedOn: '2026-11-28',
  position: 1,
  ...over,
});
const facts: FactLine[] = [
  { label: 'الميزانية الكلية', value: '450,000.000 د.ل' },
  { label: 'المصروف الكلي', value: '125,000.000 د.ل' },
  { label: 'نسبة المصروف من الميزانية', value: '27%' },
];

describe('checkQuestion', () => {
  it('trims and joins spaces', () => {
    expect(checkQuestion('  كم   صرفنا؟ ')).toEqual({ ok: true, question: 'كم صرفنا؟' });
  });
  it('refuses a question too short or too long', () => {
    expect(checkQuestion(' ؟')).toEqual({ ok: false, error: 'too_short' });
    expect(checkQuestion('س'.repeat(301))).toEqual({ ok: false, error: 'too_long' });
  });
});

describe('numbersIn', () => {
  it('reads Latin, Arabic-Indic and Persian digits the same', () => {
    expect(numbersIn('125000 و ١٢٥٠٠٠ و ۱۲۵۰۰۰')).toEqual(['125000', '125000', '125000']);
  });
  it('drops thousands separators and trailing decimal zeros', () => {
    expect(numbersIn('125,000.000 و ١٢٥٬٠٠٠ و 12.50')).toEqual(['125000', '125000', '12.5']);
  });
  it('reads the Arabic decimal mark and drops leading zeros', () => {
    expect(numbersIn('٢٫٥ و 07')).toEqual(['2.5', '7']);
  });
  it('does not join two numbers separated by a plain space', () => {
    expect(numbersIn('سنة 2026 125 كيس')).toEqual(['2026', '125']);
  });
});

describe('unknownNumbers', () => {
  it('accepts numbers copied in another form', () => {
    expect(unknownNumbers('صرفت ١٢٥٬٠٠٠ د.ل أي 27%', ['المصروف 125,000.000', 'النسبة 27%'])).toEqual([]);
  });
  it('finds an invented number', () => {
    expect(unknownNumbers('المتبقي 325000 د.ل', ['الميزانية 450,000', 'المصروف 125,000'])).toEqual(['325000']);
  });
  it('ignores numbered-list markers at the start of a line', () => {
    expect(withoutListMarkers('1. أولًا\n٢) ثانيًا\n3- ثالثًا')).toBe('أولًا\nثانيًا\nثالثًا');
    expect(unknownNumbers('1. المصروف 125000', ['125000'])).toEqual([]);
  });
});

describe('usableEntries', () => {
  it('keeps approved cited entries first, then sourced drafts (D16), and numbers them K1, K2 …', () => {
    const u = usableEntries([
      entry({ id: 'a' }),
      entry({ id: 'd', status: 'draft', reviewedBy: null, reviewedOn: null }),
      entry({ id: 'b', source: null }),
      entry({ id: 'n', status: 'draft', source: '  ' }),
      entry({ id: 'c' }),
    ]);
    expect(u.map((x) => [x.marker, x.entry.id, x.citation.reviewed])).toEqual([
      ['K1', 'a', true],
      ['K2', 'c', true],
      ['K3', 'd', false],
    ]);
  });
  it('never treats a draft as reviewed, even with a reviewer name', () => {
    expect(sourceNoteOf(entry({ status: 'draft' }))).toEqual({ reviewed: false, source: 'مصدر تجريبي' });
  });
  it('sends at most ENTRIES_MAX entries', () => {
    expect(usableEntries(Array.from({ length: ENTRIES_MAX + 5 }, (_, i) => entry({ id: `e${i}` })))).toHaveLength(ENTRIES_MAX);
  });
});

describe('buildAssistantPrompt', () => {
  it('puts the facts, the usable entries and the fenced question in the user message', () => {
    const { system, user } = buildAssistantPrompt(
      facts,
      [entry({ id: 'd', title: 'مسودة', status: 'draft' }), entry(), entry({ id: 'x', title: 'بلا مصدر', status: 'draft', source: null })],
      'كم صرفنا؟',
    );
    expect(user).toContain('- المصروف الكلي: 125,000.000 د.ل');
    expect(user).toContain('[K1] (معتمدة) عنوان تجريبي: نص تجريبي');
    expect(user).toContain('[K2] (غير مراجَعة) مسودة: نص تجريبي');
    expect(user).not.toContain('بلا مصدر');
    expect(system).toContain('غير مراجَعة');
    expect(user).toContain('<<<كم صرفنا؟>>>');
    expect(system).toContain('لا تحسب');
  });
  it('says plainly when there are no facts and no entries', () => {
    const { user } = buildAssistantPrompt([], [], 'سؤال');
    expect(user).toContain('- لا توجد بيانات.');
    expect(user).toContain('- لا توجد معلومات هندسية بعد.');
  });
});

describe('checkAnswer', () => {
  it('accepts an answer whose numbers all come from the facts', () => {
    const r = checkAnswer('المصروف المسجل ١٢٥٬٠٠٠ د.ل من ميزانية 450,000 د.ل، أي 27%.', facts, [], 'كم صرفنا؟');
    expect(r).toEqual({ ok: true, answer: 'المصروف المسجل ١٢٥٬٠٠٠ د.ل من ميزانية 450,000 د.ل، أي 27%.', cited: [], screens: [] });
  });

  it('refuses an answer that computes a number not given (e.g. the remaining amount)', () => {
    expect(checkAnswer('المتبقي 325,000 د.ل.', facts, [], 'كم بقي؟')).toEqual({ ok: false, error: 'unknown_number' });
  });

  it('allows a number the owner wrote in the question', () => {
    expect(checkAnswer('لا توجد هذه المعلومة عن سنة 2025.', facts, [], 'كم صرفنا في 2025؟').ok).toBe(true);
  });

  it('takes out [K1] markers and returns their citations once each', () => {
    const r = checkAnswer('افحص هذا [K1]. وهذا أيضًا [ K1 ].', facts, [entry()], 'ماذا أفحص؟');
    expect(r).toEqual({
      ok: true,
      answer: `افحص هذا. وهذا أيضًا. ${ENGINEER_LINE_AR}`,
      cited: [
        { entryId: 'e1', title: 'عنوان تجريبي', citation: { reviewed: true, reviewedBy: 'م. مراجع', reviewedOn: '2026-11-28', source: 'مصدر تجريبي' } },
      ],
      screens: [],
    });
  });

  it('refuses a citation of an entry that was not given (or was a draft without a source)', () => {
    expect(checkAnswer('معلومة [K2].', facts, [entry()], 'س؟')).toEqual({ ok: false, error: 'unknown_citation' });
    expect(checkAnswer('معلومة [K1].', facts, [entry({ status: 'draft', source: null })], 'س؟')).toEqual({ ok: false, error: 'unknown_citation' });
  });

  it('marks an answer that cites an unreviewed entry, in the domain (D16)', () => {
    const r = checkAnswer('افحص هذا [K1].', facts, [entry({ status: 'draft' })], 'ماذا أفحص؟');
    expect(r).toEqual({
      ok: true,
      answer: `افحص هذا. ${UNREVIEWED_LINE_AR} ${ENGINEER_LINE_AR}`,
      cited: [{ entryId: 'e1', title: 'عنوان تجريبي', citation: { reviewed: false, source: 'مصدر تجريبي' } }],
      screens: [],
    });
  });

  it('refuses an answer that is only the closing lines', () => {
    expect(checkAnswer(`${UNREVIEWED_LINE_AR} [K1]`, facts, [entry({ status: 'draft' })], 'س؟')).toEqual({ ok: false, error: 'empty' });
  });

  it('accepts numbers that come from a cited entry', () => {
    expect(checkAnswer('القيمة 40 [K1].', facts, [entry({ content: 'نص فيه 40' })], 'س؟').ok).toBe(true);
  });

  it('refuses an empty or too long answer', () => {
    expect(checkAnswer('  ', facts, [], 'س؟')).toEqual({ ok: false, error: 'empty' });
    expect(checkAnswer('[K1]', facts, [entry()], 'س؟')).toEqual({ ok: false, error: 'empty' });
    expect(checkAnswer('ا'.repeat(1201), facts, [], 'س؟')).toEqual({ ok: false, error: 'too_long' });
  });
});

describe('withEngineerLine (live test of 28 Nov 2026: the model added it to money and phase answers)', () => {
  it('takes the sentence off an answer that cites no entry', () => {
    expect(withEngineerLine('المصروف الكلي على المشروع هو 0 د.ل. لا يحل محل المهندس المسؤول.', false)).toBe('المصروف الكلي على المشروع هو 0 د.ل.');
    expect(withEngineerLine('المرحلة الحالية هي الحفر والأساسات وحالتها قيد التنفيذ. لا يحل محل المهندس المسؤول.', false)).toBe(
      'المرحلة الحالية هي الحفر والأساسات وحالتها قيد التنفيذ.',
    );
    expect(withEngineerLine('النص. وهذا لا يحل محل مهندس.', false)).toBe('النص.');
  });

  it('ends an answer that cites an entry with the sentence, once', () => {
    expect(withEngineerLine('افحص هذا.', true)).toBe(`افحص هذا. ${ENGINEER_LINE_AR}`);
    expect(withEngineerLine(`افحص هذا. ${ENGINEER_LINE_AR}`, true)).toBe(`افحص هذا. ${ENGINEER_LINE_AR}`);
  });

  it('leaves an answer without the sentence as it is', () => {
    expect(withEngineerLine('المصروف 125,000 د.ل.', false)).toBe('المصروف 125,000 د.ل.');
  });
});

describe('checkAnswer and the engineer line', () => {
  it('drops the line from a money answer and adds it to a cited one', () => {
    expect(checkAnswer('المصروف 125,000 د.ل. لا يحل محل المهندس المسؤول.', facts, [], 'كم؟')).toMatchObject({ ok: true, answer: 'المصروف 125,000 د.ل.' });
    expect(checkAnswer('افحص هذا [K1].', facts, [entry()], 'ماذا أفحص؟')).toMatchObject({ ok: true, answer: `افحص هذا. ${ENGINEER_LINE_AR}` });
  });

  it('refuses an answer that is only the engineer line', () => {
    expect(checkAnswer('لا يحل محل المهندس المسؤول.', facts, [], 'س؟')).toEqual({ ok: false, error: 'empty' });
  });
});

describe('withoutBracketTags (live test of 28 Nov 2026: the model added «[بيانات المشروع]»)', () => {
  it('takes the model own labels off', () => {
    expect(withoutBracketTags('المرحلة الحالية هي الحفر والأساسات وحالتها قيد التنفيذ. [بيانات المشروع]')).toBe(
      'المرحلة الحالية هي الحفر والأساسات وحالتها قيد التنفيذ.',
    );
    expect(withoutBracketTags('المصروف 0 د.ل [المصدر: الورقة].')).toBe('المصروف 0 د.ل.');
  });

  it('leaves text without brackets, and long bracketed text, as they are', () => {
    expect(withoutBracketTags('المصروف 0 د.ل.')).toBe('المصروف 0 د.ل.');
    const long = `[${'ن'.repeat(41)}]`;
    expect(withoutBracketTags(long)).toBe(long);
  });
});

describe('checkAnswer and bracket tags', () => {
  it('shows the live answer without the tag, still citing [K1] entries', () => {
    expect(checkAnswer('المرحلة الحالية هي الحفر والأساسات. [بيانات المشروع]', facts, [], 'ما المرحلة؟')).toMatchObject({
      ok: true,
      answer: 'المرحلة الحالية هي الحفر والأساسات.',
    });
    expect(checkAnswer('افحص هذا [K1] [بيانات المشروع].', facts, [entry()], 'س؟')).toMatchObject({ ok: true, cited: [{ entryId: 'e1' }] });
  });

  it('does not count a number inside a removed tag, and refuses an answer that was only a tag', () => {
    expect(checkAnswer('المصروف 125,000 د.ل. [المصدر 7]', facts, [], 'كم؟')).toMatchObject({ ok: true, answer: 'المصروف 125,000 د.ل.' });
    expect(checkAnswer('[بيانات المشروع]', facts, [], 'س؟')).toEqual({ ok: false, error: 'empty' });
  });
});

describe('the app guide: screens (2 Dec 2026, read only)', () => {
  const screens: GuideScreen[] = [
    { id: 'S14.1', title: 'مصروف سريع', does: 'تسجيل مصروف جديد', path: '/expenses/new', access: 'money', flag: null },
    { id: 'S28.1', title: 'العيوب', does: 'متابعة العيوب المفتوحة', path: '/issues', access: 'member', flag: null },
  ];

  it('leaves the prompt as before when no screen is given', () => {
    const { system, user } = buildAssistantPrompt(facts, [], 'س؟');
    expect(user).not.toContain('شاشات التطبيق');
    expect(system).not.toContain('[S1]');
  });

  it('lists the screens with their markers, without their paths', () => {
    const { system, user } = buildAssistantPrompt(facts, [], 'أين أسجل مصروفًا؟', screens);
    expect(user).toContain('شاشات التطبيق:\n[S1] مصروف سريع: تسجيل مصروف جديد\n[S2] العيوب: متابعة العيوب المفتوحة');
    expect(user).not.toContain('/expenses/new');
    expect(system).toContain('[S1]');
    expect(system).toContain('لا تكتب روابط');
  });

  it('turns [S1] into the app own link, once, and takes the marker out', () => {
    const r = checkAnswer('سجّل المصروف من شاشة المصروف السريع [S1]. ثم راجعه [ S1 ].', facts, [], 'أين أسجل مصروفًا؟', screens);
    expect(r).toEqual({
      ok: true,
      answer: 'سجّل المصروف من شاشة المصروف السريع. ثم راجعه.',
      cited: [],
      screens: [{ id: 'S14.1', title: 'مصروف سريع', path: '/expenses/new' }],
    });
  });

  it('refuses a marker of a screen that was not given (e.g. hidden from a member without money)', () => {
    expect(checkAnswer('افتح [S3].', facts, [], 'س؟', screens)).toEqual({ ok: false, error: 'unknown_screen' });
    expect(checkAnswer('افتح [S1].', facts, [], 'س؟')).toEqual({ ok: false, error: 'unknown_screen' });
  });

  it('does not count the marker number as an invented number, and adds no engineer line', () => {
    const r = checkAnswer('العيوب هنا [S2].', facts, [], 'أين العيوب؟', screens);
    expect(r).toMatchObject({ ok: true, answer: 'العيوب هنا.' });
  });

  it('keeps at most three links', () => {
    const many: GuideScreen[] = Array.from({ length: 5 }, (_, i) => ({ ...screens[1], id: `x${i}` }));
    const r = checkAnswer('هنا [S1] [S2] [S3] [S4] [S5].', facts, [], 'س؟', many);
    expect(r.ok && r.screens.map((s) => s.id)).toEqual(['x0', 'x1', 'x2']);
  });
});
